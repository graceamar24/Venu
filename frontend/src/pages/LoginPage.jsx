import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { login } from '../api'
import Footer from '../components/Footer'

/**
 * Login screen. Checks the entered email/password against the backend
 * (/api/login) and, on success, signs the user in and goes to /concerts.
 */
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const data = await login(email.trim(), password)
      onLogin(data.user.display_name)
      navigate('/concerts')
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1 className="login-title">Welcome back to Venu!</h1>

        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="login-email">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            className="field-input"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label className="field-label" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            className="field-input"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <div className="login-row">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={keepLoggedIn}
                onChange={(event) => setKeepLoggedIn(event.target.checked)}
              />
              Keep me logged in
            </label>
            {/* Placeholder link: no password reset flow yet. */}
            <span className="link-muted">Forgot password?</span>
          </div>

          {error && <p className="status error login-error">{error}</p>}

          <button type="submit" className="btn-primary login-submit" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <hr className="login-divider" />

        <div className="login-row">
          <span>New to Venu?</span>
          <Link to="/signup" className="link-muted">
            Create account
          </Link>
        </div>

      </div>

      <Footer />
    </div>
  )
}

export default LoginPage
