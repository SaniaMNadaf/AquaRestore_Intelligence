
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .database import get_db
from . import models, schemas
from .auth import get_current_user, require_roles


router = APIRouter(
    prefix="/api/restoration-activities",
    tags=["Restoration Activity Tracking"]
)


# 1. REGISTER RESTORATION ACTIVITY
@router.post(
    "/",
    response_model=schemas.RestorationActivityResponse,
    status_code=201
)
def create_restoration_activity(
    data: schemas.RestorationActivityCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "restoration_official")
    )
):
    water_body = db.get(
        models.WaterBody,
        data.water_body_id
    )

    if not water_body:
        raise HTTPException(
            status_code=404,
            detail="Water body not found"
        )

    activity = models.RestorationActivity(
        **data.model_dump(),
        reported_by=current_user.id
    )

    db.add(activity)
    db.commit()
    db.refresh(activity)

    return activity


# 2. GET ALL RESTORATION ACTIVITIES
@router.get(
    "/",
    response_model=list[schemas.RestorationActivityResponse]
)
def get_restoration_activities(
    water_body_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    query = db.query(models.RestorationActivity)

    if water_body_id is not None:
        water_body = db.get(
            models.WaterBody,
            water_body_id
        )

        if not water_body:
            raise HTTPException(
                status_code=404,
                detail="Water body not found"
            )

        query = query.filter(
            models.RestorationActivity.water_body_id
            == water_body_id
        )

    return query.order_by(
        models.RestorationActivity.start_date.desc(),
        models.RestorationActivity.id.desc()
    ).all()


# 3. GET INDIVIDUAL RESTORATION ACTIVITY
@router.get(
    "/{activity_id}",
    response_model=schemas.RestorationActivityResponse
)
def get_restoration_activity(
    activity_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    activity = db.get(
        models.RestorationActivity,
        activity_id
    )

    if not activity:
        raise HTTPException(
            status_code=404,
            detail="Restoration activity not found"
        )

    return activity


# 4. UPDATE RESTORATION ACTIVITY
@router.put(
    "/{activity_id}",
    response_model=schemas.RestorationActivityResponse
)
def update_restoration_activity(
    activity_id: int,
    data: schemas.RestorationActivityUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "restoration_official")
    )
):
    activity = db.get(
        models.RestorationActivity,
        activity_id
    )

    if not activity:
        raise HTTPException(
            status_code=404,
            detail="Restoration activity not found"
        )

    for key, value in data.model_dump().items():
        setattr(activity, key, value)

    db.commit()
    db.refresh(activity)

    return activity
