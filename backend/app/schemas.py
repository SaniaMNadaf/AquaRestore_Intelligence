
from pydantic import BaseModel, EmailStr, Field


# User registration
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=12, max_length=72)


# User login
class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


# User information returned by API
class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    is_active: bool

    model_config = {"from_attributes": True}


# JWT response
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


# WATER BODY SCHEMAS

from datetime import datetime
from pydantic import ConfigDict


class WaterBodyCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=2, max_length=150)
    location: str = Field(min_length=2, max_length=250)
    state: str = Field(default="Karnataka", min_length=2, max_length=100)

    latitude: float | None = Field(
        default=None, ge=-90, le=90
    )

    longitude: float | None = Field(
        default=None, ge=-180, le=180
    )

    area_hectares: float | None = Field(
        default=None, gt=0, allow_inf_nan=False
    )

    description: str | None = None


class WaterBodyUpdate(WaterBodyCreate):
    pass


class WaterBodyResponse(WaterBodyCreate):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# RESTORATION ACTIVITY SCHEMAS

from datetime import date
from typing import Literal
from pydantic import model_validator
from .parameters import normalize_parameter, normalize_unit


class RestorationActivityBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    activity_type: str = Field(
        min_length=2,
        max_length=100
    )

    description: str = Field(min_length=5)

    start_date: date
    end_date: date | None = None

    status: Literal[
        "planned",
        "ongoing",
        "completed"
    ] = "planned"

    evidence_file: str | None = Field(
        default=None,
        max_length=500
    )

    @model_validator(mode="after")
    def validate_dates(self):
        if self.end_date is not None:
            if self.end_date < self.start_date:
                raise ValueError(
                    "End date cannot be before start date"
                )

        return self


class RestorationActivityCreate(RestorationActivityBase):
    water_body_id: int = Field(gt=0)


class RestorationActivityUpdate(RestorationActivityBase):
    pass


class RestorationActivityResponse(RestorationActivityBase):
    id: int
    water_body_id: int
    reported_by: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EnvironmentalObservationBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    parameter: str = Field(min_length=1, max_length=100)
    value: float = Field(allow_inf_nan=False)
    unit: str = Field(min_length=1, max_length=50)
    observation_date: date
    source_type: Literal[
        "laboratory",
        "field_measurement",
        "satellite_derived",
        "other",
    ]
    source_name: str | None = Field(default=None, max_length=250)
    sampling_location: str | None = Field(default=None, max_length=250)
    measurement_method: str | None = Field(default=None, max_length=250)
    notes: str | None = None

    @model_validator(mode="after")
    def validate_measurement(self):
        self.parameter = normalize_parameter(self.parameter)
        self.unit = normalize_unit(self.parameter, self.unit)

        if self.parameter == "pH" and not 0 <= self.value <= 14:
            raise ValueError("pH values must be between 0 and 14")

        if self.parameter not in ("pH", "temperature") and self.value < 0:
            raise ValueError(f"{self.parameter} values cannot be negative")

        return self


class EnvironmentalObservationCreate(EnvironmentalObservationBase):
    water_body_id: int = Field(gt=0)


class EnvironmentalObservationUpdate(EnvironmentalObservationBase):
    pass


class EnvironmentalObservationResponse(EnvironmentalObservationBase):
    id: int
    water_body_id: int
    recorded_by: int | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EnvironmentalObservationCSVResponse(BaseModel):
    imported_count: int
    observation_ids: list[int]


class AnalysisPeriod(BaseModel):
    start_date: date
    end_date: date

    @model_validator(mode="after")
    def validate_period(self):
        if self.end_date < self.start_date:
            raise ValueError("Period end date cannot be before its start date")
        return self


class HistoricalComparisonRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    water_body_id: int = Field(gt=0)
    parameter: str = Field(min_length=1, max_length=100)
    period_a: AnalysisPeriod
    period_b: AnalysisPeriod
    source_type: Literal[
        "laboratory",
        "field_measurement",
        "satellite_derived",
        "other",
    ]
    sampling_location: str = Field(min_length=1, max_length=250)
    measurement_method: str = Field(min_length=1, max_length=250)
    source_name: str | None = Field(default=None, max_length=250)
    ph_min: float | None = Field(default=None, ge=0, le=14, allow_inf_nan=False)
    ph_max: float | None = Field(default=None, ge=0, le=14, allow_inf_nan=False)

    @model_validator(mode="after")
    def validate_comparison(self):
        self.parameter = normalize_parameter(self.parameter)
        if self.period_b.start_date <= self.period_a.end_date:
            raise ValueError("Comparison periods must not overlap")
        if self.parameter == "pH":
            if (self.ph_min is None) != (self.ph_max is None):
                raise ValueError("Provide both pH range bounds or neither")
            if self.ph_min is not None and self.ph_max <= self.ph_min:
                raise ValueError("ph_max must be greater than ph_min")
        elif self.ph_min is not None or self.ph_max is not None:
            raise ValueError("pH range bounds are only valid for pH comparisons")
        return self


class RestorationComparisonRequest(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    parameter: str = Field(min_length=1, max_length=100)
    before: AnalysisPeriod
    after: AnalysisPeriod
    source_type: Literal[
        "laboratory",
        "field_measurement",
        "satellite_derived",
        "other",
    ]
    sampling_location: str = Field(min_length=1, max_length=250)
    measurement_method: str = Field(min_length=1, max_length=250)
    source_name: str | None = Field(default=None, max_length=250)
    ph_min: float | None = Field(default=None, ge=0, le=14, allow_inf_nan=False)
    ph_max: float | None = Field(default=None, ge=0, le=14, allow_inf_nan=False)

    @model_validator(mode="after")
    def validate_comparison(self):
        self.parameter = normalize_parameter(self.parameter)
        if self.after.start_date <= self.before.end_date:
            raise ValueError("Before and after periods must not overlap")
        if self.parameter == "pH":
            if (self.ph_min is None) != (self.ph_max is None):
                raise ValueError("Provide both pH range bounds or neither")
            if self.ph_min is not None and self.ph_max <= self.ph_min:
                raise ValueError("ph_max must be greater than ph_min")
        elif self.ph_min is not None or self.ph_max is not None:
            raise ValueError("pH range bounds are only valid for pH comparisons")
        return self

