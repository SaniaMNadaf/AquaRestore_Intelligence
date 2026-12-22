import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import LakeDiorama, { type DioramaTopic } from '../components/LakeDiorama'
import { DALAVAI_REFERENCE } from '../data/geography'
import { DALAVAI_BOUNDARY_SOURCE } from '../data/dalavaiBoundary'
import { OSM_SURROUNDINGS } from '../data/dioramaGeography'

const topics: Array<{ id: DioramaTopic; label: string }> = [
  { id: 'lake', label: 'Lake' },
  { id: 'surroundings', label: 'Geography' },
  { id: 'water', label: 'Water quality' },
  { id: 'restoration', label: 'Restoration' },
  { id: 'history', label: 'Historical analysis' },
]
const osmExtractUrl = `${OSM_SURROUNDINGS.sourceUrl}?bbox=${OSM_SURROUNDINGS.bounds.west},${OSM_SURROUNDINGS.bounds.south},${OSM_SURROUNDINGS.bounds.east},${OSM_SURROUNDINGS.bounds.north}`

const topicCopy: Record<DioramaTopic, { title: string; detail: string }> = {
  overview: {
    title: 'Dalavai Lake',
    detail:
      'A geographically grounded overview of Dalavai Lake and the mapped surroundings in Mysuru, Karnataka.',
  },
  lake: {
    title: 'Dalavai Lake',
    detail:
      'Dalavayi Kere · Mysuru, Karnataka. The mapped reference point is 12.2539° N, 76.6549° E; it is not a monitoring station.',
  },
  surroundings: {
    title: 'Mapped surroundings',
    detail:
      'Roads, land-use areas, buildings and waterways are drawn from the locally cached OpenStreetMap extract. Coverage is incomplete.',
  },
  water: {
    title: 'Water quality',
    detail:
      'This scene does not display readings. The mapped lake surface is a geographic visualization, not a water-quality measurement. Open the authenticated workspace to view recorded observations.',
  },
  restoration: {
    title: 'Restoration',
    detail:
      'This scene does not visualize restoration records or dates. Open the activity register to view records returned by the backend.',
  },
  history: {
    title: 'Historical analysis',
    detail:
      'Historical comparisons require dated, compatible observations. Open the research workspace to compare records; this scene presents no recovery conclusion.',
  },
}

function LandingPage() {
  const [activeTopic, setActiveTopic] = useState<DioramaTopic>('overview')
  const [panelOpen, setPanelOpen] = useState(false)
  const [resetRevision, setResetRevision] = useState(0)

  const selectTopic = (topic: DioramaTopic) => {
    setActiveTopic(topic)
    setPanelOpen(true)
  }

  return (
    <section
      aria-label="Dalavai Lake three-dimensional geographic exploration"
      className="diorama-experience"
    >
      <LakeDiorama
        activeTopic={activeTopic}
        onTopicChange={selectTopic}
        resetRevision={resetRevision}
      />
      <div aria-hidden="true" className="diorama-edge-shade" />

      <div className="diorama-controls" role="group" aria-label="Explore the diorama">
        <button
          className="diorama-primary-action"
          onClick={() => selectTopic('lake')}
          type="button"
        >
          Explore Dalavai Lake
        </button>
        <div className="diorama-topic-rail" aria-label="Exploration topics">
          {topics.map((topic) => (
            <button
              aria-pressed={activeTopic === topic.id}
              className="diorama-topic-button"
              key={topic.id}
              onClick={() => selectTopic(topic.id)}
              type="button"
            >
              {topic.label}
            </button>
          ))}
        </div>
      </div>

      <div className="diorama-camera-tools" role="group" aria-label="Camera controls">
        <span>Drag to orbit · Scroll to zoom</span>
        <button
          aria-label="Reset camera to Dalavai Lake"
          className="diorama-reset-button"
          onClick={() => {
            setActiveTopic('lake')
            setResetRevision((revision) => revision + 1)
          }}
          type="button"
        >
          <RotateCcw aria-hidden="true" />
          Reset view
        </button>
      </div>

      {panelOpen && (
        <aside
          aria-label={`${topicCopy[activeTopic].title} information`}
          className="diorama-info-panel"
        >
          <button
            aria-label="Close information panel"
            className="diorama-panel-close"
            onClick={() => setPanelOpen(false)}
            type="button"
          >
            ×
          </button>
          <p className="diorama-panel-kicker">
            {activeTopic === 'lake'
              ? 'MYSURU · KARNATAKA'
              : 'AQUARESTORE INTELLIGENCE'}
          </p>
          <h1>{topicCopy[activeTopic].title}</h1>
          <p className="diorama-panel-detail">{topicCopy[activeTopic].detail}</p>
          {activeTopic === 'lake' && (
            <p className="diorama-panel-coordinate">
              {DALAVAI_REFERENCE.center[0].toFixed(4)}° N ·{' '}
              {DALAVAI_REFERENCE.center[1].toFixed(4)}° E
            </p>
          )}
          {(activeTopic === 'water' || activeTopic === 'history') && (
            <Link className="diorama-panel-link" to="/research">
              Open research workspace
            </Link>
          )}
          {activeTopic === 'restoration' && (
            <Link className="diorama-panel-link" to="/restoration">
              View restoration records
            </Link>
          )}
        </aside>
      )}

      <div className="diorama-source-note">
        <span>
          Illustrative terrain · mapped OSM features · road widths and
          untagged building heights estimated
        </span>
        <span>
          <a
            href="https://www.openstreetmap.org/copyright"
            rel="noreferrer"
            target="_blank"
          >
            © OpenStreetMap contributors · ODbL 1.0
          </a>
          {' · '}
          <a href={osmExtractUrl} rel="noreferrer" target="_blank">
            Bounded map extract
          </a>
          {' · '}
          <a
            href={DALAVAI_BOUNDARY_SOURCE.url}
            rel="noreferrer"
            target="_blank"
          >
            Lake boundary
          </a>
        </span>
      </div>
    </section>
  )
}

export default LandingPage
