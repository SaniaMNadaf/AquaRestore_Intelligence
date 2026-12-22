
from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    Date,
    DateTime,
    ForeignKey,
    Boolean,
)
from sqlalchemy.orm import relationship
from datetime import datetime

from .database import Base


# 1. USERS
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="reviewer")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    restoration_activities = relationship(
        "RestorationActivity",
        back_populates="reporter"
    )

    observations = relationship(
        "EnvironmentalObservation",
        back_populates="recorder"
    )


# 2. WATER BODIES
class WaterBody(Base):
    __tablename__ = "water_bodies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    location = Column(String(250), nullable=False)
    state = Column(String(100), default="Karnataka")
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    area_hectares = Column(Float, nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    restoration_activities = relationship(
        "RestorationActivity",
        back_populates="water_body",
        cascade="all, delete-orphan"
    )

    observations = relationship(
        "EnvironmentalObservation",
        back_populates="water_body",
        cascade="all, delete-orphan"
    )

    assessments = relationship(
        "Assessment",
        back_populates="water_body",
        cascade="all, delete-orphan"
    )


# 3. RESTORATION ACTIVITIES
class RestorationActivity(Base):
    __tablename__ = "restoration_activities"

    id = Column(Integer, primary_key=True, index=True)
    water_body_id = Column(
        Integer,
        ForeignKey("water_bodies.id"),
        nullable=False
    )
    reported_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    activity_type = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=True)
    status = Column(String(50), default="completed")
    evidence_file = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    water_body = relationship(
        "WaterBody",
        back_populates="restoration_activities"
    )

    reporter = relationship(
        "User",
        back_populates="restoration_activities"
    )


# 4. ENVIRONMENTAL OBSERVATIONS
class EnvironmentalObservation(Base):
    __tablename__ = "environmental_observations"

    id = Column(Integer, primary_key=True, index=True)
    water_body_id = Column(
        Integer,
        ForeignKey("water_bodies.id"),
        nullable=False
    )
    recorded_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    parameter = Column(String(100), nullable=False)
    value = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    observation_date = Column(Date, nullable=False)

    source_type = Column(String(100), nullable=False)
    source_name = Column(String(250), nullable=True)
    sampling_location = Column(String(250), nullable=True)
    measurement_method = Column(String(250), nullable=True)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    water_body = relationship(
        "WaterBody",
        back_populates="observations"
    )

    recorder = relationship(
        "User",
        back_populates="observations"
    )


# 5. ASSESSMENTS
class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True, index=True)
    water_body_id = Column(
        Integer,
        ForeignKey("water_bodies.id"),
        nullable=False
    )
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    assessment_date = Column(Date, nullable=False)
    summary = Column(Text, nullable=False)
    status = Column(String(50), nullable=False)
    methodology = Column(Text, nullable=True)
    data_coverage = Column(Text, nullable=True)
    limitations = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)

    water_body = relationship(
        "WaterBody",
        back_populates="assessments"
    )
