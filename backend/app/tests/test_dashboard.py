from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy.orm import Session

from app.models import (
    Cow,
    DailyObservation,
    Farm,
    HealthAlert,
    MilkPrediction,
    Recommendation,
    User,
    WeatherLog,
)
from app.services.dashboard_service import DashboardService


def _create_owner_entities(session: Session):
    user_id = str(uuid4())
    user = User(id=user_id, email=f"u{user_id}@example.com", full_name="Dashboard User")
    session.add(user)
    session.flush()
    farm = Farm(id=str(uuid4()), name="Dashboard Farm", timezone="UTC", created_by=user.id)
    session.add(farm)
    session.flush()
    cow = Cow(
        id=str(uuid4()),
        farm_id=farm.id,
        tag_id="DASH1",
        owner_id=user.id,
        created_by=user.id,
        birth_date=date.today(),
        weight_kg=450.0,
    )
    session.add(cow)
    session.flush()
    observation = DailyObservation(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_date=date.today(),
        owner_id=user.id,
    )
    session.add(observation)
    session.commit()
    return user, farm, cow, observation


def test_dashboard_summary_empty_farm(db_session: Session):
    user, farm, _, _ = _create_owner_entities(db_session)
    service = DashboardService(db_session)

    summary = service.get_dashboard_summary(user.id, farm.id)

    assert summary["farm"].id == farm.id
    assert summary["active_cow_count"] == 1
    assert summary["herd_summary"] == [{"status": "active", "count": 1}]
    assert summary["todays_milk_predictions"] == []
    assert summary["average_predicted_milk_yield"] == 0.0
    assert summary["todays_weather"] is None
    assert summary["active_health_alerts"] == []
    assert summary["recent_recommendations"] == []
    assert len(summary["recent_observations"]) == 1


def test_dashboard_summary_populated_farm(db_session: Session):
    user, farm, cow, observation = _create_owner_entities(db_session)
    weather = WeatherLog(
        id=str(uuid4()),
        farm_id=farm.id,
        owner_id=user.id,
        temperature=22.5,
        humidity=55.0,
        thi=68.0,
        recorded_at=datetime.now(timezone.utc),
    )
    prediction = MilkPrediction(
        id=str(uuid4()),
        cow_id=cow.id,
        predicted_milk_yield=20.0,
        model_version="v1",
        confidence_score=0.92,
        prediction_timestamp=datetime.now(timezone.utc),
        owner_id=user.id,
    )
    alert = HealthAlert(
        id=str(uuid4()),
        cow_id=cow.id,
        farm_id=farm.id,
        alert_level="Warning",
        alert_type="heat",
        description="Heat risk",
        confidence=0.75,
        owner_id=user.id,
    )
    recommendation = Recommendation(
        id=str(uuid4()),
        cow_id=cow.id,
        alert_id=alert.id,
        farm_id=farm.id,
        title="Check water",
        description="Provide extra water.",
        category="Heat Stress Management",
        priority="Medium",
        recommendation_type="generated",
        owner_id=user.id,
    )
    db_session.add_all([weather, prediction, alert, recommendation])
    db_session.commit()

    service = DashboardService(db_session)
    summary = service.get_dashboard_summary(user.id, farm.id)

    assert summary["active_cow_count"] == 1
    assert summary["todays_weather"].id == weather.id
    assert summary["active_health_alerts"][0].id == alert.id
    assert summary["recent_recommendations"][0].id == recommendation.id
    assert summary["average_predicted_milk_yield"] == 20.0
    assert summary["todays_milk_predictions"][0].id == prediction.id


def test_dashboard_trends_and_observation_history(db_session: Session):
    user, farm, cow, observation = _create_owner_entities(db_session)
    db_session.add_all([
        WeatherLog(
            id=str(uuid4()),
            farm_id=farm.id,
            owner_id=user.id,
            temperature=20.0,
            humidity=50.0,
            thi=65.0,
            recorded_at=datetime.now(timezone.utc),
        ),
        MilkPrediction(
            id=str(uuid4()),
            cow_id=cow.id,
            predicted_milk_yield=18.0,
            model_version="v1",
            confidence_score=0.85,
            prediction_timestamp=datetime.now(timezone.utc),
            owner_id=user.id,
        ),
        HealthAlert(
            id=str(uuid4()),
            cow_id=cow.id,
            farm_id=farm.id,
            alert_level="Warning",
            alert_type="health",
            description="Mild alert",
            confidence=0.7,
            owner_id=user.id,
        ),
    ])
    db_session.commit()

    service = DashboardService(db_session)
    milk_trends = service.get_milk_yield_trends(user.id, farm.id)
    alert_trends = service.get_health_alert_trends(user.id, farm.id)
    weather_trends = service.get_weather_trends(user.id, farm.id)
    observations = service.get_observation_history(user.id, farm.id)

    assert milk_trends
    assert alert_trends
    assert weather_trends
    assert observations[0]["cow_id"] == cow.id


