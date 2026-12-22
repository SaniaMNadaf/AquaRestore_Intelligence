import { ArrowRight, MapPin, Droplets, Sprout, FlaskConical, History, Map, LockKeyhole } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { DALAVAI_BOUNDARY, DALAVAI_BOUNDARY_SOURCE } from '../data/dalavaiBoundary'

const north = Math.max(...DALAVAI_BOUNDARY.map(([lat]) => lat))
const west = Math.min(...DALAVAI_BOUNDARY.map(([, lon]) => lon))
const outline = DALAVAI_BOUNDARY.map(([lat, lon]) =>
  `${((lon - west) * 18000 * Math.cos(12.2539 * Math.PI / 180) + 48).toFixed(1)},${((north - lat) * 18000 + 25).toFixed(1)}`,
).join(' ')

const tools = [
  { icon: Droplets, title: 'Water quality', detail: 'View measured parameters, statistics and time series.', to: '/intelligence', label: 'View analysis' },
  { icon: Sprout, title: 'Restoration', detail: 'Track documented activities, dates and evidence.', to: '/restoration', label: 'View activities' },
  { icon: History, title: 'Historical comparison', detail: 'Compare compatible observations across two periods.', to: '/research?tab=comparison', label: 'Compare periods' },
  { icon: FlaskConical, title: 'Research workspace', detail: 'Browse observations and manage records with authorized access.', to: '/research', label: 'Open workspace' },
]

export default function LandingPage() {
  const { user, loading } = useAuth()
  return (
    <div className="field-home">
      <div className="field-heading">
        <div><p className="field-location"><MapPin size={16} aria-hidden="true" /> Mysuru · Karnataka, India</p><h1>Dalavai Lake</h1><p>Water quality, restoration and environmental research in one place.</p></div>
        <Link className="field-button secondary" to="/explore"><Map size={18} aria-hidden="true" /> Explore lake map</Link>
      </div>
      <section className="field-hero" aria-label="Lake overview">
        <div className="field-hero-copy">
          <p className="field-kicker">LAKE INTELLIGENCE</p>
          <h2>Understand the lake.<br />Track its recovery.</h2>
          <p>Investigate environmental observations, follow restoration work and compare changes using documented evidence.</p>
          <Link className="field-button" to="/intelligence">View water quality <ArrowRight size={19} aria-hidden="true" /></Link>
        </div>
        <div className="field-figure">
          <svg viewBox="0 0 235 270" role="img" aria-label="Dalavai Lake mapped shoreline shape, north up">
            <defs><pattern id="atlas-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M 24 0 L 0 0 0 24" fill="none" stroke="#a9d4cf" strokeOpacity=".17" strokeWidth=".7" /></pattern></defs>
            <rect width="235" height="270" fill="url(#atlas-grid)" />
            <polygon points={outline} fill="#65c4c5" fillOpacity=".72" stroke="#c0f1e9" strokeWidth="1.5" strokeLinejoin="round"/>
            <path d="M210 44V18M205 25L210 18L215 25" fill="none" stroke="#e2f4ef" strokeWidth="1.5" />
            <text x="210" y="12" fill="#e2f4ef" textAnchor="middle" fontSize="10">N</text>
          </svg>
          <div className="field-figure-caption"><strong>Dalavayi Kere</strong><span>12.2539° N · 76.6549° E</span><a href={DALAVAI_BOUNDARY_SOURCE.url} target="_blank" rel="noreferrer">Mapped outline · © OpenStreetMap contributors</a></div>
        </div>
      </section>
      <div className="field-content">
        <section className="field-tools"><h2>Explore the evidence</h2><div className="field-tool-grid">
          {tools.map(({ icon: Icon, title, detail, to, label }) => <Link key={title} to={to} className="field-tool"><span className="field-icon"><Icon size={22} aria-hidden="true" /></span><h3>{title}</h3><p>{detail}</p><span className="field-tool-link">{label}<ArrowRight size={16} aria-hidden="true" /></span></Link>)}
        </div></section>
        <aside className="field-evidence">
          <LockKeyhole size={23} aria-hidden="true" />
          <h2>{loading ? 'Checking access…' : user ? 'Your workspace' : 'Access lake records'}</h2>
          <p>{user ? `Signed in as ${user.name}. Your account permissions determine which records you can edit.` : 'Sign in to retrieve actual readings and restoration records. The public overview does not show measured conditions.'}</p>
          <Link className="field-button secondary" to={user ? '/research' : '/sign-in'}>{user ? 'Go to workspace' : 'Sign in'}<ArrowRight size={16} aria-hidden="true" /></Link>
          <div className="field-evidence-note"><strong>About the evidence</strong><p>Mapped outline is not a surveyed current shoreline. Lake health and restoration effects require verified measurements.</p></div>
        </aside>
      </div>
      <footer className="field-footer">AquaRestore Intelligence <span>Dalavai Lake pilot study</span></footer>
    </div>
  )
}
