import { ArrowDown, ArrowLeft, ArrowRight, Compass, Droplets, History, Map, RotateCcw, Sprout, Waves } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LakeDiorama, { type DioramaTopic } from '../components/LakeDiorama'
import { DALAVAI_BOUNDARY_SOURCE } from '../data/dalavaiBoundary'
import { OSM_SURROUNDINGS } from '../data/dioramaGeography'

const stops = [
  { id: 'lake', label: 'The lake', icon: Waves, title: 'Follow the shoreline.', detail: 'Discover the mapped shape of Dalavai Lake in southern Mysuru. Rotate around the lake to see how the water sits within its surroundings.', link: '/map', action: 'View geographic map' },
  { id: 'surroundings', label: 'Surroundings', icon: Compass, title: 'Water meets the city.', detail: 'Explore mapped roads, waterways and land use. The surrounding geometry is based on available OpenStreetMap features; missing buildings are not reconstructed.', link: '/map', action: 'Explore mapped area' },
  { id: 'water', label: 'Water quality', icon: Droplets, title: 'Look beneath the surface.', detail: 'Water quality is understood through recorded observations, not the colour of this visualization. Explore measured parameters, dates and their sources.', link: '/intelligence', action: 'View water quality' },
  { id: 'restoration', label: 'Restoration', icon: Sprout, title: 'Track restoration work.', detail: 'Follow documented activities, their status and evidence. Compare observations around recorded activity dates without assuming causation.', link: '/restoration', action: 'View activities' },
  { id: 'history', label: 'Lake history', icon: History, title: 'Understand change over time.', detail: 'Compare compatible observations across recorded periods. Where data is missing, the workspace explains what cannot yet be concluded.', link: '/research', action: 'Compare records' },
] as const satisfies ReadonlyArray<{ id: DioramaTopic; label: string; icon: typeof Waves; title: string; detail: string; link: string; action: string }>

const osmExtractUrl = `${OSM_SURROUNDINGS.sourceUrl}?bbox=${OSM_SURROUNDINGS.bounds.west},${OSM_SURROUNDINGS.bounds.south},${OSM_SURROUNDINGS.bounds.east},${OSM_SURROUNDINGS.bounds.north}`

function LandingPage({ initialTopic = 'overview' }: { initialTopic?: DioramaTopic }) {
  const [topic, setTopic] = useState<DioramaTopic>(initialTopic)
  const [resetRevision, setResetRevision] = useState(0)
  const [freeView, setFreeView] = useState(false)
  const activeIndex = stops.findIndex((step) => step.id === topic)
  const step = stops[activeIndex]

  const selectTopic = (next: DioramaTopic) => {
    setFreeView(false)
    setTopic(next)
    setResetRevision((revision) => revision + 1)
  }

  return (
    <section className={`lake-journey ${freeView ? 'is-free-view' : ''}`} aria-label="Dalavai Lake virtual exploration">
      <div className="journey-stage">
        <LakeDiorama activeTopic={topic} onTopicChange={selectTopic} resetRevision={resetRevision} />
        <div className="journey-stage-label">
          <span className="journey-location"><Compass aria-hidden="true" /> Mysuru, Karnataka</span>
          <span>Illustrative 3D reconstruction</span>
        </div>
        <div className="journey-tools" role="group" aria-label="Scene controls">
          <span>Drag to orbit · Scroll or pinch to zoom</span>
          <button type="button" onClick={() => selectTopic(topic)} title="Reset camera" aria-label="Reset camera"><RotateCcw aria-hidden="true" /></button>
          <button type="button" onClick={() => setFreeView((value) => !value)} aria-pressed={freeView}>{freeView ? 'Show guide' : 'Free explore'}</button>
        </div>
      </div>

      {!freeView && (
        <div className="journey-story">
          <div className="journey-story-inner" key={topic}>
            <div className="journey-place"><span className="journey-place-dot" /> Dalavayi Kere · Karnataka</div>
            {step ? (
              <>
                <button className="journey-back" onClick={() => selectTopic('overview')} type="button"><ArrowLeft aria-hidden="true" /> Overview</button>
                <h1>{step.title}</h1>
                <p>{step.detail}</p>
                <Link className="journey-action" to={step.link}>{step.action}<ArrowRight aria-hidden="true" /></Link>
              </>
            ) : (
              <>
                <h1>Dalavai<br /><em>Lake.</em></h1>
                <p>Explore the landscape of a living lake and discover the evidence behind its environmental condition and restoration.</p>
                <button type="button" className="journey-action" onClick={() => selectTopic('lake')}>Begin exploration <ArrowRight aria-hidden="true" /></button>
                <Link className="journey-map-link" to="/map"><Map aria-hidden="true" /> Open geographic map</Link>
              </>
            )}
          </div>
          <div className="journey-guide">
            <span className="journey-guide-label">Choose a stop <ArrowDown aria-hidden="true" /></span>
            <p className="journey-guide-note">Follow the guided route or explore the scene freely.</p>
          </div>
        </div>
      )}

      {!freeView && (
        <nav className="journey-dock" aria-label="Lake exploration stops">
          <div className="journey-stops">
            {stops.map(({ id, label, icon: Icon }) => (
              <button type="button" key={id} aria-current={id === topic ? 'step' : undefined} onClick={() => selectTopic(id)} className={id === topic ? 'is-selected' : ''}>
                <Icon aria-hidden="true" /><span>{label}</span>
              </button>
            ))}
          </div>
          <div className="journey-arrows">
            <button type="button" title="Previous stop" aria-label="Previous stop" disabled={activeIndex < 0} onClick={() => selectTopic(activeIndex === 0 ? 'overview' : stops[activeIndex - 1].id)}><ArrowLeft aria-hidden="true" /></button>
            <button type="button" title="Next stop" aria-label="Next stop" disabled={activeIndex === stops.length - 1} onClick={() => selectTopic(stops[activeIndex + 1].id)}><ArrowRight aria-hidden="true" /></button>
          </div>
        </nav>
      )}

      <footer className="journey-attribution">
        <span>Mapped geometry, estimated terrain and materials. Not live imagery or measured conditions.</span>
        <span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a> · <a href={osmExtractUrl} target="_blank" rel="noreferrer">Data extract</a> · <a href={DALAVAI_BOUNDARY_SOURCE.url} target="_blank" rel="noreferrer">Lake outline</a></span>
      </footer>
    </section>
  )
}

export default LandingPage
