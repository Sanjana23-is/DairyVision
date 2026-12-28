from __future__ import annotations

import hashlib
import logging
import os
from datetime import datetime, timezone
from typing import List, Optional
from uuid import uuid4

import joblib
import numpy as np
from sqlalchemy.orm import Session

from app.core.i18n import get_user_language, translate, translate_cow_name, translate_health_cond
from app.exceptions import ExplainabilityNotFound, ExplainabilityValidationError
from app.models import AnomalyRecord, Cow, DailyObservation, Farm, MilkPrediction
from app.models.explainability_result import ExplainabilityResult
from app.repositories.explainability_repository import ExplainabilityRepository
from app.repositories.ownership import ensure_record_accessible
from app.schemas.feature import FeatureVector
from app.services.feature_engineering_service import FeatureEngineeringService

logger = logging.getLogger(__name__)

FEATURE_NAME_MAP = {
    "milk_output": "Current Day Milk Yield",
    "milk_lag_1d": "Previous Day Milk Yield",
    "feed": "Daily Feed Intake (kg)",
    "thi": "Heat Stress Index (THI)",
    "weight": "Cow Weight (kg)",
    "age": "Cow Age (Years)",
    "rolling_avg_7d": "7-Day Production Baseline",
    "temp_humidity_interaction": "Heat & Humidity Combo",
    "body_temperature_c": "Body Temperature (°C)",
    "body_condition_score": "Body Condition Score",
    "health_condition": "Health Condition Status",
    "health_status": "Cow Health Status",
}


def get_display_feature_name(feat_key: str, lang: str = "en") -> str:
    msg_key = f"feat.{feat_key}"
    translated = translate(msg_key, lang)
    if translated != msg_key:
        return translated
    return FEATURE_NAME_MAP.get(feat_key, feat_key.replace("_", " ").title())


def format_feature_value(feat_key: str, value: Optional[float], lang: str = "en") -> str:
    if value is None:
        return "—"
    if feat_key == "thi":
        return f"{value:.1f} THI"
    if feat_key in ("feed", "weight"):
        unit = {"hi": "किग्रा", "mr": "किग्रॅ", "pa": "ਕਿਲੋ", "gu": "કિગ્રા", "kn": "ಕೆಜಿ"}.get(lang, "kg")
        return f"{value:.1f} {unit}"
    if feat_key in ("milk_output", "milk_lag_1d", "rolling_avg_7d"):
        unit = {"hi": "ली", "mr": "ली", "pa": "ਲੀ", "gu": "લી", "kn": "ಲೀ"}.get(lang, "L")
        return f"{value:.1f} {unit}"
    if feat_key == "age":
        unit = {"hi": "वर्ष", "mr": "वर्षे", "pa": "ਸਾਲ", "gu": "વર્ષ", "kn": "ವರ್ಷ"}.get(lang, "yrs")
        return f"{value:.1f} {unit}"
    if feat_key == "body_temperature_c":
        return f"{value:.1f} °C"
    if feat_key == "health_status":
        return translate("val.sick_issue", lang) if value >= 0.5 else translate("val.healthy", lang)
    return f"{value:.2f}"


def format_impact_description(shap_val: float, lang: str = "en") -> str:
    abs_val = abs(shap_val)
    if shap_val > 0.05:
        return translate("exp.impact_pos", lang, val=f"{abs_val:.2f}")
    elif shap_val < -0.05:
        return translate("exp.impact_neg", lang, val=f"{abs_val:.2f}")
    return translate("exp.impact_neutral", lang)


