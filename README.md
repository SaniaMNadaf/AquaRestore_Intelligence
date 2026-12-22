# AquaRestore Intelligence

Lake restoration tracking and environmental intelligence platform.
Documentation updated: 22 December 2026.

## Purpose
Connect lake profiles, restoration activity records and dated environmental observations so that users can compare conditions over time and make transparent, evidence-based assessments. The proposed pilot is Dalavai Lake, Mysuru, Karnataka, India. The platform is not itself a physical restoration system, and does not establish restoration causality from a simple before/after comparison.

## Current status
Local development prototype in progress. FastAPI, React, SQLite and authentication are set up. Lake management and restoration activity routes are implemented. Environmental observation entry/import, parameter statistics and evidence-limited comparisons are implemented in the backend. A pytest/TestClient suite has been added; its execution is pending because the sandbox denied access to the Python interpreter referenced by the project virtual environment. No actual Dalavai Lake observations or restoration records were added.

## Technology
- Backend: Python, FastAPI, Uvicorn, SQLAlchemy, SQLite.
- Authentication: bcrypt, python-jose JWT, HTTP Bearer, database-backed user/role lookup.
- Analysis: NumPy (existing dependency); Pandas remains available for future data workflows.
- CSV upload: python-multipart (already used by the backend environment).
- Tests: pytest and httpx are required to run the TestClient suite.
- Frontend: React, TypeScript and Vite; full-screen map-led Dalavai Lake explorer, configured for MapTiler satellite imagery with an OpenStreetMap fallback.
- Planned: Axios, React Router, Recharts and Leaflet as needed; confirm installation before use.
- Future: immersive Indian landscape exploration and validated geospatial/satellite analysis. UI design is deferred until the functional MVP is complete.

## Project structure

    AquaRestore_Intelligence/
    ├── .venv/
    ├── backend/
    │   ├── app/
    │   │   ├── __init__.py
    │   │   ├── main.py
    │   │   ├── database.py
    │   │   ├── models.py
    │   │   ├── schemas.py
    │   │   ├── security.py
    │   │   ├── auth.py
    │   │   ├── restoration.py
    │   │   ├── observations.py
    │   │   ├── analysis.py
    │   │   └── parameters.py
    │   ├── aqurestore.db
    │   ├── create_admin.py
    │   └── tests/
    ├── frontend/
    ├── docs/
    │   ├── DEVELOPMENT_LOG.md
    │   └── DATA_SOURCES.md
    └── README.md

Tests use a separate temporary SQLite database and do not use the development database.

## Run the existing project (Windows PowerShell)

Backend — open a terminal:

    cd D:\AquaRestore_Intelligence\backend
    ..\.venv\Scripts\Activate.ps1
    $env:AQUARESTORE_SECRET_KEY = python -c "import secrets; print(secrets.token_urlsafe(32))"
    python -m uvicorn app.main:app --reload --port 8000

Open http://127.0.0.1:8000/docs for Swagger and http://127.0.0.1:8000/api/health for the health endpoint. Keep the terminal running. A newly generated secret invalidates previous tokens. Use the backend directory when launching because the current SQLite URL is relative to the working directory.

Frontend — open a separate terminal when ready:

    cd D:\AquaRestore_Intelligence\frontend
    npm run dev

Open http://localhost:5173/. If dependencies are missing, run npm install first. The frontend is not yet integrated with the API. Dalavai Lake's precise coordinate/boundary remains unverified, so the explorer stops at a sourced Mysuru place anchor and does not invent a lake marker. See frontend/README.md for map source and usage limits.

If the virtual environment needs to be recreated, use python -m venv .venv from the project root, then install the development dependencies in it:

    python -m pip install fastapi "uvicorn[standard]" sqlalchemy pandas numpy python-multipart bcrypt "python-jose[cryptography]" email-validator pytest httpx

These are unpinned development dependencies, not a reproducible lockfile.

