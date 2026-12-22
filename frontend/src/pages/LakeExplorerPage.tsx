import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCcw, MapPin, ArrowRight } from 'lucide-react'
import GeographicMap from '../components/GeographicMap'
import { DALAVAI_REFERENCE, PLACE_ANCHORS, type JourneyStop, type MapLayer } from '../data/geography'
import { DALAVAI_BOUNDARY_SOURCE } from '../data/dalavaiBoundary'
import { SATELLITE_AVAILABLE } from '../data/mapConfig'

export default function LakeExplorerPage() {
  const [stage, setStage] = useState<JourneyStop>('lake')
  const [layer, setLayer] = useState<MapLayer>(SATELLITE_AVAILABLE ? 'satellite' : 'street')
  const [boundaryVisible, setBoundaryVisible] = useState(true)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)
  const [revision, setRevision] = useState(0)
  return <div className="field-home field-map-page">
    <Link to="/" className="field-back"><ArrowLeft size={16} aria-hidden="true" /> Overview</Link>
    <div className="field-heading"><div><p className="field-location"><MapPin size={16} aria-hidden="true" /> Mysuru, Karnataka</p><h1>Lake map</h1><p>Locate Dalavai Lake and explore its mapped surroundings.</p></div></div>
    <div className="field-map-layout">
      <section className="field-map-card" aria-label="Geographic map">
        <div className="field-map-toolbar">
          <label>Location <select value={stage} onChange={e => { setStage(e.target.value as JourneyStop); setSelectedLocation(null) }}>{Object.entries(PLACE_ANCHORS).map(([key, anchor]) => <option value={key} key={key}>{anchor.label}</option>)}</select></label>
          <label>Map layer <select value={layer} onChange={e => setLayer(e.target.value as MapLayer)}><option value="street">Street map (OSM)</option><option value="satellite" disabled={!SATELLITE_AVAILABLE}>Satellite{!SATELLITE_AVAILABLE ? ' (key required)' : ''}</option></select></label>
          <label className="field-check"><input type="checkbox" checked={boundaryVisible} onChange={e => setBoundaryVisible(e.target.checked)} /> Lake outline</label>
          <button type="button" className="field-button secondary" onClick={() => { setStage('lake'); setSelectedLocation(null); setRevision(v => v + 1) }}><RotateCcw size={16} aria-hidden="true" /> Reset</button>
        </div>
        <div className="field-map-frame"><GeographicMap key={revision} boundaryVisible={boundaryVisible} layer={layer} stage={stage} selectedLocation={selectedLocation} onLocationSelect={setSelectedLocation}/></div>
      </section>
      <aside className="field-evidence field-map-info"><MapPin size={24} aria-hidden="true" /><h2>Dalavai Lake</h2><p>Dalavayi Kere · Mysuru</p><dl><dt>Mapped reference</dt><dd>12.2539° N, 76.6549° E</dd><dt>Boundary source</dt><dd><a href={DALAVAI_REFERENCE.osmWayUrl} target="_blank" rel="noreferrer">{DALAVAI_BOUNDARY_SOURCE.name}</a></dd><dt>Last mapped edit</dt><dd>{DALAVAI_BOUNDARY_SOURCE.updatedAt}</dd></dl><p>Outline is not a surveyed current shoreline. Map selection is not a monitoring station.</p>{selectedLocation && <p className="field-selection" role="status">Selected map point: {selectedLocation[0].toFixed(5)}°, {selectedLocation[1].toFixed(5)}°</p>}<Link className="field-button secondary" to="/intelligence">Water quality <ArrowRight size={16} aria-hidden="true" /></Link><Link className="field-button secondary" to="/restoration">Restoration <ArrowRight size={16} aria-hidden="true" /></Link></aside>
    </div>
  </div>
}
