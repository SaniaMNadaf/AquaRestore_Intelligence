
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv(
    "AQUARESTORE_DATABASE_URL",
    "sqlite:///./aqurestore.db"
)

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
    if DATABASE_URL.startswith("sqlite")
    else {}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def add_observation_provenance_columns():
    if engine.dialect.name != "sqlite":
        return

    from sqlalchemy import inspect, text

    columns = {
        column["name"]
        for column in inspect(engine).get_columns("environmental_observations")
    }
    with engine.begin() as connection:
        if "sampling_location" not in columns:
            connection.execute(text(
                "ALTER TABLE environmental_observations "
                "ADD COLUMN sampling_location VARCHAR(250)"
            ))
        if "measurement_method" not in columns:
            connection.execute(text(
                "ALTER TABLE environmental_observations "
                "ADD COLUMN measurement_method VARCHAR(250)"
            ))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