## Working MVP scope
- Organization overview with separate profiles for multiple lakes; Dalavai Lake first.
- Four intended roles: administrator, restoration official, environmental researcher, reviewer.
- Lake registration and management, restoration evidence and timeline, dated observations and CSV import.
- Parameter validation, descriptive statistics, historical comparisons and recurrence signals with limitations.
- Assessments: improving, deteriorating, mixed, inconclusive or insufficient data; show evidence and limitations.
- Simple functional frontend and end-to-end tests; maps and export as time permits.
- Never fabricate readings, restoration dates or current conditions. Keep satellite observations separate from laboratory measurements.

## Backend endpoints

All paths are relative to `http://127.0.0.1:8000`. Authentication routes are listed in docs/DEVELOPMENT_LOG.md.

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/restoration-activities/` | admin, restoration_official | Create activity; reporter comes from the authenticated user |
| GET | `/api/restoration-activities/` | Authenticated | List activities, optionally filtered by `water_body_id` |
| GET | `/api/restoration-activities/{activity_id}` | Authenticated | Retrieve activity |
| PUT | `/api/restoration-activities/{activity_id}` | admin, restoration_official | Update activity details |
| POST | `/api/environmental-observations/` | admin, environmental_researcher | Enter a validated observation |
| POST | `/api/environmental-observations/upload-csv` | admin, environmental_researcher | Atomic UTF-8 CSV import (5 MB / 10,000-row limit) |
| GET | `/api/environmental-observations/` | Authenticated | List observations with lake, parameter, date and source filters |
| GET | `/api/environmental-observations/{observation_id}` | Authenticated | Retrieve an observation |
| PUT | `/api/environmental-observations/{observation_id}` | admin, environmental_researcher | Update an observation |
| GET | `/api/analysis/water-bodies/{water_body_id}/parameters/{parameter}` | Authenticated | Statistics, date-wise series, quality indicators and trend |
| POST | `/api/analysis/compare` | Authenticated | Compare two non-overlapping date ranges |
| POST | `/api/analysis/restoration-activities/{activity_id}/compare` | Authenticated | Compare caller-selected periods against recorded activity dates |

CSV headers: `parameter,value,unit,observation_date,source_type`; optional columns are `source_name,sampling_location,measurement_method,notes`. Supply `water_body_id` as a form field. Supported parameters are pH, DO, BOD, COD, temperature, turbidity, TDS and coliform. Source types are `laboratory`, `field_measurement`, `satellite_derived` and `other`.

Comparisons require matching source type, sampling location and method. Satellite-derived records are kept separate from lab and field records. Supported equivalent concentration and temperature units are converted only for comparisons; CFU and MPN coliform units are not considered interchangeable. pH interpretation is inconclusive unless an applicable range is supplied. Interpretations are descriptive, not regulatory findings or evidence of restoration causality.

Public registration still creates reviewer accounts, and a user/role administration endpoint is not implemented. Researcher-only observation writes require trusted provisioning of the `environmental_researcher` role.

## Test suite

From `D:\AquaRestore_Intelligence\backend` with the virtual environment active:

    python -m pip install pytest httpx
    python -m pytest -q tests

The test configuration generates a process-local signing key and sets an in-memory URL before importing the app. Each test uses its own SQLite database under pytest's `tmp_path`, not `backend\aqurestore.db`. Fixtures are synthetic. The suite was not executed for this update: the sandbox denied access to the Python interpreter path targeted by the virtual-environment launcher. No pass/fail result is claimed.

## SQLite compatibility

At startup, the app adds nullable `sampling_location` and `measurement_method` columns to an existing SQLite observations table when they are absent. This additive, non-destructive schema change retains existing rows, whose provenance fields remain null until updated. A general-purpose migration framework is not configured.

## Documentation and security
Read docs/DEVELOPMENT_LOG.md for implementation history, verified and pending tests. Read docs/DATA_SOURCES.md for the source register and verification status. Update the log at each module checkpoint and the source register when evidence is acquired or verified. Do not commit credentials, JWT secrets, development tokens, private database contents, .venv or node_modules. Current authentication is a local prototype, not a production security certification.
