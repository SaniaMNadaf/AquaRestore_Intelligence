import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import SiteHeader from './components/SiteHeader'
import { AuthProvider } from './auth/AuthProvider'
import './App.css'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const LakeExplorerPage = lazy(() => import('./pages/LakeExplorerPage'))
const ResearchWorkspacePage = lazy(
  () => import('./pages/ResearchWorkspacePage'),
)
const RestorationPage = lazy(() => import('./pages/RestorationPage'))
const SignInPage = lazy(() => import('./pages/SignInPage'))

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="app-shell">
          <SiteHeader />
          <main id="main-content">
            <Suspense fallback={<div className="route-loading" role="status">Loading view…</div>}>
              <Routes>
                <Route path="/" element={<LandingPage key="home" />} />
                <Route path="/explore" element={<LandingPage key="explore" initialTopic="lake" />} />
                <Route path="/map" element={<LakeExplorerPage />} />
                <Route path="/intelligence" element={<ResearchWorkspacePage />} />
                <Route path="/research" element={<ResearchWorkspacePage />} />
                <Route path="/restoration" element={<RestorationPage />} />
                <Route path="/sign-in" element={<SignInPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
