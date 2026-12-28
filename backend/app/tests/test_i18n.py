from __future__ import annotations

import re
from datetime import date, datetime, timezone

from app.core.i18n import (
    MESSAGES,
    SUPPORTED_LANGUAGES,
    get_user_language,
    localize_recommendation_dict,
    request_lang_ctx,
    translate,
    translate_anomaly_tag,
    translate_cow_name,
)
from app.models import Cow, DailyObservation, ExplainabilityResult, Farm, HealthAlert, MilkPrediction, UserPreference
from app.services.digital_twin_service import DigitalTwinService
from app.services.explainability_service import ExplainabilityService
from app.services.health_alert_service import HealthAlertService
from app.services.recommendation_service import RecommendationService
from app.services.what_if_service import WhatIfService


def _placeholders(template: str) -> set[str]:
    return set(re.findall(r"\{([a-zA-Z0-9_]+)\}", template))


def test_backend_i18n_parity_and_placeholders():
    assert MESSAGES, "MESSAGES should not be empty"
    for key, table in MESSAGES.items():
        missing = [lang for lang in SUPPORTED_LANGUAGES if lang not in table]
        assert not missing, f"Key {key} missing languages: {missing}"
        en_ph = _placeholders(table["en"])
        for lang in SUPPORTED_LANGUAGES:
            assert table[lang].strip(), f"Key {key} has empty translation for {lang}"
            assert _placeholders(table[lang]) == en_ph, (
                f"Placeholder mismatch for {key} ({lang}): {table[lang]!r} vs {table['en']!r}"
            )


def test_translate_interpolation_and_fallback():
    out_hi = translate("pred.err_dry", "hi", cow="Tamarind")
    assert "Tamarind" in out_hi
    assert "सूखी" in out_hi

    out_mr = translate("pred.err_dry", "mr", cow="Tamarind")
    assert "Tamarind" in out_mr
    assert "भाकड" in out_mr

    out_kn = translate("pred.err_dry", "kn", cow="Tamarind")
    assert "Tamarind" in out_kn
    assert "ಒಣ" in out_kn

    # Unknown language falls back to English
    out_fallback = translate("pred.err_dry", "xx", cow="Tamarind")
    assert "Dry" in out_fallback


def test_get_user_language_and_cached_explainability_localization(db_session, current_user_id):
    # Create pref in Hindi
    pref = UserPreference(user_id=current_user_id, preferred_language="hi")
    db_session.add(pref)
    db_session.commit()

    assert get_user_language(db_session, current_user_id) == "hi"

    farm = Farm(name="Test Farm", created_by=current_user_id, location_city="Pune", location_country="India")
    db_session.add(farm)
    db_session.flush()

    cow = Cow(farm_id=farm.id, owner_id=current_user_id, tag_id="T-901", name="Gauri", status="active")
    db_session.add(cow)
    db_session.flush()

    obs = DailyObservation(
        cow_id=cow.id,
        owner_id=current_user_id,
        observation_date=date(2026, 12, 20),
        milk_produced_liters=18.5,
        feed_quantity_kg=22.0,
        body_temperature_c=40.1,
        health_condition="fever",
    )
    db_session.add(obs)
    db_session.flush()

    pred = MilkPrediction(
        cow_id=cow.id,
        observation_id=obs.id,
        owner_id=current_user_id,
        predicted_milk_yield=19.0,
        model_version="best_milk_model.pkl",
    )
    db_session.add(pred)
    db_session.flush()

    cached = ExplainabilityResult(
        prediction_id=pred.id,
        fingerprint="fp-i18n-test",
        owner_id=current_user_id,
        observation_id=obs.id,
        cow_id=cow.id,
        farm_id=farm.id,
        model_version="best_milk_model.pkl",
        details={
            "cow_name": "Gauri",
            "predicted_yield": 19.0,
            "summary_narrative": "English cached narrative",
            "actionable_advice": "English cached advice",
            "features": [
                {
                    "feature": "feed",
                    "display_name": "Daily Feed Intake (kg)",
                    "value": 22.0,
                    "value_formatted": "22.0 kg",
                    "shap_value": -1.2,
                    "impact_direction": "Negative",
                    "impact_description": "-1.20 L/day model-estimated contribution",
                }
            ],
        },
        top_positive=[],
        top_negative=[],
        computed_at=datetime.now(timezone.utc),
    )
    db_session.add(cached)
    db_session.commit()

    svc = ExplainabilityService(db_session)
    localized = svc.explain(user_id=current_user_id, prediction_id=pred.id)
    assert localized.details is not None
    assert "दैनिक चारा" in localized.details["features"][0]["display_name"]
    assert "नोट:" in localized.details["summary_narrative"]
    # Original cached DB row must remain untouched
    db_session.refresh(cached)
    assert cached.details is not None
    assert cached.details["summary_narrative"] == "English cached narrative"

    # Health Alert enrichment in Hindi
    alert = HealthAlert(
        cow_id=cow.id,
        observation_id=obs.id,
        prediction_id=pred.id,
        farm_id=farm.id,
        owner_id=current_user_id,
        alert_level="Critical",
        alert_type="high_temperature",
        description="fever",
        confidence=0.9,
        resolved=False,
    )
    db_session.add(alert)
    db_session.commit()

    enriched = HealthAlertService(db_session).enrich_health_alert_response(alert)
    assert enriched.risk_display_name == translate("alert.name_temp", "hi")
    assert enriched.evidence is not None
    assert translate("ev.body_temp", "hi") in enriched.evidence
    assert enriched.recommended_actions is not None
    assert enriched.recommended_actions[0] == translate("alert.act_temp_1", "hi")

    # Recommendations generated in Hindi
    recs = RecommendationService(db_session).generate_recommendations(
        user_id=current_user_id,
        health_alert_id=alert.id,
        observation_id=obs.id,
        prediction_id=pred.id,
    )
    assert len(recs) >= 1
    assert any(r.title == translate("rec.vet_isolate_title", "hi") for r in recs)


