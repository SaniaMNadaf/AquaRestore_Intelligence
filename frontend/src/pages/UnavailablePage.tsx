import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import GeographicMap from '../components/GeographicMap'
import { DALAVAI_REFERENCE } from '../data/geography'
import { SATELLITE_AVAILABLE } from '../data/mapConfig'
import type { JourneyStop, MapLayer } from '../data/geography'

type UnavailablePageProps = {
  eyebrow: string
  message: string
  title: string
}

function UnavailablePage({ eyebrow, message, title }: UnavailablePageProps) {
  const layer: MapLayer = SATELLITE_AVAILABLE ? 'satellite' : 'street'
  const stage: JourneyStop = 'lake'

  return (
    <section aria-label={`${eyebrow} unavailable`} className="unavailable-page">
      <GeographicMap
        className="unavailable-map"
        layer={layer}
        stage={stage}
      />
      <div aria-hidden="true" className="map-edge-shade" />
      <div className="unavailable-content">
        <span className="mono-label">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{message}</p>
        <Link to="/">
          <ArrowLeft aria-hidden="true" />
          Geographic overview
        </Link>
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
      </div>
    </section>
  )
}

export default UnavailablePage
