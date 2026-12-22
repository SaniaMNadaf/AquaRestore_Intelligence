from datetime import date

import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from . import models, schemas
from .auth import get_current_user
from .database import get_db
from .parameters import comparison_unit, comparison_value, normalize_parameter

router = APIRouter(prefix="/api/analysis", tags=["Environmental Analysis"])
VALID_SOURCE_TYPES = {
    "laboratory",
    "field_measurement",
    "satellite_derived",
    "other",
}
MIN_COMPARISON_OBSERVATIONS = 3


def _parameter_direction(parameter):
    if parameter == "DO":
        return "higher"
    if parameter in ("BOD", "COD", "turbidity", "coliform"):
        return "lower"
    return None


def _summary(values, dates, parameter):
    ordered = sorted(zip(dates, values), key=lambda item: item[0])
    daily_values = {}
    for observed_date, value in ordered:
        daily_values.setdefault(observed_date, []).append(float(value))
    daily_series = [
        (observed_date, float(np.mean(day_values)))
        for observed_date, day_values in sorted(daily_values.items())
    ]

    values_array = np.asarray(values, dtype=float)
    count = len(values_array)
    trend = {
        "status": "insufficient_data",
        "slope_per_day": None,
        "recurring_deterioration": "inconclusive",
    }
    if len(daily_series) >= 3:
        elapsed_days = np.asarray([
            (observed_date - daily_series[0][0]).days
            for observed_date, _ in daily_series
        ], dtype=float)
        day_values = np.asarray([value for _, value in daily_series])
        slope = float(np.polyfit(elapsed_days, day_values, 1)[0])
        trend["status"] = "estimated"
        trend["slope_per_day"] = slope

        direction = _parameter_direction(parameter)
        if direction is None or len(daily_series) < 4:
            trend["recurring_deterioration"] = "inconclusive"
        else:
            deltas = np.diff(day_values)
            adverse = deltas < 0 if direction == "higher" else deltas > 0
            trend["recurring_deterioration"] = (
                "observed" if _has_three_consecutive(adverse) else "not_observed"
            )

    return {
        "observation_count": count,
        "minimum": float(np.min(values_array)) if count else None,
        "maximum": float(np.max(values_array)) if count else None,
        "mean": float(np.mean(values_array)) if count else None,
        "median": float(np.median(values_array)) if count else None,
        "standard_deviation": (
            float(np.std(values_array, ddof=1)) if count > 1 else None
        ),
        "time_series": [
            {"date": observed_date, "value": value}
            for observed_date, value in daily_series
        ],
        "trend": trend,
    }


def _has_three_consecutive(values):
    consecutive = 0
    for value in values:
        consecutive = consecutive + 1 if value else 0
        if consecutive >= 3:
            return True
    return False


def _group_key(row):
    return (
        row.source_type,
        row.unit,
        row.sampling_location,
        row.measurement_method,
        row.source_name,
    )


def _analysis_group_metadata(key):
    source_type, unit, location, method, source_name = key
    return {
        "source_type": source_type,
        "unit": unit,
        "sampling_location": location,
        "measurement_method": method,
        "source_name": source_name,
    }


def _matching_rows(
    db,
    water_body_id,
    parameter,
    period,
    source_type,
    sampling_location,
    measurement_method,
    source_name,
):
    query = db.query(models.EnvironmentalObservation).filter(
        models.EnvironmentalObservation.water_body_id == water_body_id,
        models.EnvironmentalObservation.parameter == parameter,
        models.EnvironmentalObservation.observation_date >= period.start_date,
        models.EnvironmentalObservation.observation_date <= period.end_date,
        models.EnvironmentalObservation.source_type == source_type,
        models.EnvironmentalObservation.sampling_location == sampling_location,
        models.EnvironmentalObservation.measurement_method == measurement_method,
    )
    if source_name is not None:
        query = query.filter(
            models.EnvironmentalObservation.source_name == source_name
        )
    return query.order_by(
        models.EnvironmentalObservation.observation_date,
        models.EnvironmentalObservation.id,
    ).all()


def _require_water_body(db, water_body_id):
    water_body = db.get(models.WaterBody, water_body_id)
    if water_body is None:
        raise HTTPException(status_code=404, detail="Water body not found")
    return water_body


