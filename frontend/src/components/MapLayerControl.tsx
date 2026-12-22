import { Map as MapIcon, Satellite } from 'lucide-react'
import type { MapLayer } from '../data/geography'
import { SATELLITE_AVAILABLE } from '../data/mapConfig'

type MapLayerControlProps = {
  layer: MapLayer
  onChange: (layer: MapLayer) => void
}

function MapLayerControl({ layer, onChange }: MapLayerControlProps) {
  return (
    <>
      <div aria-label="Map imagery" className="map-layer-control" role="group">
        <button
          aria-pressed={layer === 'satellite'}
          className="map-layer-button"
          disabled={!SATELLITE_AVAILABLE}
          onClick={() => onChange('satellite')}
          title={
            SATELLITE_AVAILABLE
              ? 'Switch to MapTiler satellite imagery'
              : 'Configure VITE_MAPTILER_KEY to enable satellite imagery'
          }
          type="button"
        >
          <Satellite aria-hidden="true" />
          <span>Satellite</span>
        </button>
        <button
          aria-pressed={layer === 'street'}
          className="map-layer-button"
          onClick={() => onChange('street')}
          type="button"
        >
          <MapIcon aria-hidden="true" />
          <span>Street · OSM fallback</span>
        </button>
      </div>
      {!SATELLITE_AVAILABLE && (
        <span className="map-key-required">
          Satellite imagery needs a MapTiler API key.
        </span>
      )}
    </>
  )
}

export default MapLayerControl
