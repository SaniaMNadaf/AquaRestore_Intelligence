# AquaRestore Intelligence — Development Log

Baseline recorded: 21 December 2026 (India).
This is a living technical record reconstructed from the development conversation and current implementation. Dates for individual historical steps are not asserted where unavailable. "Verified" means a test result or screenshot was reported in the conversation, not an independent rerun on the developer's computer. "Implemented" means code was provided and saving was confirmed; it does not establish that all cases work.

## Project decisions
- Solo development; prioritize a working MVP over styling.
- First pilot: Dalavai Lake, Mysuru. Multi-lake organization overview selected.
- SQLite for local development; consider PostgreSQL/PostGIS for later expansion.
- Role permissions must be enforced on the backend. Public registration assigns reviewer.
- Use transparent rules and descriptive analysis first; do not claim trained AI or scientific validation that has not happened.
- Future design: immersive exploration of Indian forests, villages and water bodies, with 3D/cinematic navigation. Deferred until the core workflow works.

## Progress checklist
- [x] Project directory and Python environment verified.
- [x] FastAPI backend and root response verified.
- [x] React + TypeScript Vite starter page verified.
- [x] SQLite database and five tables verified.
- [x] Password hashing and JWT round-trip verified.
- [x] Authentication router connected.
- [x] Duplicate registration rejection verified (HTTP 400).
- [x] Reviewer login verified (HTTP 200).
- [x] Authenticated reviewer profile verified (HTTP 200).
- [x] Administrator creation reported successful by developer (not independently verified).
- [ ] Verify administrator login and current role via /api/auth/me.
- [x] Add tests for missing/expired tokens and reviewer write denial (execution pending).
- [ ] Test invalidly signed tokens and inactive-user behavior.
- [ ] Implement administrator user/role management.
- [x] Lake management APIs (previously reported); automated regression tests pending.
- [x] Restoration activity create/retrieve/update routes and access-control tests added; execution pending.
- [x] Observation entry, CSV import, units/dates/source validation; automated test execution pending.
- [x] Statistical analysis, historical comparison and recurrence indicators; automated test execution pending.
- [ ] Assessment calculation, evidence and limitations, persistence.
- [ ] Frontend authentication and API integration.
- [ ] Test full workflow with traceable pilot data and clearly marked synthetic fixtures if needed.
- [ ] Optional map and report export.
- [ ] Advanced design / immersive UI (future upgrade).

## Module 01 — Project setup
**Status:** Verified.

Project root: D:\AquaRestore_Intelligence.
Environment: VS Code on Windows; Python virtual environment .venv.
- The py launcher was not recognized: used python instead.
- CMD and PowerShell activation commands differ. In PowerShell from backend, use ..\.venv\Scripts\Activate.ps1; in CMD from project root, use .venv\Scripts\activate.bat.
- Confirmed interpreter: D:\AquaRestore_Intelligence\.venv\Scripts\python.exe.
- Backend libraries installed and imports confirmed: fastapi, sqlalchemy, pandas, numpy. Uvicorn and python-multipart installed per development steps.
- React + TypeScript starter created with Vite. Default page opened at localhost:5173.
- Additional frontend packages were proposed; installation of every optional package is not verified.
- Backend server at 127.0.0.1:8000; root returned welcome message.

## Module 02 — Database foundation
**Status:** Five tables verified.

Files: backend/app/database.py, models.py, main.py.

database.py configures SQLAlchemy, SessionLocal, Base and get_db; SQLite URL is sqlite:///./aqurestore.db with check_same_thread=False. main.py imports models and invokes Base.metadata.create_all(bind=engine). This creates missing tables, not schema migrations.

| Table | Current schema (summary) |
|---|---|
| users | id, name, unique email, password_hash, role, is_active, created_at |
| water_bodies | id, name, location, state, latitude, longitude, area_hectares, description, created_at |
| restoration_activities | id, water_body_id, reported_by, activity_type, description, start_date, end_date, status, evidence_file, created_at |
| environmental_observations | id, water_body_id, recorded_by, parameter, value, unit, observation_date, source_type, source_name, notes, created_at |
| assessments | id, water_body_id, created_by, assessment_date, summary, status, methodology, data_coverage, limitations, created_at |

Water bodies relate to restoration activities, observations and assessments; the supplied ORM relationships use delete-orphan cascading. Users relate to records through reporter/recorder references. Foreign-key enforcement, deletion behavior, and migration strategy need validation before adding destructive operations.

Verification command (from backend, activated environment):

    python -c "from app.database import engine; from sqlalchemy import inspect; print(inspect(engine).get_table_names())"

Observed table names: assessments, environmental_observations, restoration_activities, users, water_bodies.

## Module 03 — Authentication and security
**Status:** Basic reviewer authentication verified; RBAC not fully tested.