def _compare_rows(db, water_body_id, parameter, period_a, period_b, filters,
                  ph_min, ph_max):
    rows_a = _matching_rows(
        db, water_body_id, parameter, period_a,
        filters["source_type"], filters["sampling_location"],
        filters["measurement_method"], filters["source_name"],
    )
    rows_b = _matching_rows(
        db, water_body_id, parameter, period_b,
        filters["source_type"], filters["sampling_location"],
        filters["measurement_method"], filters["source_name"],
    )

    used_units = {row.unit for row in rows_a + rows_b}
    canonical_units = {
        comparison_unit(parameter, unit) for unit in used_units
    }
    if len(canonical_units) > 1:
        raise HTTPException(
            status_code=422,
            detail="Observations use incompatible units for comparison",
        )

    unit = next(iter(canonical_units), None)

    def convert_rows(rows):
        return [
            comparison_value(parameter, row.value, row.unit)
            for row in rows
        ]

    values_a = convert_rows(rows_a)
    values_b = convert_rows(rows_b)
    summary_a = _summary(
        values_a, [row.observation_date for row in rows_a], parameter
    )
    summary_b = _summary(
        values_b, [row.observation_date for row in rows_b], parameter
    )
    enough_data = (
        summary_a["observation_count"] >= MIN_COMPARISON_OBSERVATIONS
        and summary_b["observation_count"] >= MIN_COMPARISON_OBSERVATIONS
        and len(summary_a["time_series"]) >= 2
        and len(summary_b["time_series"]) >= 2
    )
    if not enough_data:
        return {
            "status": "insufficient_data",
            "parameter": parameter,
            "unit": unit,
            "period_a": {"period": period_a, **summary_a},
            "period_b": {"period": period_b, **summary_b},
            "change": None,
            "interpretation": (
                "At least three observations on two or more dates are required "
                "in each period."
            ),
            "recurring_deterioration": "inconclusive",
            "provenance": filters,
        }

    mean_a = summary_a["mean"]
    mean_b = summary_b["mean"]
    absolute_change = mean_b - mean_a
    percent_change = None
    if parameter not in ("pH", "temperature") and mean_a != 0:
        percent_change = absolute_change / abs(mean_a) * 100

    direction = _parameter_direction(parameter)
    interpretation = "inconclusive"
    if parameter == "pH":
        if ph_min is not None:
            distance_a = _distance_from_range(mean_a, ph_min, ph_max)
            distance_b = _distance_from_range(mean_b, ph_min, ph_max)
            if distance_b < distance_a:
                interpretation = "potential_improvement_toward_range"
            elif distance_b > distance_a:
                interpretation = "potential_deterioration_away_from_range"
            else:
                interpretation = "no_change_in_range_distance"
        else:
            interpretation = "inconclusive_without_applicable_pH_range"
    elif direction is not None:
        if absolute_change == 0:
            interpretation = "no_change"
        elif (absolute_change > 0) == (direction == "higher"):
            interpretation = "potential_improvement"
        else:
            interpretation = "potential_deterioration"

    all_rows = sorted(rows_a + rows_b, key=lambda row: row.observation_date)
    canonical_values = [
        comparison_value(parameter, row.value, row.unit)
        for row in all_rows
    ]
    trend = _summary(
        canonical_values,
        [row.observation_date for row in all_rows],
        parameter,
    )["trend"]

    return {
        "status": "compared",
        "parameter": parameter,
        "unit": unit,
        "period_a": {"period": period_a, **summary_a},
        "period_b": {"period": period_b, **summary_b},
        "change": {
            "mean_absolute": absolute_change,
            "mean_percent": percent_change,
        },
        "interpretation": interpretation,
        "recurring_deterioration": trend["recurring_deterioration"],
        "provenance": filters,
    }


def _distance_from_range(value, lower, upper):
    if lower <= value <= upper:
        return 0.0
    return lower - value if value < lower else value - upper


def _validate_source_type(source_type):
    if source_type not in VALID_SOURCE_TYPES:
        raise HTTPException(status_code=422, detail="Invalid source type")


