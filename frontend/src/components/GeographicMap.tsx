import { useEffect, useState } from 'react'
import {
  CircleMarker,
  MapContainer,
  Polygon,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import {
  DALAVAI_REFERENCE,
  PLACE_ANCHORS,
  type JourneyStop,
  type MapLayer,
} from '../data/geography'
import { DALAVAI_BOUNDARY } from '../data/dalavaiBoundary'
import { MAPTILER_KEY } from '../data/mapConfig'

type CameraControllerProps = {
  stage: JourneyStop
}

function CameraController({ stage }: CameraControllerProps) {
  const map = useMap()

  useEffect(() => {
    const { center, zoom } = PLACE_ANCHORS[stage]
    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (reduceMotion) {
      map.setView(center, zoom)
      return
    }

    map.flyTo(center, zoom, {
      animate: true,
      duration: 1.4,
      easeLinearity: 0.22,
    })
  }, [map, stage])

  return null
}

type LocationSelectorProps = {
  onSelect?: (location: [number, number]) => void
}

function LocationSelector({ onSelect }: LocationSelectorProps) {
  useMapEvents({
    click(event) {
      const target = event.originalEvent.target
      if (
        target instanceof Element &&
        target.closest(
          '.floating-header, .map-floating-tools, .explorer-tools, .lake-panel, .lake-dock, .camera-rail, .unavailable-content, .map-attribution, .map-zoom-control',
        )
      ) {
        return
      }

      onSelect?.([event.latlng.lat, event.latlng.lng])
    },
  })
  return null
}

function MapZoomControl() {
  const map = useMap()

  return (
    <div aria-label="Map zoom" className="map-zoom-control" role="group">
      <button
        aria-label="Zoom in"
        onClick={(event) => {
          event.stopPropagation()
          map.zoomIn()
        }}
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
        type="button"
      >
        +
      </button>
      <button
        aria-label="Zoom out"
        onClick={(event) => {
          event.stopPropagation()
          map.zoomOut()
        }}
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
        type="button"
      >
        −
      </button>
    </div>
  )
}

type MapTileLayerProps = {
  attribution: string
  url: string
}

function MapTileLayer({ attribution, url }: MapTileLayerProps) {
  const [tileFailed, setTileFailed] = useState(false)

  return (
    <>
      <TileLayer
        attribution={attribution}
        crossOrigin
        eventHandlers={{
          tileerror: () => setTileFailed(true),
        }}
        maxNativeZoom={19}
        maxZoom={20}
        tileSize={256}
        url={url}
      />
      {tileFailed && (
        <div className="map-source-message" role="status">
          <strong>Map tiles could not be loaded.</strong>
          <span>
            Check the imagery provider configuration or use the OSM fallback.
          </span>
        </div>
      )}
    </>
  )
}

type GeographicMapProps = {
  boundaryVisible?: boolean
  className?: string
  layer: MapLayer
  onLocationSelect?: (location: [number, number]) => void
  selectedLocation?: [number, number] | null
  stage: JourneyStop
}

function GeographicMap({
  boundaryVisible = true,
  className = '',
  layer,
  onLocationSelect,
  selectedLocation,
  stage,
}: GeographicMapProps) {
  const initial = PLACE_ANCHORS[stage]
  const tileUrl =
    layer === 'satellite' && MAPTILER_KEY
      ? `https://api.maptiler.com/maps/satellite-v2/256/{z}/{x}/{y}.jpg?key=${encodeURIComponent(MAPTILER_KEY)}`
      : layer === 'street'
        ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        : null
  const attribution =
    layer === 'satellite'
      ? '<a href="https://www.maptiler.com/copyright/" target="_blank" rel="noreferrer">© MapTiler</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>'
      : '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · OSM fallback</a>'

  return (
    <div
      aria-label={`Interactive ${layer} map centered on ${initial.label}. Click the map to select a coordinate; selections are not monitoring locations.`}
      className={`map-canvas ${className}`}
      role="region"
    >
      <MapContainer
        attributionControl={false}
        center={initial.center}
        className="leaflet-map"
        scrollWheelZoom
        zoom={initial.zoom}
        zoomControl={false}
      >
        {tileUrl && (
          <MapTileLayer
            key={layer}
            attribution={attribution}
            url={tileUrl}
          />
        )}
        <CameraController stage={stage} />
        <LocationSelector onSelect={onLocationSelect} />
        <MapZoomControl />
        {selectedLocation && (
          <CircleMarker
            center={selectedLocation}
            fillColor="#f2dfad"
            fillOpacity={1}
            radius={5}
            stroke
            weight={2}
            color="#183a31"
          >
            <Tooltip permanent direction="top">
              Selected map point · not a sample
            </Tooltip>
          </CircleMarker>
        )}
        {stage === 'lake' && (
          <>
            {boundaryVisible && (
              <Polygon
                pathOptions={{
                  color: '#e6e8c8',
                  fillColor: '#a8cbb7',
                  fillOpacity: 0.19,
                  weight: 2,
                }}
                positions={DALAVAI_BOUNDARY}
              />
            )}
            <CircleMarker
              center={DALAVAI_REFERENCE.center}
              fillColor="#d4b680"
              fillOpacity={1}
              radius={6}
              stroke
              weight={2}
              color="#183a31"
            >
              <Tooltip permanent direction="top" offset={[0, -7]}>
                Lake map reference
              </Tooltip>
            </CircleMarker>
          </>
        )}
      </MapContainer>
      <div className="map-attribution">
        {layer === 'satellite' ? (
          <>
            <a
              href="https://www.maptiler.com/copyright/"
              rel="noreferrer"
              target="_blank"
            >
              © MapTiler
            </a>
            {' · '}
            <a
              href="https://www.openstreetmap.org/copyright"
              rel="noreferrer"
              target="_blank"
            >
              © OpenStreetMap contributors
            </a>
          </>
        ) : (
          <a
            href="https://www.openstreetmap.org/copyright"
            rel="noreferrer"
            target="_blank"
          >
            © OpenStreetMap contributors · OSM street-map fallback
          </a>
        )}
        {stage === 'lake' && boundaryVisible && (
          <>
            {' · '}
            <a
              href={DALAVAI_REFERENCE.osmWayUrl}
              rel="noreferrer"
              target="_blank"
            >
              Lake outline: OSM way {DALAVAI_REFERENCE.osmWayId}
            </a>
          </>
        )}
      </div>
      {layer === 'satellite' && !MAPTILER_KEY && (
        <div className="map-source-message" role="status">
          <strong>Satellite imagery needs a MapTiler key.</strong>
          <span>Switch to the labeled OpenStreetMap fallback.</span>
        </div>
      )}
    </div>
  )
}

export default GeographicMap
