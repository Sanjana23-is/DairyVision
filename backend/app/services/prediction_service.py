from __future__ import annotations

from datetime import datetime, time, timedelta, timezone
import logging
import os
import threading
from typing import List
from zoneinfo import ZoneInfo

import joblib
import numpy as np

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.i18n import get_user_language, translate
from app.exceptions import PredictionNotFound, PredictionValidationError
from app.repositories.ownership import ensure_record_accessible
from app.repositories.prediction_repository import PredictionRepository
from app.schemas.feature import FeatureVector
from app.services.feature_engineering_service import FeatureEngineeringService
from app.models import MilkPrediction, DailyObservation, Cow, Farm, WeatherLog
# defer importing config until runtime to avoid import-time package resolution issues

logger = logging.getLogger(__name__)
_BACKFILL_LOCKS_GUARD = threading.Lock()
_BACKFILL_LOCKS: dict[str, threading.Lock] = {}


def _get_farm_backfill_lock(farm_id: str) -> threading.Lock:
    with _BACKFILL_LOCKS_GUARD:
        lock = _BACKFILL_LOCKS.get(farm_id)
        if lock is None:
            lock = threading.Lock()
            _BACKFILL_LOCKS[farm_id] = lock
        return lock


class PredictionService:
    def __init__(self, db: Session, model_path: str | None = None, weather_service=None) -> None:
        self.db = db
        self.repo = PredictionRepository(db)
        self.model_path = model_path
        self.weather_service = weather_service
        self._model = None

    def _load_model(self):
        if self._model is None:
            # determine model path from config if not provided
            if self.model_path is None:
                from app.core.project_paths import ensure_project_root_on_path
                ensure_project_root_on_path()
                from config import MODEL_PATH as CP_MODEL_PATH
                self.model_path = CP_MODEL_PATH
            if not os.path.exists(self.model_path):
                raise FileNotFoundError(f"Model not found at {self.model_path}. Run training first.")
            self._model = joblib.load(self.model_path)
        return self._model

    def _feature_order(self, fv: FeatureVector, lang: str = "en") -> List[float]:
        # Ensure exact ordering as training: config.ALL_FEATURES + engineered ordering
        # load canonical feature order from config at runtime
        from app.core.project_paths import ensure_project_root_on_path
        ensure_project_root_on_path()
        from config import ALL_FEATURES as CF

        missing = [feat for feat in CF if getattr(fv, feat, None) is None]
        if missing:
            weather_feats = {"temperature", "humidity", "thi", "temp_humidity", "thi_squared", "feed_thi_interaction"}
            missing_weather = any(f in weather_feats for f in missing)
            if missing_weather:
                msg = translate("pred.err_missing_weather", lang)
                non_weather_missing = [f for f in missing if f not in weather_feats]
                if non_weather_missing:
                    msg += f" Additional missing features: {', '.join(non_weather_missing)}."
            else:
                msg = f"Cannot generate a prediction: missing required data for {', '.join(missing)}."

            raise PredictionValidationError(msg)


        return [float(getattr(fv, feat)) for feat in CF]

    def predict_value(self, feature_vector: FeatureVector, lang: str = "en") -> float:
        model = self._load_model()
        import pandas as pd

        feature_vals = self._feature_order(feature_vector, lang=lang)
        if hasattr(model, "feature_names_in_"):
            try:
                x = pd.DataFrame([feature_vals], columns=model.feature_names_in_)
                pred = model.predict(x)
                return float(pred[0])
            except Exception:
                pass
        x = np.array([feature_vals])
        pred = model.predict(x)
        return float(pred[0])

    def _compute_confidence_interval(
        self,
        farm_id: str,
        predicted_yield: float,
    ) -> tuple[float, float, float, str]:
        """
        Estimates prediction uncertainty bounds from historical prediction residuals for the farm.
        Returns: (confidence_score, confidence_lower, confidence_upper, confidence_data_status)
        """
        try:
            pairs = (
                self.db.query(
                    MilkPrediction.predicted_milk_yield,
                    DailyObservation.milk_produced_liters,
                )
                .join(Cow, Cow.id == MilkPrediction.cow_id)
                .join(DailyObservation, DailyObservation.id == MilkPrediction.observation_id)
                .filter(
                    Cow.farm_id == farm_id,
                    DailyObservation.milk_produced_liters.isnot(None),
                    DailyObservation.milk_produced_liters > 0,
                )
                .limit(100)
                .all()
            )

            residuals = [
                float(obs_milk) - float(pred_milk)
                for pred_milk, obs_milk in pairs
                if pred_milk is not None and obs_milk is not None
            ]

            n = len(residuals)
            if n >= 3:
                mean_r = sum(residuals) / n
                var_r = sum((r - mean_r) ** 2 for r in residuals) / (n - 1)
                std_err = float(np.sqrt(max(0.01, var_r)))
                if std_err < 0.2:
                    std_err = 0.5

                err_margin = 1.96 * std_err
                conf_lower = round(max(0.0, min(predicted_yield, predicted_yield - err_margin)), 2)
                conf_upper = round(max(predicted_yield, predicted_yield + err_margin), 2)
                conf_score = round(max(0.50, min(0.99, 1.0 - (std_err / max(predicted_yield, 1.0)))), 2)
                status = "historical"
            else:
                std_err = 1.50
                err_margin = 1.96 * std_err
                conf_lower = round(max(0.0, min(predicted_yield, predicted_yield - err_margin)), 2)
                conf_upper = round(max(predicted_yield, predicted_yield + err_margin), 2)
                conf_score = round(max(0.50, min(0.85, 1.0 - (std_err / max(predicted_yield, 1.0)))), 2)
                status = "limited_data"

            conf_lower = max(0.0, min(conf_lower, predicted_yield))
            conf_upper = max(predicted_yield, conf_upper)

            return conf_score, conf_lower, conf_upper, status
        except Exception:
            std_err = 1.50
            err_margin = 1.96 * std_err
            conf_lower = round(max(0.0, min(predicted_yield, predicted_yield - err_margin)), 2)
            conf_upper = round(max(predicted_yield, predicted_yield + err_margin), 2)
            conf_score = 0.75
            return conf_score, conf_lower, conf_upper, "limited_data"

    def predict_for_observation(self, user_id: str, observation_id: str) -> MilkPrediction:
        # validate observation and ownership
        obs = self.db.get(DailyObservation, observation_id)
        if obs is None:
            raise PredictionNotFound("Observation not found")
        if obs.owner_id != user_id:
            raise PermissionError("User does not own this observation")

        cow = self.db.get(Cow, obs.cow_id)
        if cow is None:
            raise PredictionNotFound("Cow not found")
        if cow.owner_id != user_id:
            raise PermissionError("User does not own this cow")

        lang = get_user_language(self.db, user_id)
        cow_status = (getattr(cow, "status", None) or "active").strip().lower()
        cow_label = getattr(cow, "name", None) or getattr(cow, "tag_id", None) or "This cow"
        if cow_status == "dry":
            raise PredictionValidationError(translate("pred.err_dry", lang, cow=cow_label))
        if cow_status in ("deceased", "sold"):
            raise PredictionValidationError(
                translate("pred.err_inactive", lang, cow=cow_label, status=cow_status.capitalize())
            )

        farm = self.db.get(Farm, cow.farm_id)
        if farm is None:
            raise PredictionNotFound("Farm not found")
        ensure_record_accessible(farm, user_id)

        # Backfill weather for observations created before the farm location was set
        if (
            self.weather_service is not None
            and obs.weather_log_id is None
            and (
                (farm.latitude is not None and farm.longitude is not None)
                or bool(getattr(farm, "location_city", None))
            )
        ):
            try:
                weather_time = datetime.combine(obs.observation_date, time(hour=12), tzinfo=timezone.utc)
                weather_log = self.weather_service.get_or_create_nearest_snapshot(
                    user_id, farm.id, weather_time
                )
                if weather_log is not None:
                    obs.weather_log_id = weather_log.id
                    self.db.commit()
                    self.db.refresh(obs)
            except Exception as exc:
                logger.warning(
                    "Could not auto-fetch weather for observation %s (farm %s): %s",
                    obs.id,
                    farm.id,
                    exc,
                )

        # Derive the feature vector server-side from observation/cow/weather
        feature_vector = FeatureEngineeringService(self.db).build_features_for_observation(
            user_id, observation_id
        )

        predicted = self.predict_value(feature_vector, lang=lang)
        model_version = getattr(self._load_model(), "__version__", os.path.basename(self.model_path or "best_milk_model.pkl"))

        conf_score, conf_lower, conf_upper, conf_status = self._compute_confidence_interval(
            farm.id, predicted
        )

        mp = MilkPrediction(
            cow_id=cow.id,
            observation_id=obs.id,
            predicted_milk_yield=predicted,
            confidence_score=conf_score,
            model_version=str(model_version),
            owner_id=user_id,
            prediction_timestamp=datetime.now(timezone.utc),
        )

        saved = self.repo.save(mp)
        setattr(saved, "confidence_lower", conf_lower)
        setattr(saved, "confidence_upper", conf_upper)
        setattr(saved, "confidence_data_status", conf_status)
        return saved

    def backfill_missing_predictions_for_farm(
        self,
        user_id: str,
        farm_id: str,
        days: int = 30,
        max_count: int = 120,
    ) -> int:
        """Automatically compute and persist missing predictions for eligible recent observations."""
        lock = _get_farm_backfill_lock(farm_id)
        with lock:
            farm = self.db.get(Farm, farm_id)
            if farm is None:
                return 0

            has_weather = (
                self.db.query(WeatherLog.id).filter(WeatherLog.farm_id == farm_id).first() is not None
            )
            has_location = (farm.latitude is not None and farm.longitude is not None) or bool(
                getattr(farm, "location_city", None)
            )
            if not has_weather and not has_location:
                return 0

            today = datetime.now(timezone.utc).date()
            tz_name = getattr(farm, "timezone", None)
            if tz_name:
                try:
                    today = datetime.now(ZoneInfo(tz_name)).date()
                except Exception:
                    pass
            window_start = today - timedelta(days=days - 1)

            predicted_obs_select = select(MilkPrediction.observation_id).where(
                MilkPrediction.observation_id.isnot(None)
            )

            candidates = (
                self.db.query(DailyObservation)
                .join(Cow, Cow.id == DailyObservation.cow_id)
                .filter(
                    Cow.farm_id == farm_id,
                    DailyObservation.owner_id == user_id,
                    DailyObservation.observation_date >= window_start,
                    DailyObservation.observation_date <= today,
                    DailyObservation.feed_quantity_kg.isnot(None),
                    ~DailyObservation.id.in_(predicted_obs_select),
                )
                .order_by(DailyObservation.observation_date.asc(), DailyObservation.created_at.asc())
                .all()
            )
            if not candidates:
                return 0

            cow_status_by_id = {
                c.id: (getattr(c, "status", None) or "active").strip().lower()
                for c in self.db.query(Cow).filter(Cow.farm_id == farm_id).all()
            }

            created_count = 0
            for obs in candidates:
                if created_count >= max_count:
                    break
                if cow_status_by_id.get(obs.cow_id, "active") in ("dry", "deceased", "sold"):
                    continue
                try:
                    self.predict_for_observation(user_id, obs.id)
                    created_count += 1
                except Exception as exc:
                    self.db.rollback()
                    logger.debug(
                        "Auto-backfill prediction skipped for observation %s: %s",
                        obs.id,
                        str(exc),
                    )
            return created_count
