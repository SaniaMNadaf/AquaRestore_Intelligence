# AquaRestore Intelligence frontend

React, TypeScript, Vite and Leaflet frontend for the Dalavai Lake geographic
exploration prototype. The map is the primary interface; no backend data is
connected.

## Run locally

From this directory:

```powershell
npm run dev
npm run build
npm run lint
```

Vite prints the local URL when the development server starts.

## Satellite imagery

Satellite imagery is supplied by MapTiler's Satellite style and requires a
MapTiler API key. To configure it locally:

1. Create a key at [MapTiler Cloud](https://cloud.maptiler.com/account/keys/).
2. In `frontend`, copy the example file:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Set `VITE_MAPTILER_KEY` in `.env.local` to your key, then restart Vite.
4. In MapTiler, restrict the browser key to the required origins (for example,
   `http://localhost:5173`, `http://127.0.0.1:5173`, and your production
   website's exact origin). Use a separate restricted key for production.

Vite embeds `VITE_` variables in browser code, so this is a public client key,
not a server-side secret. Do not commit `.env.local`. Without the key, the
interface uses OpenStreetMap's clearly labeled street-map fallback and disables
the satellite option. MapTiler imagery is credited in the interface.

The fallback uses `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Follow the
[OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
before public deployment. Do not bulk-download, prefetch, or archive tiles.

## Geography and provenance

- The lake reference point is `12.2539, 76.6549`, from the supplied mapped
  reference. It is labeled as a geographic reference, not a monitoring station.
- The displayed outline is the closed geometry of
  [OpenStreetMap way 28207860](https://www.openstreetmap.org/way/28207860),
  named Dalavayi Kere. It is OpenStreetMap data under the
  [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) and is credited in
  the interface. It is a mapped outline, not a verified current shoreline.
- MapTiler and OpenStreetMap tiles are external services; availability and
  imagery coverage depend on their providers.

## Routes and data status

- `/` — full-screen geographic overview with a staged camera journey to the
  lake and a direct skip path.
- `/explore` — interactive map with satellite/street layer selection, outline
  toggle, camera reset, direct India/Karnataka/Mysuru/lake navigation, and map
  point selection. Selected points are explicitly not presented as samples.
- `/research` and `/sign-in` — honest unavailable states; neither backend
  integration nor authentication is simulated.

No environmental observations, monitoring locations, restoration records, or
causal claims are fabricated or displayed. Observations and restoration tabs
state that records are not connected.

## Architecture and limitations

The implementation reuses React, TypeScript, React Router, React-Leaflet,
Leaflet, Lucide, and the existing Vite setup. Leaflet provides a two-dimensional
map, not 3D terrain. Although Three.js packages exist in the project, no
georeferenced terrain or elevation source is configured; the interface does
not present a flat map as a 3D digital twin. A future terrain implementation
could evaluate MapLibre GL JS with a properly licensed DEM source; no mapping
dependency was added for this work.

The camera journey is a sequence of real geographic map anchors and supports
reduced-motion preferences and direct keyboard-operable navigation. OSM
geometries and imagery are not scientific validation of lake conditions.
