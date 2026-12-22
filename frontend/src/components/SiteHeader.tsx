import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

function SiteHeader() {
  const { user, logout } = useAuth()

  return (
    <header className="floating-header">
      <NavLink aria-label="AquaRestore Intelligence overview" className="brand" to="/">
        <svg
          aria-hidden="true"
          className="brand-mark"
          fill="none"
          viewBox="0 0 32 32"
        >
          <path
            d="M4 11.5c4-5 8-5 12 0s8 5 12 0M4 17c4-5 8-5 12 0s8 5 12 0M4 22.5c4-5 8-5 12 0s8 5 12 0"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.7"
          />
        </svg>
        <span className="brand-name">AquaRestore</span>
      </NavLink>

      <nav aria-label="Primary navigation" className="floating-navigation">
        <NavLink className="floating-link" end to="/">
          Home
        </NavLink>
        <NavLink className="floating-link" to="/explore">
          Explore
        </NavLink>
        <NavLink className="floating-link" to="/intelligence">
          Intelligence
        </NavLink>
        <NavLink className="floating-link" to="/restoration">
          Restoration
        </NavLink>
        <NavLink className="floating-link" to="/research">
          Research
        </NavLink>
        {user ? (
          <button className="floating-link" onClick={logout} type="button">
            Sign out
          </button>
        ) : (
          <NavLink className="floating-link" to="/sign-in">
            Sign in
          </NavLink>
        )}
      </nav>
    </header>
  )
}

export default SiteHeader
