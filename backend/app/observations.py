import csv
from datetime import date
from io import StringIO

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from . import models, schemas
from .auth import get_current_user, require_roles
from .database import get_db
from .parameters import normalize_parameter

router = APIRouter(
    prefix="/api/environmental-observations",
    tags=["Environmental Observations"],
)

MAX_CSV_BYTES = 5 * 1024 * 1024
MAX_CSV_ROWS = 10_000
CSV_REQUIRED_COLUMNS = {
    "parameter",
    "value",
    "unit",
    "observation_date",
    "source_type",
}


def _duplicate_query(db, water_body_id, observation, exclude_id=None):
    query = db.query(models.EnvironmentalObservation).filter(
        models.EnvironmentalObservation.water_body_id == water_body_id,
        models.EnvironmentalObservation.parameter == observation.parameter,
        models.EnvironmentalObservation.observation_date
        == observation.observation_date,
        models.EnvironmentalObservation.source_type == observation.source_type,
        models.EnvironmentalObservation.source_name == observation.source_name,
        models.EnvironmentalObservation.sampling_location
        == observation.sampling_location,
        models.EnvironmentalObservation.measurement_method
        == observation.measurement_method,
    )
    if exclude_id is not None:
        query = query.filter(models.EnvironmentalObservation.id != exclude_id)
    return query


def _check_water_body(db, water_body_id):
    if db.get(models.WaterBody, water_body_id) is None:
        raise HTTPException(status_code=404, detail="Water body not found")


def _check_duplicate(db, water_body_id, observation, exclude_id=None):
    if _duplicate_query(
        db, water_body_id, observation, exclude_id
    ).first():
        raise HTTPException(
            status_code=409,
            detail="An observation with the same lake, parameter, date, "
            "source, location, and method already exists",
        )


@router.post(
    "/",
    response_model=schemas.EnvironmentalObservationResponse,
    status_code=201,
)
def create_observation(
    data: schemas.EnvironmentalObservationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "environmental_researcher")
    ),
):
    _check_water_body(db, data.water_body_id)
    _check_duplicate(db, data.water_body_id, data)
    observation = models.EnvironmentalObservation(
        **data.model_dump(),
        recorded_by=current_user.id,
    )
    db.add(observation)
    db.commit()
    db.refresh(observation)
    return observation


