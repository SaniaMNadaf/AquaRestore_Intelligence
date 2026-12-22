
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .database import get_db
from . import models, schemas
from .auth import get_current_user, require_roles


router = APIRouter(
    prefix="/api/water-bodies",
    tags=["Water Body Management"]
)


# 1. REGISTER A WATER BODY
@router.post(
    "/",
    response_model=schemas.WaterBodyResponse,
    status_code=201
)
def create_water_body(
    data: schemas.WaterBodyCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "restoration_official")
    )
):
    water_body = models.WaterBody(
        **data.model_dump()
    )

    db.add(water_body)
    db.commit()
    db.refresh(water_body)

    return water_body


# 2. GET ALL WATER BODIES
@router.get(
    "/",
    response_model=list[schemas.WaterBodyResponse]
)
def get_water_bodies(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return db.query(models.WaterBody).order_by(
        models.WaterBody.id
    ).all()


# 3. GET A SPECIFIC WATER BODY
@router.get(
    "/{water_body_id}",
    response_model=schemas.WaterBodyResponse
)
def get_water_body(
    water_body_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    water_body = db.get(
        models.WaterBody,
        water_body_id
    )

    if not water_body:
        raise HTTPException(
            status_code=404,
            detail="Water body not found"
        )

    return water_body


# 4. UPDATE WATER BODY
@router.put(
    "/{water_body_id}",
    response_model=schemas.WaterBodyResponse
)
def update_water_body(
    water_body_id: int,
    data: schemas.WaterBodyUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(
        require_roles("admin", "restoration_official")
    )
):
    water_body = db.get(
        models.WaterBody,
        water_body_id
    )

    if not water_body:
        raise HTTPException(
            status_code=404,
            detail="Water body not found"
        )

    for key, value in data.model_dump().items():
        setattr(water_body, key, value)

    db.commit()
    db.refresh(water_body)

    return water_body
