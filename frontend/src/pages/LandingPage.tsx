import { ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import GeographicMap from '../components/GeographicMap'
import MapLayerControl from '../components/MapLayerControl'
import { DALAVAI_REFERENCE, PLACE_ANCHORS, type JourneyStop, type MapLayer } from '../data/geography'
import { SATELLITE_AVAILABLE } from '../data/mapConfig'

const CAMERA_JOURNEY: JourneyStop[] = [
  'india',
  'karnataka',
  'mysuru',
  'lake',
]

function LandingPage() {
  const navigate = useNavigate()
  const [stage, setStage] = useState<JourneyStop>('india')
  const [layer, setLayer] = useState<MapLayer>(
    SATELLITE_AVAILABLE ? 'satellite' : 'street',
  )
  const [journeyIndex, setJourneyIndex] = useState(0)
  const [journeying, setJourneying] = useState(false)

  useEffect(() => {
    if (!journeying) {
      return
    }

    if (journeyIndex === CAMERA_JOURNEY.length - 1) {
      const timer = window.setTimeout(() => {
        navigate('/explore', { state: { arrivedByJourney: true } })
      }, 1600)
      return () => window.clearTimeout(timer)
    }

    const timer = window.setTimeout(() => {
      const nextIndex = journeyIndex + 1
      setJourneyIndex(nextIndex)
      setStage(CAMERA_JOURNEY[nextIndex])
    }, 1600)

    return () => window.clearTimeout(timer)
  }, [journeyIndex, journeying, navigate])

  const exploreLake = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      navigate('/explore', { state: { arrivedByJourney: false } })
      return
    }

    setJourneyIndex(0)
    setJourneying(true)
  }

  return (
    <section aria-label="AquaRestore geographic overview" className="map-experience">
      <GeographicMap
        boundaryVisible={stage === 'lake'}
        layer={layer}
        stage={stage}
      />
      <div aria-hidden="true" className="map-edge-shade" />

      <div className="map-floating-tools map-floating-tools-top">
        <MapLayerControl layer={layer} onChange={setLayer} />
        <span className="map-provider-label" role="status">
          {layer === 'satellite' ? 'MapTiler satellite' : 'OSM street-map fallback'}
        </span>
      </div>

      <div className="map-floating-tools map-floating-tools-bottom-left">
        <p className="location-kicker" aria-live="polite">
          {journeying
            ? `Geographic journey · ${PLACE_ANCHORS[stage].label}`
            : 'Mysuru · Karnataka · India'}
        </p>
        <button
          className="explore-action"
          disabled={journeying}
          onClick={exploreLake}
          type="button"
        >
          {journeying ? (
            <>Journeying to Dalavai Lake…</>
          ) : (
            <>
              Explore Dalavai Lake <ArrowRight aria-hidden="true" />
            </>
          )}
        </button>
        <Link className="skip-journey" to="/explore">
          Skip introduction · open lake
        </Link>
      </div>

      <aside aria-label="Dalavai Lake information" className="lake-dock">
        <p className="lake-dock-name">Dalavai Lake</p>
        <p className="lake-dock-alias">Dalavayi Kere · Mysuru, Karnataka</p>
        <p className="lake-dock-coordinate">
          Mapped reference · 12.2539° N, 76.6549° E
        </p>
        <p className="lake-dock-status">
          Boundary: OpenStreetMap way {DALAVAI_REFERENCE.osmWayId}. No
          environmental records are connected.
        </p>
        <p className="map-credit">
          {layer === 'satellite' ? (
            <>
              <a href="https://www.maptiler.com/copyright/" rel="noreferrer" target="_blank">
                Imagery © MapTiler
              </a>
              {' · '}
            </>
          ) : null}
          <a href="https://www.openstreetmap.org/copyright" rel="noreferrer" target="_blank">
            © OpenStreetMap contributors
          </a>
          {' · '}
          <a href={DALAVAI_REFERENCE.osmWayUrl} rel="noreferrer" target="_blank">
            Boundary source
          </a>
        </p>
      </aside>
    </section>
  )
}

export default LandingPage