def test_request_lang_ctx_cow_names_anomaly_tags_dt_and_what_if(db_session, current_user_id):
    # X-Language context overrides default DB language cleanly
    token = request_lang_ctx.set("mr")
    try:
        assert get_user_language(db_session, current_user_id) == "mr"
        # Known cow names + unknown phonetic cow names preserve digits
        assert translate_cow_name("Gauri", "mr") == "गौरी"
        assert translate_cow_name("Gauri", "hi") == "गौरी"
        assert translate_cow_name("Kamdhenu 2", "mr").endswith("2")
        assert translate_cow_name("Tamarind", "mr") != "Tamarind"

        # Anomaly tag localization
        assert translate_anomaly_tag("Abnormal Milk Drop", "mr") != "Abnormal Milk Drop"
        assert "ताप" in translate_anomaly_tag("Condition Anomaly (Fever)", "mr")

        # Stored DB Recommendation localization helper
        rec_mr = localize_recommendation_dict(
            {
                "id": "r1",
                "title": "Isolate cow and arrange immediate veterinary check",
                "description": "Original English",
                "why_reason": "cow showed fever (40.5°C) and milk dropped 40% vs 7-day baseline",
                "action_text": "Original English action",
            },
            "mr",
        )
        assert rec_mr["title"] != "Isolate cow and arrange immediate veterinary check"
        assert "40.5°C" in rec_mr["why_reason"]
        assert "40%" in rec_mr["why_reason"]

        farm = Farm(name="Marathi Farm", created_by=current_user_id, location_city="Pune", location_country="India")
        db_session.add(farm)
        db_session.flush()

        cow = Cow(
            farm_id=farm.id,
            owner_id=current_user_id,
            tag_id="MR-101",
            name="Lakshmi",
            birth_date=date(2022, 9, 10),
            weight_kg=450.0,
            status="active",
        )
        db_session.add(cow)
        db_session.flush()

        obs = DailyObservation(
            cow_id=cow.id,
            owner_id=current_user_id,
            observation_date=date(2026, 12, 20),
            milk_produced_liters=20.0,
            feed_quantity_kg=22.0,
            body_temperature_c=38.6,
            health_condition="normal",
        )
        db_session.add(obs)
        db_session.commit()

        dt = DigitalTwinService(db_session).get_herd_digital_twin(current_user_id, farm.id)
        assert len(dt.cow_states) == 1
        assert dt.cow_states[0].age_display != "4y 3m"

        cow_dt = DigitalTwinService(db_session).get_cow_digital_twin(current_user_id, cow.id)
        assert cow_dt.vital_signs[0].unit in ("लि", "किग्रॅ", "°C")
        assert "लक्ष्मी" in cow_dt.status_summary or "Lakshmi" in cow_dt.status_summary

        fin = WhatIfService(db_session)._compute_financial_impact(
            farm_id=farm.id,
            delta_milk_l=1.5,
            delta_feed_kg=0.0,
        )
        assert "With feed intake unchanged" not in fin.explanation_text
    finally:
        request_lang_ctx.reset(token)