Files: backend/app/security.py, schemas.py, auth.py, main.py, backend/create_admin.py.
- bcrypt hashes and verifies passwords. Direct bcrypt usage selected instead of the Passlib wrapper.
- JWT HS256 signing uses AQUARESTORE_SECRET_KEY from the environment and a 60-minute expiration.
- Login issues an access token with user ID as subject; get_current_user decodes the token and queries the user from SQLite.
- User registration creates reviewer accounts only; password hashes excluded from response schemas.
- require_roles(*allowed_roles) dependency is used by lake/restoration/observation write endpoints. Administrator and reviewer API tests are added; execution is pending.
- Administrator is created through a local script, not public registration.

### Existing API inventory
| Method | Path | Auth requirement | Purpose |
|---|---|---|---|
| GET | / | None | API welcome |
| GET | /api/health | None | Application health message (not a full DB probe) |
| POST | /api/auth/register | None | Validate name/email/password, create reviewer |
| POST | /api/auth/login | None | Validate credentials, issue JWT |
| GET | /api/auth/me | Bearer JWT | Return active user's ID, name, email, role and active status |

### Observed tests
| Test | Result |
|---|---|
| bcrypt hash and correct-password verification | True |
| JWT generation and decode round-trip | True |
| Authentication routes visible in Swagger | Passed |
| Registration of an existing email | HTTP 400, Email already registered |
| Reviewer login | HTTP 200, bearer token returned |
| Protected reviewer profile | HTTP 200, reviewer details returned |
| Administrator creation | Developer reported done; verify login next |
| First-time registration HTTP 201 | Not separately documented in the available conversation |
| Admin login, role denial, token expiry, inactive accounts | Pending |

### Issues and fixes
- Router registration was initially placed inside FastAPI(...); main.py corrected to call app.include_router(auth_router) after app initialization.
- JWT secret must be set in the server's own PowerShell environment. Restarting VS Code requires starting the server again; generating a new secret invalidates old tokens without deleting accounts.
- Swagger's Authorize field takes the raw token without quotation marks or the Bearer prefix. Swagger sample responses are not actual execution results.
- A token appeared in a previous development screenshot; subsequent backend restart generated a new signing key. Never copy tokens into documentation.
- getpass() caused difficulty in the VS Code terminal during administrator creation. The script was changed temporarily to input(), making entry visible. Passwords still use bcrypt before storage, but restore hidden input or use a dedicated secure terminal before sharing/deploying the script.
- Pydantic character-length validation is not equivalent to bcrypt's 72-byte maximum. Validate byte length and handle malformed hashes before wider deployment. Consider login throttling, controlled registration, persistent secret management and automated security tests.

### Intended role matrix (not yet verified)
| Role | Planned permissions |
|---|---|
| admin | User/role management and all lake records |
| Restoration official | Manage lakes and restoration records; view analysis |
| Environmental researcher | Manage observations and analysis; view restoration history |
| reviewer | Read-only access to records and reports |

Only admin and reviewer role codes are established by the current code. Agree exact stored role strings for officials and researchers before implementation.

## Next checkpoint — Lake management
1. Verify administrator login in Swagger and confirm role admin via /api/auth/me.
2. Define lake request/response schemas with latitude/longitude and area validation.
3. Implement create/list/get/update routes; determine safe deletion policy for linked records.
4. Require appropriate roles for writes; all allowed roles can read.
5. Test persistence and authorization with both reviewer and admin accounts.

## Append this template after each completed module

### Module NN — [Name] | [Date]
**Status:** [Implemented / Verified / User-reported / Pending]
**Goal:** ...
**Files added/changed:** ...
**Decisions and implementation:** ...
**Commands/dependencies:** ...
**Tests:** [Actual command or endpoint, expected result, actual result, pass/fail]
**Errors and fixes:** ...
**Known limitations:** ...
**Next tasks:** ...

Update the checklist above after the module passes its intended tests; do not mark a feature verified merely because code was written.


## Module 04 — Lake Management
Completion date: 22 December 2026

Status: Core MVP tests passed.

### Files created or modified
- backend/app/schemas.py
- backend/app/water_bodies.py
- backend/app/main.py

### Implementation
- Water body registration.
- Individual and list-based retrieval.
- Lake profile updates.
- Coordinate and area validation.
- Backend role-based access restrictions.
- SQLite persistence.

### API endpoints
- POST /api/water-bodies/
- GET /api/water-bodies/
- GET /api/water-bodies/{water_body_id}
- PUT /api/water-bodies/{water_body_id}

### Test results
- Administrator authentication: HTTP 200.
- Lake registration and retrieval: Passed.
- Lake profile update: HTTP 200.
- Historical record persistence: Passed.
- Invalid latitude (100 degrees): HTTP 422.
- Unauthenticated request: HTTP 401.
- Invalid or expired token: HTTP 401.
- Reviewer write restriction: Passed.
- Reviewer read access: User-reported passed.

