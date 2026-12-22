import os
import secrets

os.environ["AQUARESTORE_DATABASE_URL"] = "sqlite://"
os.environ["AQUARESTORE_SECRET_KEY"] = secrets.token_urlsafe(32)

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import models
from app.database import Base, get_db
from app.main import app
from app.security import create_access_token


@pytest.fixture
def test_database(tmp_path):
    engine = create_engine(
        f"sqlite:///{tmp_path / 'isolated-test.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(bind=engine)
    factory = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )
    try:
        yield factory
    finally:
        engine.dispose()


@pytest.fixture
def client(test_database):
    def override_get_db():
        db = test_database()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def actors(test_database):
    users = {}
    with test_database() as db:
        for user_id, role in enumerate(
            ("admin", "reviewer", "restoration_official",
             "environmental_researcher"),
            start=1,
        ):
            user = models.User(
                id=user_id,
                name=f"Synthetic {role}",
                email=f"{role}@example.com",
                password_hash="synthetic-test-hash",
                role=role,
                is_active=True,
            )
            db.add(user)
            users[role] = user_id
        db.commit()

    return {
        role: {
            "user_id": user_id,
            "headers": {
                "Authorization": (
                    f"Bearer {create_access_token({'sub': str(user_id)})}"
                )
            },
        }
        for role, user_id in users.items()
    }


@pytest.fixture
def lake_id(test_database):
    with test_database() as db:
        lake = models.WaterBody(
            name="Synthetic Test Lake",
            location="Synthetic location",
            state="Karnataka",
        )
        db.add(lake)
        db.commit()
        return lake.id


@pytest.fixture
def expired_headers():
    from datetime import datetime, timedelta, timezone
    from jose import jwt
    from app.security import ALGORITHM, SECRET_KEY

    expired = jwt.encode(
        {
            "sub": "1",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=1),
        },
        SECRET_KEY,
        algorithm=ALGORITHM,
    )
    return {"Authorization": f"Bearer {expired}"}