@router.post(
    "/upload-csv",
    response_model=schemas.EnvironmentalObservationCSVResponse,
    status_code=201,
)
async def upload_observations_csv(
    water_body_id: int = Form(gt=0),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "environmental_researcher")
    ),
):
    _check_water_body(db, water_body_id)
    if file.filename and not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Upload a .csv file")

    content = await file.read(MAX_CSV_BYTES + 1)
    if len(content) > MAX_CSV_BYTES:
        raise HTTPException(status_code=413, detail="CSV file exceeds 5 MB")
    try:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(StringIO(text))
        headers = {
            header.strip() for header in (reader.fieldnames or [])
            if header is not None
        }
        missing_headers = sorted(CSV_REQUIRED_COLUMNS - headers)
        if missing_headers:
            raise HTTPException(
                status_code=422,
                detail={"missing_columns": missing_headers},
            )

        observations = []
        seen_keys = set()
        row_errors = []
        for row_number, raw_row in enumerate(reader, start=2):
            if row_number > MAX_CSV_ROWS + 1:
                raise HTTPException(
                    status_code=413,
                    detail=f"CSV file exceeds {MAX_CSV_ROWS} data rows",
                )
            if None in raw_row:
                row_errors.append({
                    "row": row_number,
                    "error": "Row has more values than the header",
                })
                continue

            row = {
                key.strip(): value.strip() if value and value.strip() else None
                for key, value in raw_row.items()
                if key is not None
            }
            row["water_body_id"] = water_body_id
            try:
                parsed = schemas.EnvironmentalObservationCreate.model_validate(row)
                key = (
                    parsed.parameter,
                    parsed.observation_date,
                    parsed.source_type,
                    parsed.source_name,
                    parsed.sampling_location,
                    parsed.measurement_method,
                )
                if key in seen_keys:
                    row_errors.append({
                        "row": row_number,
                        "error": "Duplicate observation in uploaded file",
                    })
                    continue
                seen_keys.add(key)
                observations.append(parsed)
            except ValidationError as exc:
                row_errors.append({
                    "row": row_number,
                    "errors": [
                        {
                            "field": ".".join(
                                str(part) for part in error["loc"]
                            ),
                            "message": error["msg"],
                            "type": error["type"],
                        }
                        for error in exc.errors(include_input=False)
                    ],
                })
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=422,
            detail="CSV must be UTF-8 encoded",
        ) from exc
    except csv.Error as exc:
        raise HTTPException(
            status_code=422,
            detail="CSV could not be parsed",
        ) from exc

    if not observations and not row_errors:
        raise HTTPException(status_code=422, detail="CSV contains no data rows")
    if row_errors:
        raise HTTPException(status_code=422, detail={"rows": row_errors})

    for observation in observations:
        if _duplicate_query(db, water_body_id, observation).first():
            raise HTTPException(
                status_code=409,
                detail="CSV contains an observation already stored for this "
                "lake, parameter, date, source, location, and method",
            )

    records = [
        models.EnvironmentalObservation(
            **observation.model_dump(),
            recorded_by=current_user.id,
        )
        for observation in observations
    ]
    db.add_all(records)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="CSV import conflicts with existing observations",
        ) from exc

    return {
        "imported_count": len(records),
        "observation_ids": [record.id for record in records],
    }


@router.get(
    "/",
    response_model=list[schemas.EnvironmentalObservationResponse],
)
def list_observations(
    water_body_id: int | None = Query(default=None, gt=0),
    parameter: str | None = None,
    source_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    if start_date and end_date and end_date < start_date:
        raise HTTPException(
            status_code=422,
            detail="End date cannot be before start date",
        )
    query = db.query(models.EnvironmentalObservation)
    if water_body_id is not None:
        _check_water_body(db, water_body_id)
        query = query.filter(
            models.EnvironmentalObservation.water_body_id == water_body_id
        )
    if parameter is not None:
        try:
            normalized_parameter = normalize_parameter(parameter)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        query = query.filter(
            models.EnvironmentalObservation.parameter == normalized_parameter
        )
    if source_type is not None:
        if source_type not in (
            "laboratory",
            "field_measurement",
            "satellite_derived",
            "other",
        ):
            raise HTTPException(status_code=422, detail="Invalid source type")
        query = query.filter(
            models.EnvironmentalObservation.source_type == source_type
        )
    if start_date:
        query = query.filter(
            models.EnvironmentalObservation.observation_date >= start_date
        )
    if end_date:
        query = query.filter(
            models.EnvironmentalObservation.observation_date <= end_date
        )
    return query.order_by(
        models.EnvironmentalObservation.observation_date,
        models.EnvironmentalObservation.id,
    ).all()


@router.get(
    "/{observation_id}",
    response_model=schemas.EnvironmentalObservationResponse,
)
def get_observation(
    observation_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    observation = db.get(models.EnvironmentalObservation, observation_id)
    if observation is None:
        raise HTTPException(status_code=404, detail="Observation not found")
    return observation


@router.put(
    "/{observation_id}",
    response_model=schemas.EnvironmentalObservationResponse,
)
def update_observation(
    observation_id: int,
    data: schemas.EnvironmentalObservationUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "environmental_researcher")
    ),
):
    observation = db.get(models.EnvironmentalObservation, observation_id)
    if observation is None:
        raise HTTPException(status_code=404, detail="Observation not found")
    _check_duplicate(db, observation.water_body_id, data, observation_id)
    for key, value in data.model_dump().items():
        setattr(observation, key, value)
    db.commit()
    db.refresh(observation)
    return observation
