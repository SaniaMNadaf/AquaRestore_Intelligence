import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiErrorMessage } from '../api/client'
import { useAuth } from '../auth/useAuth'

function SignInPage() {
  const { user, loading, login, sessionError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate replace to="/research" />

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
    } catch (loginError) {
      setError(apiErrorMessage(loginError, 'Sign-in failed. Check your details.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section aria-label="Sign in" className="workspace-page">
      <div className="workspace-shell signin-shell">
        <p className="workspace-eyebrow">AQUARESTORE INTELLIGENCE</p>
        <h1>Sign in</h1>
        <p className="workspace-intro">
          Use your existing platform account to access authorized lake data.
          Credentials are sent only to the configured AquaRestore API.
        </p>
        {loading && <p role="status">Restoring session…</p>}
        {sessionError && (
          <p className="workspace-message is-error" role="alert">
            {sessionError}
          </p>
        )}
        <form className="workspace-form signin-form" onSubmit={submit}>
          <label>
            Email
            <input
              autoComplete="username"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error && (
            <p className="workspace-message is-error" role="alert">
              {error}
            </p>
          )}
          <button className="workspace-action" disabled={submitting} type="submit">
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <Link className="workspace-back-link" to="/">
          Return to Dalavai Lake
        </Link>
      </div>
    </section>
  )
}

export default SignInPage