def test_dashboard_invalid_ownership(db_session: Session):
    user, farm, _, _ = _create_owner_entities(db_session)
    other_user_id = str(uuid4())
    other_user = User(id=other_user_id, email=f"u{other_user_id}@example.com", full_name="Other User")
    db_session.add(other_user)
    db_session.commit()

    service = DashboardService(db_session)
    try:
        service.get_dashboard_summary(other_user.id, farm.id)
        assert False, "Expected PermissionError"
    except PermissionError:
        assert True


def test_dashboard_today_milk_only_and_trends_by_observation_date(db_session: Session):
    user, farm, cow, _ = _create_owner_entities(db_session)
    today = date.today()
    yesterday = today - timedelta(days=1)

    obs_yesterday = DailyObservation(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_date=yesterday,
        milk_produced_liters=50.0,
        owner_id=user.id,
    )
    obs_today = DailyObservation(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_date=today,
        milk_produced_liters=25.5,
        owner_id=user.id,
    )
    db_session.add_all([obs_yesterday, obs_today])
    db_session.flush()

    now = datetime.now(timezone.utc)
    # Earlier & latest predictions for today's observation, plus a prediction run today for yesterday's obs
    pred_today_old = MilkPrediction(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_id=obs_today.id,
        predicted_milk_yield=20.0,
        model_version="v1",
        prediction_timestamp=now - timedelta(minutes=10),
        owner_id=user.id,
    )
    pred_today_latest = MilkPrediction(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_id=obs_today.id,
        predicted_milk_yield=26.0,
        model_version="v1",
        prediction_timestamp=now,
        owner_id=user.id,
    )
    pred_yesterday_obs = MilkPrediction(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_id=obs_yesterday.id,
        predicted_milk_yield=48.0,
        model_version="v1",
        prediction_timestamp=now,
        owner_id=user.id,
    )
    db_session.add_all([pred_today_old, pred_today_latest, pred_yesterday_obs])
    db_session.commit()

    service = DashboardService(db_session)
    summary = service.get_dashboard_summary(user.id, farm.id)

    # Must strictly sum today's milk (25.5), NOT yesterday + today (75.5)
    assert summary["todays_milk_produced"] == 25.5
    assert summary["total_milk_produced"] == 25.5
    # Must only return today's latest deduplicated prediction per cow (26.0)
    assert len(summary["todays_milk_predictions"]) == 1
    assert summary["todays_milk_predictions"][0].id == pred_today_latest.id
    assert summary["average_predicted_milk_yield"] == 26.0

    trends = service.get_milk_yield_trends(user.id, farm.id, days=7)
    by_date = {row["date"]: row for row in trends}
    assert yesterday in by_date
    assert today in by_date
    assert by_date[yesterday]["total_predicted_milk_yield"] == 48.0
    assert by_date[today]["total_predicted_milk_yield"] == 26.0


def test_dashboard_auto_backfills_missing_recent_predictions(db_session: Session):
    user, farm, cow, _ = _create_owner_entities(db_session)
    # Give cow age & weight and farm weather so model prediction succeeds
    cow.birth_date = date.today() - timedelta(days=365 * 4)
    cow.weight_kg = 500.0
    today = date.today()
    yesterday = today - timedelta(days=1)

    weather = WeatherLog(
        id=str(uuid4()),
        farm_id=farm.id,
        owner_id=user.id,
        temperature=24.0,
        humidity=55.0,
        thi=70.0,
        recorded_at=datetime.now(timezone.utc),
    )
    obs_y = DailyObservation(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_date=yesterday,
        milk_produced_liters=21.0,
        feed_quantity_kg=22.0,
        owner_id=user.id,
    )
    obs_t = DailyObservation(
        id=str(uuid4()),
        cow_id=cow.id,
        observation_date=today,
        milk_produced_liters=22.5,
        feed_quantity_kg=23.0,
        owner_id=user.id,
    )
    # Dry cow should be skipped during backfill
    dry_cow = Cow(
        id=str(uuid4()),
        farm_id=farm.id,
        tag_id="DRY1",
        status="dry",
        birth_date=date.today() - timedelta(days=365 * 5),
        weight_kg=520.0,
        owner_id=user.id,
        created_by=user.id,
    )
    obs_dry = DailyObservation(
        id=str(uuid4()),
        cow_id=dry_cow.id,
        observation_date=today,
        milk_produced_liters=0.0,
        feed_quantity_kg=15.0,
        owner_id=user.id,
    )
    db_session.add_all([weather, obs_y, obs_t, dry_cow, obs_dry])
    db_session.commit()

    service = DashboardService(db_session)
    summary = service.get_dashboard_summary(user.id, farm.id)

    assert summary["todays_milk_produced"] == 22.5
    assert len(summary["todays_milk_predictions"]) == 1
    assert summary["todays_milk_predictions"][0].cow_id == cow.id
    assert summary["todays_milk_predictions"][0].predicted_milk_yield > 0

    trends = service.get_milk_yield_trends(user.id, farm.id, days=7)
    by_date = {row["date"]: row for row in trends}
    assert yesterday in by_date
    assert today in by_date
    assert by_date[yesterday]["total_predicted_milk_yield"] > 0
    assert by_date[today]["total_predicted_milk_yield"] > 0
