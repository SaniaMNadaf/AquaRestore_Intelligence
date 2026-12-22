import { Crosshair, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import GeographicMap from '../components/GeographicMap'
import MapLayerControl from '../components/MapLayerControl'
import {
  DALAVAI_REFERENCE,
  PLACE_ANCHORS,
  type JourneyStop,
  type MapLayer,
} from '../data/geography'
import { DALAVAI_BOUNDARY_SOURCE } from '../data/dalavaiBoundary'
import { SATELLITE_AVAILABLE } from '../data/mapConfig'

type InformationPanel = 'lake' | 'observations' | 'restoration'

const CAMERA_STOPS: JourneyStop[] = [
  'india',
  'karnataka',
  'mysuru',
  'lake',
]

function LakeExplorerPage() {
  const [stage, setStage] = useState<JourneyStop>('lake')
  const [layer, setLayer] = useState<MapLayer>(
    SATELLITE_AVAILABLE ? 'satellite' : 'street',
  )
  const [boundaryVisible, setBoundaryVisible] = useState(true)
  const [activePanel, setActivePanel] = useState<InformationPanel>('lake')
  const [selectedLocation, setSelectedLocation] = useState<
    [number, number] | null
  >(null)

  const selectPanel = (panel: InformationPanel) => () => setActivePanel(panel)

  return (
    <section aria-label="Dalavai Lake geographic explorer" className="map-experience">
      <GeographicMap
        boundaryVisible={boundaryVisible}
        className="explorer-map"
        layer={layer}
        onLocationSelect={setSelectedLocation}
        selectedLocation={selectedLocation}
        stage={stage}
      />
      <div aria-hidden="true" className="map-edge-shade" />

      <div className="explorer-tools">
        <MapLayerControl layer={layer} onChange={setLayer} />
        <button
          aria-pressed={boundaryVisible}
          className="map-tool-button"
          onClick={() => setBoundaryVisible((visible) => !visible)}
          type="button"
        >
          <span className="boundary-swatch" aria-hidden="true" />
          <span>OSM lake outline</span>
        </button>
        <button
          className="map-tool-button"
          onClick={() => {
            setStage('lake')
            setSelectedLocation(null)
          }}
          type="button"
        >
          <RotateCcw aria-hidden="true" />
          <span>Reset camera</span>
        </button>
        <Link className="map-tool-button" to="/">
          <Crosshair aria-hidden="true" />
          <span>Geographic overview</span>
        </Link>
        <span className="map-provider-label" role="status">
          {layer === 'satellite' ? 'MapTiler satellite' : 'OSM street-map fallback'}
        </span>
      </div>

      <nav aria-label="Direct geographic navigation" className="camera-rail">
        {CAMERA_STOPS.map((stop, index) => (
          <button
            aria-current={stage === stop ? 'location' : undefined}
            className="camera-stop"
            key={stop}
            onClick={() => setStage(stop)}
            type="button"
          >
            <span className="camera-stop-number">0{index + 1}</span>
            <span>{PLACE_ANCHORS[stop].label}</span>
          </button>
        ))}
      </nav>

      <aside aria-label="Lake and data information" className="lake-panel">
        <div className="lake-panel-topline">
          <span className="lake-panel-index">DALAVAI / 01</span>
          <span className="lake-data-status">Records in workspace</span>
        </div>
        <nav aria-label="Lake information" className="lake-panel-tabs">
          <button
            aria-pressed={activePanel === 'lake'}
            onClick={selectPanel('lake')}
            type="button"
          >
            Lake
          </button>
          <button
            aria-pressed={activePanel === 'observations'}
            onClick={selectPanel('observations')}
            type="button"
          >
            Observations
          </button>
          <button
            aria-pressed={activePanel === 'restoration'}
            onClick={selectPanel('restoration')}
            type="button"
          >
            Restoration
          </button>
        </nav>

        {activePanel === 'lake' && (
          <div className="lake-panel-content">
            <h1>Dalavai Lake</h1>
            <p className="lake-panel-alias">Dalavayi Kere · Mysuru, Karnataka</p>
            <p className="lake-reference">
              Mapped reference point&nbsp; · &nbsp;12.2539° N, 76.6549° E
              <br />
              Not a monitoring station.
            </p>
            <div className="boundary-provenance">
              <span className="boundary-swatch" aria-hidden="true" />
              <p>
                OSM way {DALAVAI_REFERENCE.osmWayId}, © OpenStreetMap
                contributors under ODbL 1.0; last edited{' '}
                {DALAVAI_BOUNDARY_SOURCE.updatedAt}. This mapped outline is not
                a verified current shoreline.
              </p>
            </div>
            <p className="source-links">
              <a
                href={DALAVAI_REFERENCE.osmWayUrl}
                rel="noreferrer"
                target="_blank"
              >
                OpenStreetMap way
              </a>
              <a
                href={DALAVAI_REFERENCE.mapcartaUrl}
                rel="noreferrer"
                target="_blank"
              >
                Mapcarta reference
              </a>
            </p>
            <p className="data-unavailable">
              No environmental observations or restoration records are
              connected to this frontend.
            </p>
          </div>
        )}

        {activePanel === 'observations' && (
          <div className="lake-panel-content">
            <h2>Environmental observations</h2>
            <p className="data-unavailable">
              This map pane does not display observations. The authenticated
              research workspace reads actual records and their provenance.
            </p>
            <p className="source-links">
              <Link to="/research">Open research workspace</Link>
            </p>
          </div>
        )}

        {activePanel === 'restoration' && (
          <div className="lake-panel-content">
            <h2>Restoration activities</h2>
            <p className="data-unavailable">
              This map pane does not display activities or dates. The
              restoration register reads documented records from the backend.
            </p>
            <p className="source-links">
              <Link to="/restoration">Open restoration register</Link>
            </p>
          </div>
        )}

        {selectedLocation && (
          <p className="selection-status" role="status">
            Map point selected · {selectedLocation[0].toFixed(5)}° N,{' '}
            {selectedLocation[1].toFixed(5)}° E · not a sample
          </p>
        )}

        <p className="map-credit">
          {layer === 'satellite' ? (
            <>
              <a href="https://www.maptiler.com/copyright/" rel="noreferrer" target="_blank">
                Imagery © MapTiler
              </a>
              {' · '}
              <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
                © OpenStreetMap contributors
              </a>
            </>
          ) : (
            <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
              Street tiles © OpenStreetMap contributors
            </a>
          )}
          {' · '}
          <a href={DALAVAI_BOUNDARY_SOURCE.url} rel="noreferrer" target="_blank">
            Boundary source
          </a>
        </p>
      </aside>
    </section>
  )
}

export default LakeExplorerPage