@router.get("/water-bodies/{water_body_id}/parameters/{parameter}")
def analyze_parameter(
    water_body_id: int,
    parameter: str,
    start_date: date | None = None,
    end_date: date | None = None,
    source_type: str | None = None,
    unit: str | None = None,
    sampling_location: str | None = None,
    measurement_method: str | None = None,
    source_name: str | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    water_body = _require_water_body(db, water_body_id)
    try:
        normalized_parameter = normalize_parameter(parameter)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    if start_date and end_date and end_date < start_date:
        raise HTTPException(
            status_code=422,
            detail="End date cannot be before start date",
        )
    if source_type:
        _validate_source_type(source_type)

    query = db.query(models.EnvironmentalObservation).filter(
        models.EnvironmentalObservation.water_body_id == water_body_id,
        models.EnvironmentalObservation.parameter == normalized_parameter,
    )
    if start_date:
        query = query.filter(
            models.EnvironmentalObservation.observation_date >= start_date
        )
    if end_date:
        query = query.filter(
            models.EnvironmentalObservation.observation_date <= end_date
        )
    for field, value in (
        ("source_type", source_type),
        ("unit", unit),
        ("sampling_location", sampling_location),
        ("measurement_method", measurement_method),
        ("source_name", source_name),
    ):
        if value is not None:
            query = query.filter(
                getattr(models.EnvironmentalObservation, field) == value
            )
    rows = query.order_by(
        models.EnvironmentalObservation.observation_date,
        models.EnvironmentalObservation.id,
    ).all()

    groups = {}
    for row in rows:
        groups.setdefault(_group_key(row), []).append(row)
    group_results = []
    for key, group_rows in groups.items():
        summary = _summary(
            [row.value for row in group_rows],
            [row.observation_date for row in group_rows],
            normalized_parameter,
        )
        group_results.append({
            **_analysis_group_metadata(key),
            **summary,
            "missing_location_count": sum(
                row.sampling_location is None for row in group_rows
            ),
            "missing_method_count": sum(
                row.measurement_method is None for row in group_rows
            ),
            "missing_source_name_count": sum(
                row.source_name is None for row in group_rows
            ),
            "calendar_days_without_observations": max(
                0,
                (
                    max(row.observation_date for row in group_rows)
                    - min(row.observation_date for row in group_rows)
                ).days + 1 - len({
                    row.observation_date for row in group_rows
                }),
            ) if group_rows else 0,
        })

    return {
        "water_body_id": water_body.id,
        "water_body_name": water_body.name,
        "parameter": normalized_parameter,
        "filters": {
            "start_date": start_date,
            "end_date": end_date,
            "source_type": source_type,
            "unit": unit,
            "sampling_location": sampling_location,
            "measurement_method": measurement_method,
            "source_name": source_name,
        },
        "observation_count": len(rows),
        "groups": group_results,
        "data_quality": {
            "missing_values": 0,
            "missing_location_count": sum(
                row.sampling_location is None for row in rows
            ),
            "missing_method_count": sum(
                row.measurement_method is None for row in rows
            ),
            "missing_source_name_count": sum(
                row.source_name is None for row in rows
            ),
            "calendar_gaps_are_descriptive_not_assumed_sampling_gaps": True,
        },
        "trend_interpretation_is_descriptive_only": True,
    }


@router.post("/compare")
def compare_periods(
    data: schemas.HistoricalComparisonRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    _require_water_body(db, data.water_body_id)
    filters = {
        "source_type": data.source_type,
        "sampling_location": data.sampling_location,
        "measurement_method": data.measurement_method,
        "source_name": data.source_name,
    }
    return _compare_rows(
        db,
        data.water_body_id,
        data.parameter,
        data.period_a,
        data.period_b,
        filters,
        data.ph_min,
        data.ph_max,
    )


@router.post("/restoration-activities/{activity_id}/compare")
def compare_restoration_periods(
    activity_id: int,
    data: schemas.RestorationComparisonRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    activity = db.get(models.RestorationActivity, activity_id)
    if activity is None:
        raise HTTPException(
            status_code=404,
            detail="Restoration activity not found",
        )
    if activity.end_date is None:
        raise HTTPException(
            status_code=422,
            detail="A documented restoration end date is required",
        )
    if data.before.end_date >= activity.start_date:
        raise HTTPException(
            status_code=422,
            detail="Before period must end before the documented activity start",
        )
    if data.after.start_date <= activity.end_date:
        raise HTTPException(
            status_code=422,
            detail="After period must start after the documented activity end",
        )
    filters = {
        "source_type": data.source_type,
        "sampling_location": data.sampling_location,
        "measurement_method": data.measurement_method,
        "source_name": data.source_name,
        "restoration_activity_id": activity.id,
        "documented_start_date": activity.start_date,
        "documented_end_date": activity.end_date,
    }
    return _compare_rows(
        db,
        activity.water_body_id,
        data.parameter,
        data.before,
        data.after,
        filters,
        data.ph_min,
        data.ph_max,
    )
