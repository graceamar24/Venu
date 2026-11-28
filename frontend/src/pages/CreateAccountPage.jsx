import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { signup } from '../api'
import Footer from '../components/Footer'

// UI-only cities for the dropdown. No backend account creation exists yet,
// so nothing here is saved to the database.
const CITIES = [
  'Washington, D.C.',
  'New York, NY',
  'Chicago, IL',
  'Los Angeles, CA',
  'Austin, TX',
  'Boston, MA',
]

/**
 * Sign-up screen ("Join Venu!"). UI only: on submit it signs the user into
 * the front-end gate and sends them to /concerts. Nothing is persisted.
 */
function CreateAccountPage({ onLogin }) {
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [homeCity, setHomeCity] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const canSubmit =
    Boolean(displayName.trim() && email.trim() && password && agreed) && !submitting

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!canSubmit) return
    setSubmitting(true)
    setError('')
    try {
      const data = await signup({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
        homeCity,
      })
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
        <h1 className="login-title">Join Venu!</h1>
        <p className="login-subtitle">
          Follow your artists, find shows near home and connect on event boards.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="field-label" htmlFor="signup-name">
            Display name
          </label>
          <input
            id="signup-name"
            className="field-input"
            placeholder="Choose a public display name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
          <p className="field-help">
            Shown on your profile and community posts. No real name needed.
          </p>

          <label className="field-label" htmlFor="signup-email">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            className="field-input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <p className="field-help">For login and account messages only. Never displayed publicly.</p>

          <label className="field-label" htmlFor="signup-password">
            Password
          </label>
          <input
            id="signup-password"
            type="password"
            className="field-input"
            placeholder="Create a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <p className="field-help">Use at least 12 characters.</p>

          <label className="field-label" htmlFor="signup-city">
            Home city <span className="field-optional">(optional)</span>
          </label>
          <select
            id="signup-city"
            className="field-input"
            value={homeCity}
            onChange={(event) => setHomeCity(event.target.value)}
          >
            <option value="">Select your city</option>
            {CITIES.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          <p className="field-help">
            Used to find local shows. Hidden from your public profile by default.
          </p>

          <label className="checkbox-label signup-terms">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            I agree to the Terms and Community Guidelines.
          </label>

          {error && <p className="status error login-error">{error}</p>}

          <button
            type="submit"
            className="btn-pink login-submit"
            disabled={!canSubmit}
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <hr className="login-divider" />

        <div className="login-row">
          <span>Already have an account?</span>
          <Link to="/login" className="link-muted">
            Log in
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  )
}

export default CreateAccountPage
