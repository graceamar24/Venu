import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'

// Demo-only credentials. There is no real backend auth yet, so this
// just gates the UI. Do not treat this as real security.
const DEMO_EMAIL = 'demo@venu.com'
const DEMO_PASSWORD = 'demo123'

/**
 * Login screen. Checks the entered email/password against the demo
 * credentials above and, on success, signs the user in and goes to /concerts.
 */
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (email.trim() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      setError('')
      // Use the part before @ as a friendly display name for the nav bar.
      onLogin(email.trim().split('@')[0])
      navigate('/concerts')
    } else {
      setError('Incorrect email or password. Try the demo account.')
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

          <button type="submit" className="btn-primary login-submit">
            Log in
          </button>
        </form>

        <hr className="login-divider" />

        <div className="login-row">
          <span>New to Venu?</span>
          {/* Placeholder link: no sign-up flow yet. */}
          <span className="link-muted">Create account</span>
        </div>

        {/* <p className="login-hint">
          Demo login — email <code>{DEMO_EMAIL}</code>, password{' '}
          <code>{DEMO_PASSWORD}</code>
        </p> */}
      </div>

      <Footer />
    </div>
  )
}

export default LoginPage
