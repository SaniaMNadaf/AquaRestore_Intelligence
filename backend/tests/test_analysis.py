from datetime import date

from app import models


def _record(
    lake_id, observed_date, value, parameter="BOD", unit="mg/L",
    source_type="laboratory", location="Synthetic station",
    method="Synthetic method",
):
    return models.EnvironmentalObservation(
        water_body_id=lake_id,
        parameter=parameter,
        value=value,
        unit=unit,
        observation_date=date.fromisoformat(observed_date),
        source_type=source_type,
        source_name="Synthetic source",
        sampling_location=location,
        measurement_method=method,
    )


def test_parameter_statistics_empty_data_and_quality_indicators(
    client, actors, lake_id, test_database
):
    headers = actors["reviewer"]["headers"]
    empty = client.get(
        f"/api/analysis/water-bodies/{lake_id}/parameters/BOD",
        headers=headers,
    )
    assert empty.status_code == 200
    assert empty.json()["observation_count"] == 0
    assert empty.json()["groups"] == []

    with test_database() as db:
        db.add_all([
            _record(lake_id, "2025-01-01", 2),
            _record(lake_id, "2025-01-03", 4),
            _record(lake_id, "2025-01-05", 6),
            _record(
                lake_id, "2025-01-07", 8,
                source_type="satellite_derived",
                location="Synthetic tile",
                method="Synthetic remote method",
            ),
            _record(
                lake_id, "2025-01-09", 10,
                location=None,
                method=None,
            ),
        ])
        db.commit()

    result = client.get(
        f"/api/analysis/water-bodies/{lake_id}/parameters/bod",
        headers=headers,
    ).json()
    assert result["observation_count"] == 5
    assert len(result["groups"]) == 3
    laboratory = next(
        group for group in result["groups"]
        if group["source_type"] == "laboratory"
        and group["sampling_location"] == "Synthetic station"
    )
    assert laboratory["minimum"] == 2
    assert laboratory["maximum"] == 6
    assert laboratory["mean"] == 4
    assert laboratory["median"] == 4
    assert len(laboratory["time_series"]) == 3
    assert laboratory["trend"]["status"] == "estimated"
    assert result["data_quality"]["missing_location_count"] == 1


def test_historical_comparison_converts_units_and_detects_deterioration(
    client, actors, lake_id, test_database
):
    with test_database() as db:
        for observed_date, value, unit in (
            ("2024-01-01", 5, "mg/L"),
            ("2024-01-02", 6, "mg/L"),
            ("2024-01-03", 7, "mg/L"),
            ("2025-01-01", 8, "g/m³"),
            ("2025-01-02", 9, "mg/L"),
            ("2025-01-03", 10, "mg/L"),
        ):
            db.add(_record(lake_id, observed_date, value, unit=unit))
        db.commit()

    request = {
        "water_body_id": lake_id,
        "parameter": "BOD",
        "period_a": {"start_date": "2024-01-01", "end_date": "2024-01-31"},
        "period_b": {"start_date": "2025-01-01", "end_date": "2025-01-31"},
        "source_type": "laboratory",
        "sampling_location": "Synthetic station",
        "measurement_method": "Synthetic method",
        "source_name": "Synthetic source",
    }
    response = client.post(
        "/api/analysis/compare",
        json=request,
        headers=actors["reviewer"]["headers"],
    )
    assert response.status_code == 200
    result = response.json()
    assert result["status"] == "compared"
    assert result["unit"] == "mg/L"
    assert result["change"]["mean_absolute"] == 3
    assert result["interpretation"] == "potential_deterioration"
    assert result["recurring_deterioration"] == "observed"


def test_comparison_rejects_incompatible_units_and_reports_insufficient_data(
    client, actors, lake_id, test_database
):
    with test_database() as db:
        db.add_all([
            _record(
                lake_id, "2024-01-01", 10, parameter="coliform",
                unit="CFU/100 mL",
            ),
            _record(
                lake_id, "2024-01-02", 11, parameter="coliform",
                unit="CFU/100 mL",
            ),
            _record(
                lake_id, "2024-01-03", 12, parameter="coliform",
                unit="CFU/100 mL",
            ),
            _record(
                lake_id, "2025-01-01", 10, parameter="coliform",
                unit="MPN/100 mL",
            ),
            _record(
                lake_id, "2025-01-02", 11, parameter="coliform",
                unit="MPN/100 mL",
            ),
            _record(
                lake_id, "2025-01-03", 12, parameter="coliform",
                unit="MPN/100 mL",
            ),
        ])
        db.commit()

    request = {
        "water_body_id": lake_id,
        "parameter": "coliform",
        "period_a": {"start_date": "2024-01-01", "end_date": "2024-01-31"},
        "period_b": {"start_date": "2025-01-01", "end_date": "2025-01-31"},
        "source_type": "laboratory",
        "sampling_location": "Synthetic station",
        "measurement_method": "Synthetic method",
        "source_name": "Synthetic source",
    }
    incompatible = client.post(
        "/api/analysis/compare",
        json=request,
        headers=actors["reviewer"]["headers"],
    )
    assert incompatible.status_code == 422

    request["parameter"] = "pH"
    insufficient = client.post(
        "/api/analysis/compare",
        json=request,
        headers=actors["reviewer"]["headers"],
    )
    assert insufficient.status_code == 200
    assert insufficient.json()["status"] == "insufficient_data"


def test_pH_is_inconclusive_without_reference_range_and_activity_dates_are_real(
    client, actors, lake_id, test_database
):
    with test_database() as db:
        for observed_date, value in (
            ("2024-01-01", 6.2),
            ("2024-01-02", 6.4),
            ("2024-01-03", 6.5),
            ("2025-01-01", 7.0),
            ("2025-01-02", 7.1),
            ("2025-01-03", 7.2),
        ):
            db.add(_record(
                lake_id, observed_date, value, parameter="pH", unit="pH"
            ))
        db.commit()

    comparison = client.post(
        "/api/analysis/compare",
        json={
            "water_body_id": lake_id,
            "parameter": "pH",
            "period_a": {
                "start_date": "2024-01-01", "end_date": "2024-01-31"
            },
            "period_b": {
                "start_date": "2025-01-01", "end_date": "2025-01-31"
            },
            "source_type": "laboratory",
            "sampling_location": "Synthetic station",
            "measurement_method": "Synthetic method",
            "source_name": "Synthetic source",
        },
        headers=actors["reviewer"]["headers"],
    )
    assert comparison.json()["interpretation"] == (
        "inconclusive_without_applicable_pH_range"
    )

    activity = client.post(
        "/api/restoration-activities/",
        headers=actors["admin"]["headers"],
        json={
            "water_body_id": lake_id,
            "activity_type": "Synthetic activity",
            "description": "Synthetic dates for comparison testing.",
            "start_date": "2024-06-10",
            "end_date": "2024-06-20",
            "status": "completed",
        },
    ).json()
    result = client.post(
        f"/api/analysis/restoration-activities/{activity['id']}/compare",
        headers=actors["reviewer"]["headers"],
        json={
            "parameter": "pH",
            "before": {
                "start_date": "2024-01-01", "end_date": "2024-01-31"
            },
            "after": {
                "start_date": "2025-01-01", "end_date": "2025-01-31"
            },
            "source_type": "laboratory",
            "sampling_location": "Synthetic station",
            "measurement_method": "Synthetic method",
            "source_name": "Synthetic source",
        },
    )
    assert result.status_code == 200
    assert result.json()["provenance"]["documented_start_date"] == "2024-06-10"
    assert result.json()["provenance"]["documented_end_date"] == "2024-06-20"
