# AquaRestore Intelligence frontend

React, TypeScript and Vite application for geographically grounded exploration
of Dalavai Lake, Mysuru. The landing page is a lightweight 2D overview with a mapped boundary graphic and direct access to evidence workflows. The Leaflet explorer is optional.

## Run and verify

From this directory in Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
npm.cmd run dev
npm.cmd run build
npm.cmd run lint
```

Vite prints the local URL when the development server starts. The default API
base is `http://localhost:8000/api`; override it with
`VITE_API_BASE_URL` in `.env.local`. The backend's current CORS allowlist
expects the frontend origin `http://localhost:5173`. The API must be running
for authenticated records to load. Network, authentication and API validation
errors are shown in the workspace rather than replaced with local data.

The overview does not need an imagery key. The `/explore` and `/map` Leaflet routes can
use MapTiler Satellite with an optional restricted browser key:

1. Create a key at [MapTiler Cloud](https://cloud.maptiler.com/account/keys/).
2. Put it in `.env.local` as `VITE_MAPTILER_KEY=...`, then restart Vite.
3. Restrict the key to the exact development and production origins.

Vite embeds `VITE_` values in browser code. A MapTiler key is a public,
origin-restricted client key, not a server secret. Without one, the secondary
map clearly uses its OpenStreetMap street-map fallback. Follow the
[OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
before public deployment; do not bulk-download, prefetch, or archive tiles.

## Routes and connected features

- `/` — 2D lake overview with a mapped outline and direct links to analysis, restoration, comparison and research.
- `/explore` and `/map` — optional Leaflet map with layer toggle, OSM outline, direct geographic navigation and point selection.
- `/sign-in` — FastAPI JWT sign-in; the token is kept in `sessionStorage` and
  removed on sign-out.
- `/intelligence` and `/research` — authenticated water-body selection,
  observation filtering/entry/editing, CSV import, descriptive statistics,
  time-series charting, two-period comparisons and restoration-linked
  comparisons.
- `/restoration` — authenticated activity listing; create/update controls are
  shown only for `admin` and `restoration_official`. The backend remains the
  authority for all permissions.

The UI resolves Dalavai Lake's database ID from the authenticated water-body
listing; it does not assume the ID. Research writes are shown only to `admin`
and `environmental_researcher`; reviewer accounts remain read-only. The API
also validates every write. Laboratory, field, satellite-derived and other
observation types remain distinct. Historical comparisons require user-entered
provenance and compatible dates/data; pH interpretation requires an
applicable range. No readings, restoration activities, station coordinates,
health scores, predictions or causal conclusions are supplied by the
frontend.

## Geographic source and limitations

The old 3D prototype remains in source history and unused components; it is no longer loaded by the active routes. The following cache and terrain notes describe that prototype.

- Mapped reference: `12.2539° N, 76.6549° E`; it is a lake reference point,
  not a monitoring station.
- Lake outline: OSM way
  [28207860](https://www.openstreetmap.org/way/28207860), also named Dalavayi
  Kere. It is a mapped outline, not a verified current shoreline.
- Local surrounding-features cache:
  [`src/data/dalavaiOsmFeatures.json`](./src/data/dalavaiOsmFeatures.json).
  It was retrieved from the bounded
  [OpenStreetMap API map extract](https://api.openstreetmap.org/api/0.6/map?bbox=76.647416,12.244383,76.662476,12.263381),
  after the public Overpass request could not be completed. The extract covers
  bounds approximately 400 m beyond the lake way's bounding box. It contains
  289 road ways, 2 building footprints, 9 waterways, 1 water feature and 3
  land-use/natural features.
- OSM data is © OpenStreetMap contributors under the
  [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/);
  attribution and source links appear in the interface. Map extract geometries
  that extend outside the bounds are clipped for rendering.
- Coordinates are projected locally with a consistent 180 m per scene unit.
  The cached extract has no building height/level tags. Building heights use
  tagged values if present; otherwise any height is illustrative. Road widths,
  building defaults, low-relief terrain and vegetation placement are
  illustrative, not surveyed.
- No elevation model or architectural data is available. Procedural terrain
  is not a DEM, and the scene is not a verified terrain reconstruction,
  satellite image or scientific digital twin. OSM coverage is incomplete.
- No real environmental observations or restoration records were added to the
  geographic cache. Source retrieval and provenance do not establish lake
  condition or restoration effectiveness.

The frontend request/response types were aligned with the existing FastAPI
route and Pydantic schema code. The live `/openapi.json` was not checked because
the backend was not running during implementation. See the root README and
`docs/DEVELOPMENT_LOG.md` for backend test status and remaining work.
