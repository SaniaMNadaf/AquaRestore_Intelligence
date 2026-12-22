# AquaRestore Intelligence

Lake restoration tracking and environmental intelligence platform.
Documentation updated: 22 December 2026.

## Purpose
Connect lake profiles, restoration activity records and dated environmental observations so that users can compare conditions over time and make transparent, evidence-based assessments. The proposed pilot is Dalavai Lake, Mysuru, Karnataka, India. The platform is not itself a physical restoration system, and does not establish restoration causality from a simple before/after comparison.

## Current status
Local development prototype in progress. FastAPI, React, SQLite and authentication are set up. Restoration, environmental observation, descriptive analysis and comparison APIs are available. The frontend now has a Three.js lake diorama, retains a Leaflet explorer, and connects authenticated research/restoration screens to those APIs. A pytest/TestClient suite has been added; its execution is pending because the sandbox denied access to the Python interpreter referenced by the project virtual environment. No actual Dalavai Lake observations or restoration records were added by this work.

## Technology
- Backend: Python, FastAPI, Uvicorn, SQLAlchemy, SQLite.
- Authentication: bcrypt, python-jose JWT, HTTP Bearer, database-backed user/role lookup.
- Analysis: NumPy (existing dependency); Pandas remains available for future data workflows.
- CSV upload: python-multipart (already used by the backend environment).
- Tests: pytest and httpx are required to run the TestClient suite.
- Frontend: React, TypeScript and Vite; Three.js, React Three Fiber and Drei for the OSM-grounded diorama; React-Leaflet as a secondary map; Axios for API requests; Recharts for descriptive time series.
- Existing project dependencies are reused; no frontend dependency was added for this implementation.
- Future: verified elevation, more complete geospatial coverage, and assessment engine. The current scene is illustrative and is not a terrain model or scientific digital twin.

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
    Copy-Item .env.example .env.local
    npm.cmd run dev

Open http://localhost:5173/. Set `VITE_API_BASE_URL` in `.env.local` if the API is not at `http://localhost:8000/api`. Start the backend with `http://localhost:5173` as the frontend origin because the current FastAPI CORS allowlist is origin-specific. The main view does not require a paid imagery key. MapTiler imagery is optional for the secondary Leaflet explorer; configure `VITE_MAPTILER_KEY` only if needed. See frontend/README.md for API, geographic source, attribution, and approximation details.

If the virtual environment needs to be recreated, use python -m venv .venv from the project root, then install the development dependencies in it:

    python -m pip install fastapi "uvicorn[standard]" sqlalchemy pandas numpy python-multipart bcrypt "python-jose[cryptography]" email-validator pytest httpx

These are unpinned development dependencies, not a reproducible lockfile.

## Working MVP scope
- Organization overview with separate profiles for multiple lakes; Dalavai Lake first.
- Four intended roles: administrator, restoration official, environmental researcher, reviewer.
- Lake registration and management, restoration evidence and timeline, dated observations and CSV import.
- Parameter validation, descriptive statistics, historical comparisons and recurrence signals with limitations.
- Assessments: improving, deteriorating, mixed, inconclusive or insufficient data; show evidence and limitations.
- Interactive geographic diorama, secondary map view, API-backed sign-in, observations, analysis, comparisons and restoration records.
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

The test configuration generates a process-local signing key and sets an in-memory URL before importing the app. Each test uses its own SQLite database under pytest's `tmp_path`, not `backend\aqurestore.db`. Fixtures are synthetic. The backend suite was not executed for this update: the sandbox denied access to the Python interpreter path targeted by the virtual-environment launcher. No backend pass/fail result is claimed. Frontend checks are `npm.cmd run build` and `npm.cmd run lint` from `frontend`; the latest run is recorded in `docs/DEVELOPMENT_LOG.md`.

## SQLite compatibility

At startup, the app adds nullable `sampling_location` and `measurement_method` columns to an existing SQLite observations table when they are absent. This additive, non-destructive schema change retains existing rows, whose provenance fields remain null until updated. A general-purpose migration framework is not configured.

## Documentation and security
Read docs/DEVELOPMENT_LOG.md for implementation history, verified and pending tests. Read docs/DATA_SOURCES.md for the source register and verification status. Update the log at each module checkpoint and the source register when evidence is acquired or verified. Do not commit credentials, JWT secrets, development tokens, private database contents, .venv or node_modules. Current authentication is a local prototype, not a production security certification.