### Pilot water body
- ID: 1
- Name: Dalavai Lake
- Location: Mysuru, Karnataka
- Coordinates and area: Pending source verification.

### Issues resolved
- Swagger authorization was cleared or expired.
- Fresh login tokens restored authenticated access.
- Registration and login endpoints were distinguished.

### Limitations
- Lake deletion is intentionally deferred.
- Restoration official permissions are implemented
  but not yet independently tested.
- Geographic metadata requires verified sources.

## Module 05 — Restoration, Observation and Environmental Analysis
Completion date: 22 December 2026

Status: Implemented; automated suite added but not executed in this sandbox.

### Plan and implementation
- Reused the existing restoration routes and request/response schemas. Added API coverage for water-body existence, date ordering, enum status, authenticated reporter attribution, update/retrieval and reviewer write denial.
- Added validated manual observations and atomic CSV import. Numeric values must be finite; non-temperature parameters other than pH cannot be negative; pH is limited to 0-14. Units are checked against parameter-specific aliases. Duplicate identity is lake + parameter + date + source type/name + sampling location + method.
- Kept lab, field, satellite-derived and other source types distinct. Existing observation data remains intact; app startup adds nullable sampling-location and measurement-method columns to existing SQLite databases when absent.
- Added per-lake/parameter statistics, date-wise means, descriptive trends and calendar-gap/provenance indicators. Analysis groups by provenance and unit rather than pooling them.
- Added two-period and activity-linked before/after comparisons. Comparisons require matching source type, location and method; require at least three observations over at least two dates in each range; and report insufficient data otherwise. Restoration comparison requires a recorded activity end date and windows strictly outside recorded activity dates.
- Directional interpretations are cautious: higher DO and lower BOD/COD/turbidity/coliform are potential directions only. TDS and temperature are context-dependent; pH requires a caller-supplied applicable range. No regulatory threshold or causal claim is produced.

### Files created or modified
- Modified: `backend/app/database.py`, `backend/app/main.py`, `backend/app/models.py`, `backend/app/schemas.py`, `backend/app/restoration.py`.
- Created: `backend/app/parameters.py`, `backend/app/observations.py`, `backend/app/analysis.py`.
- Created: `backend/tests/conftest.py`, `backend/tests/test_restoration.py`, `backend/tests/test_observations.py`, `backend/tests/test_analysis.py`, `backend/tests/test_existing_routes.py`.
- Updated: `README.md`, `docs/DEVELOPMENT_LOG.md`, `docs/DATA_SOURCES.md`.

### API endpoints
- `POST`, `GET` collection, `GET` by ID and `PUT` `/api/restoration-activities/` (with `/{activity_id}` for item routes).
- `POST`, `GET` collection, `GET` by ID and `PUT` `/api/environmental-observations/` (with `/{observation_id}` for item routes).
- `POST /api/environmental-observations/upload-csv`.
- `GET /api/analysis/water-bodies/{water_body_id}/parameters/{parameter}`.
- `POST /api/analysis/compare`.
- `POST /api/analysis/restoration-activities/{activity_id}/compare`.

### Dependencies and commands
- Runtime dependencies reused: FastAPI, SQLAlchemy, NumPy and python-multipart; no runtime package was added.
- Test command: `python -m pytest -q tests` from `backend`. Test-only packages: pytest and httpx.
- No general migration framework was added. SQLite changes are additive nullable columns only.

### Tests and validation
- Twelve pytest cases were added using FastAPI TestClient and per-test `tmp_path` SQLite databases. Fixtures are synthetic; the existing development database is not configured or opened by the test suite.
- Test configuration generates a process-local signing key, uses an in-memory default URL and gives each test a separate pytest temporary SQLite file.
- Execution result: blocked before pytest could start. The virtual-environment launcher reported `Access is denied` for `C:\Users\Ahmed\AppData\Local\Python\pythoncore-3.14-64\python.exe`. No tests are reported as passed or failed; code behavior remains unverified until rerun in an environment permitted to execute that interpreter.

### Limitations and remaining work
- No real Dalavai readings or documented restoration records were imported. Existing rows may lack provenance fields and therefore cannot participate in strict comparisons until their source/location/method are verified and filled in.
- Environmental-researcher authorization is implemented, but public registration still creates reviewers only and no user/role administration endpoint exists. An administrator or trusted provisioning process must assign that role before researcher-only write operations can be used.
- Statistical trends, calendar gaps and recurring-direction flags are descriptive only and depend on actual sampling cadence and comparable measurements.
- pH reference ranges, regulatory criteria, source verification, and scientific validation remain out of scope.
- Assessment persistence/engine, frontend API integration, actual-source import and full regression execution remain pending.

### Next module
Module 06 — Recovery assessment and frontend integration.