class ExplainabilityService:
    def __init__(self, db: Session, model_path: Optional[str] = None) -> None:
        self.db = db
        self.repo = ExplainabilityRepository(db)
        self.model_path = model_path
        self._model = None

    def _load_model(self):
        if self._model is None:
            if self.model_path is None:
                from app.core.project_paths import ensure_project_root_on_path
                ensure_project_root_on_path()
                from config import MODEL_PATH as CP_MODEL_PATH

                self.model_path = CP_MODEL_PATH
            if not os.path.exists(self.model_path):
                raise FileNotFoundError(f"Model not found at {self.model_path}. Run training first.")
            self._model = joblib.load(self.model_path)
        return self._model

    def _feature_order(self, fv: FeatureVector) -> List[float]:
        from app.core.project_paths import ensure_project_root_on_path
        ensure_project_root_on_path()
        from config import ALL_FEATURES as CF

        missing = [feat for feat in CF if getattr(fv, feat, None) is None]
        if missing:
            raise ExplainabilityValidationError(
                "Cannot generate an explanation: missing required data for "
                + ", ".join(missing)
                + ". Record a complete observation before generating an explanation."
            )

        return [float(getattr(fv, feat)) for feat in CF]

    def _fingerprint(self, model_version: str, values: List[float]) -> str:
        m = hashlib.sha1()
        m.update(str(model_version).encode("utf-8"))
        arr = ",".join([str(v) for v in values])
        m.update(arr.encode("utf-8"))
        return m.hexdigest()

    def _localize_cached_result(
        self,
        cached: ExplainabilityResult,
        lang: str,
        cow: Optional[Cow] = None,
        obs: Optional[DailyObservation] = None,
        prediction: Optional[MilkPrediction] = None,
    ) -> ExplainabilityResult:
        if lang == "en":
            return cached
        details = dict(cached.details or {})
        raw_features = details.get("features") or []
        localized_features = []
        for f in raw_features:
            if not isinstance(f, dict):
                continue
            nf = dict(f)
            fk = nf.get("feature", "")
            val = nf.get("value")
            sv = float(nf.get("shap_value") or 0.0)
            nf["display_name"] = get_display_feature_name(fk, lang=lang)
            if isinstance(val, (int, float)):
                nf["value_formatted"] = format_feature_value(fk, float(val), lang=lang)
            nf["impact_description"] = format_impact_description(sv, lang=lang)
            localized_features.append(nf)

        top_positive = [f for f in localized_features if (f.get("shap_value") or 0) > 0][:5]
        top_negative = [f for f in localized_features if (f.get("shap_value") or 0) < 0][:5]

        cow_name = (cow.name or cow.tag_id) if cow else details.get("cow_name")
        cow_status = getattr(cow, "status", None) if cow else None
        obs_cond = getattr(obs, "health_condition", None) if obs else None
        pred_yield = float(prediction.predicted_milk_yield) if prediction else details.get("predicted_yield")

        details["features"] = localized_features
        details["summary_narrative"] = self._generate_narrative(
            pred_yield,
            top_positive,
            top_negative,
            cow_name,
            cow_status=cow_status,
            health_condition=obs_cond,
            lang=lang,
        )
        details["actionable_advice"] = self._generate_actionable_advice(top_negative, lang=lang)

        return ExplainabilityResult(
            id=cached.id,
            prediction_id=cached.prediction_id,
            fingerprint=cached.fingerprint,
            owner_id=cached.owner_id,
            observation_id=cached.observation_id,
            cow_id=cached.cow_id,
            farm_id=cached.farm_id,
            model_version=cached.model_version,
            details=details,
            top_positive=top_positive,
            top_negative=top_negative,
            computed_at=cached.computed_at,
        )

    def _generate_narrative(
        self,
        predicted_yield: Optional[float],
        top_positive: List[dict],
        top_negative: List[dict],
        cow_name: Optional[str] = None,
        cow_status: Optional[str] = None,
        health_condition: Optional[str] = None,
        lang: str = "en",
    ) -> str:
        loc_cow = translate_cow_name(cow_name, lang) if cow_name else None
        subject = (
            translate("exp.subject_cow_named", lang, cow=loc_cow)
            if loc_cow
            else translate("exp.subject_cow_default", lang)
        )

        if top_negative and abs(top_negative[0]["shap_value"]) > 0.05:
            top_neg = top_negative[0]
            val_str = f" ({top_neg['value_formatted']})" if top_neg.get("value_formatted") else ""
            base = translate(
                "exp.neg_driver",
                lang,
                name=top_neg["display_name"],
                val=val_str,
                shap=f"{top_neg['shap_value']:.1f}",
            )
        elif top_positive and top_positive[0]["shap_value"] > 0.05:
            top_pos = top_positive[0]
            val_str = f" ({top_pos['value_formatted']})" if top_pos.get("value_formatted") else ""
            base = translate(
                "exp.pos_driver",
                lang,
                name=top_pos["display_name"],
                val=val_str,
                shap=f"{top_pos['shap_value']:.1f}",
            )
        else:
            base = translate("exp.baseline_note", lang, subject=subject)

        norm_status = (cow_status or "").strip().lower()
        norm_cond = (health_condition or "").strip().lower()
        has_cond = bool(norm_cond) and norm_cond not in ("normal", "healthy")

        if norm_status == "sick" or has_cond:
            who = f"'{loc_cow}'" if loc_cow else translate("exp.subject_cow_default", lang)
            loc_cond = translate_health_cond(norm_cond, lang) if lang != "en" else norm_cond
            if norm_status == "sick" and has_cond:
                status_note = translate("exp.sick_with_cond", lang, who=who, cond=loc_cond)
            elif norm_status == "sick":
                status_note = translate("exp.sick_only", lang, who=who)
            else:
                status_note = translate("exp.cond_only", lang, who=who, cond=loc_cond)
            return f"{base} {status_note}"

        return base

    def _generate_actionable_advice(self, top_negative: List[dict], lang: str = "en") -> str:
        if not top_negative or abs(top_negative[0]["shap_value"]) <= 0.05:
            return translate("exp.advice_neutral", lang)

        top_feat = top_negative[0].get("feature", "").lower()

        if top_feat in ("thi", "temperature", "humidity", "temp_humidity_interaction", "thi_squared", "feed_thi_interaction"):
            return translate("exp.advice_heat", lang)
        elif top_feat in ("feed", "feed_quantity_kg"):
            return translate("exp.advice_feed", lang)
        elif top_feat in ("body_condition_score", "weight", "age"):
            return translate("exp.advice_bcs", lang)
        elif top_feat in ("body_temperature_c", "health_condition", "health_status", "symptoms"):
            return translate("exp.advice_health", lang)

        return translate("exp.advice_neutral", lang)

    def explain(
        self,
        user_id: str,
        prediction_id: Optional[str] = None,
        feature_vector: Optional[FeatureVector] = None,
        persist: bool = True,
    ) -> ExplainabilityResult:
        obs = None
        cow = None
        farm = None
        prediction = None

        if prediction_id:
            prediction = self.db.get(MilkPrediction, prediction_id)
            if prediction is None:
                raise ExplainabilityNotFound("Prediction not found")
            if prediction.owner_id != user_id:
                raise PermissionError("User does not own this prediction")

            cached_by_prediction = self.repo.get_by_prediction_id(prediction_id)
            if cached_by_prediction is not None:
                lang = get_user_language(self.db, user_id)
                obs_c = self.db.get(DailyObservation, prediction.observation_id) if getattr(prediction, "observation_id", None) else None
                cow_c = self.db.get(Cow, obs_c.cow_id) if obs_c else (self.db.get(Cow, prediction.cow_id) if getattr(prediction, "cow_id", None) else None)
                return self._localize_cached_result(cached_by_prediction, lang, cow=cow_c, obs=obs_c, prediction=prediction)

            if getattr(prediction, "observation_id", None) is None:
                raise ExplainabilityValidationError("Prediction has no linked observation and no feature_vector provided")
            obs = self.db.get(DailyObservation, prediction.observation_id)
            if obs is None:
                raise ExplainabilityNotFound("Observation not found")
            cow = self.db.get(Cow, obs.cow_id)
            if cow is None:
                raise ExplainabilityNotFound("Cow not found")
            if cow.owner_id != user_id:
                raise PermissionError("User does not own this cow")
            farm = self.db.get(Farm, cow.farm_id)
            if farm is None:
                raise ExplainabilityNotFound("Farm not found")
            ensure_record_accessible(farm, user_id)

            if feature_vector is None:
                feature_vector = FeatureEngineeringService(self.db).build_features_for_observation(user_id, obs.id)

        else:
            if feature_vector is None:
                raise ExplainabilityValidationError("Either prediction_id or feature_vector must be provided")
            obs_id = getattr(feature_vector, "observation_id", None)
            if obs_id is None:
                raise ExplainabilityValidationError("feature_vector must include observation_id when no prediction_id provided")
            obs = self.db.get(DailyObservation, obs_id)
            if obs is None:
                raise ExplainabilityNotFound("Observation not found")
            if obs.owner_id != user_id:
                raise PermissionError("User does not own this observation")
            cow = self.db.get(Cow, obs.cow_id)
            if cow is None:
                raise ExplainabilityNotFound("Cow not found")
            if cow.owner_id != user_id:
                raise PermissionError("User does not own this cow")
            farm = self.db.get(Farm, cow.farm_id)
            if farm is None:
                raise ExplainabilityNotFound("Farm not found")
            ensure_record_accessible(farm, user_id)

        model = self._load_model()
        model_version = getattr(model, "__version__", os.path.basename(self.model_path or "best_milk_model.pkl"))

        fv = feature_vector
        ordered = self._feature_order(fv)

        fingerprint = self._fingerprint(model_version, ordered)
        cached = self.repo.get_by_fingerprint(fingerprint)
        if cached is not None:
            lang = get_user_language(self.db, user_id)
            return self._localize_cached_result(cached, lang, cow=cow, obs=obs, prediction=prediction)

        # Compute SHAP values
        vals = None
        try:
            import shap
            try:
                explainer = shap.TreeExplainer(model)
                x = np.array([ordered])
                shap_values = explainer.shap_values(x)
                vals = shap_values[0] if (isinstance(shap_values, np.ndarray) and shap_values.ndim == 2) else (shap_values[0] if isinstance(shap_values, list) else shap_values)
            except Exception:
                # Fallback for LinearRegression / Non-tree models
                if hasattr(model, "coef_") and len(model.coef_) == len(ordered):
                    coefs = np.array(model.coef_, dtype=float)
                    vals = coefs * np.array(ordered, dtype=float)
                else:
                    explainer = shap.Explainer(model, np.zeros((1, len(ordered))))
                    shap_values = explainer(np.array([ordered]))
                    vals = getattr(shap_values, "values", shap_values)[0]
        except Exception as e:
            logger.warning(f"SHAP explanation fallback used: {e}")
            if hasattr(model, "coef_") and len(model.coef_) == len(ordered):
                vals = np.array(model.coef_, dtype=float) * np.array(ordered, dtype=float)
            else:
                vals = np.zeros(len(ordered))


        from app.core.project_paths import ensure_project_root_on_path
        ensure_project_root_on_path()
        from config import ALL_FEATURES as CF

        lang = get_user_language(self.db, user_id)
        features = []
        for i, feat in enumerate(CF):
            v = float(getattr(fv, feat))
            try:
                raw_sv = vals[i] if (vals is not None and i < len(vals)) else 0.0
                sv = float(raw_sv)  # type: ignore[arg-type]
            except Exception:
                sv = 0.0
            direction = "Positive" if sv > 0.01 else ("Negative" if sv < -0.01 else "Neutral")
            features.append(
                {
                    "feature": feat,
                    "display_name": get_display_feature_name(feat, lang=lang),
                    "value": v,
                    "value_formatted": format_feature_value(feat, v, lang=lang),
                    "shap_value": sv,
                    "impact_direction": direction,
                    "impact_description": format_impact_description(sv, lang=lang),
                }
            )

        features_sorted = sorted(features, key=lambda d: abs(d["shap_value"]), reverse=True)
        for idx, it in enumerate(features_sorted, start=1):
            it["rank"] = idx

        top_positive = [f for f in features_sorted if f["shap_value"] > 0][:5]
        top_negative = [f for f in features_sorted if f["shap_value"] < 0][:5]

        cow_name = cow.name or cow.tag_id if cow else None
        cow_status = getattr(cow, "status", None) if cow else None
        obs_health_condition = getattr(obs, "health_condition", None) if obs else None
        pred_yield = float(prediction.predicted_milk_yield) if prediction else None
        narrative = self._generate_narrative(
            pred_yield,
            top_positive,
            top_negative,
            cow_name,
            cow_status=cow_status,
            health_condition=obs_health_condition,
            lang=lang,
        )
        advice = self._generate_actionable_advice(top_negative, lang=lang)

        result = ExplainabilityResult(
            prediction_id=prediction_id,
            fingerprint=fingerprint,
            owner_id=user_id,
            observation_id=obs.id if obs is not None else None,
            cow_id=getattr(cow, "id", None),
            farm_id=getattr(farm, "id", None),
            model_version=str(model_version),
            details={
                "features": features_sorted,
                "summary_narrative": narrative,
                "actionable_advice": advice,
                "cow_name": cow_name,
                "observation_date": obs.observation_date.strftime("%Y-%m-%d") if obs and obs.observation_date else None,
                "predicted_yield": pred_yield,
            },
            top_positive=top_positive,
            top_negative=top_negative,
        )

        if persist:
            saved = self.repo.save(result)
            return saved

        if getattr(result, "id", None) is None:
            result.id = str(uuid4())
        if getattr(result, "computed_at", None) is None:
            result.computed_at = datetime.now(timezone.utc)
        return result

    def explain_anomaly(self, user_id: str, anomaly_id: str) -> dict:
        anomaly = self.db.get(AnomalyRecord, anomaly_id)
        if anomaly is None:
            raise ExplainabilityNotFound("Anomaly record not found")
        if anomaly.owner_id != user_id:
            raise PermissionError("User does not own this anomaly record")

        lang = get_user_language(self.db, user_id)
        cow = self.db.get(Cow, anomaly.cow_id)
        cow_name = cow.name or cow.tag_id if cow else "Cow"
        tags = anomaly.issue_tags if isinstance(anomaly.issue_tags, list) else []

        details = anomaly.details or {}
        features = []
        idx = 1
        for k, v in details.items():
            if k in ("anomaly_score",):
                continue
            display = get_display_feature_name(k, lang=lang)
            val_fmt = format_feature_value(k, float(v) if isinstance(v, (int, float)) else None, lang=lang)
            features.append(
                {
                    "feature": k,
                    "display_name": display,
                    "value": float(v) if isinstance(v, (int, float)) else None,
                    "value_formatted": val_fmt,
                    "shap_value": anomaly.anomaly_score if "Drop" in display or "Stress" in display else -0.1,
                    "rank": idx,
                    "impact_direction": "Negative" if anomaly.severity != "Normal" else "Neutral",
                    "impact_description": translate("exp.anom_contrib", lang, sev=anomaly.severity),
                }
            )
            idx += 1

        score_pct = int(round(anomaly.anomaly_score * 100)) if anomaly.anomaly_score is not None else 0
        narrative = (
            translate("exp.anom_narrative", lang, cow=cow_name, sev=anomaly.severity, score=score_pct, tags=", ".join(tags))
            if tags
            else translate("exp.anom_normal", lang, cow=cow_name)
        )

        top_neg = [f for f in features if f["impact_direction"] == "Negative"]
        advice = self._generate_actionable_advice(top_neg, lang=lang)

        return {
            "id": anomaly.id,
            "anomaly_id": anomaly.id,
            "cow_id": anomaly.cow_id,
            "cow_name": cow_name,
            "farm_id": anomaly.farm_id,
            "anomaly_severity": anomaly.severity,
            "computed_at": anomaly.detected_at,
            "summary_narrative": narrative,
            "actionable_advice": advice,
            "features": features,
            "top_positive": [f for f in features if f["impact_direction"] == "Positive"],
            "top_negative": top_neg,
        }
