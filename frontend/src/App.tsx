import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import SiteHeader from './components/SiteHeader'
import LandingPage from './pages/LandingPage'
import LakeExplorerPage from './pages/LakeExplorerPage'
import UnavailablePage from './pages/UnavailablePage'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <SiteHeader />
        <main id="main-content">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/explore" element={<LakeExplorerPage />} />
            <Route
              path="/research"
              element={
                <UnavailablePage
                  eyebrow="Research workspace"
                  message="The research workspace is not connected to backend data. No observations or restoration records are displayed."
                  title="No records connected"
                />
              }
            />
            <Route
              path="/sign-in"
              element={
                <UnavailablePage
                  eyebrow="Sign in"
                  message="Authentication is not connected. No credentials are requested or stored by this preview."
                  title="Sign-in unavailable"
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App
