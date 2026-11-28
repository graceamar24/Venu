import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

/**
 * Account and profile privacy page. UI only: the toggles and preview are
 * interactive (local state) so the page feels real, but "Save changes" does
 * not persist anything, since there is no backend profile API yet.
 */
function ProfilePage({ username, onLogout }) {
  const [displayName, setDisplayName] = useState(username || 'graceyay')
  const [bio, setBio] = useState(
    "I'm always down to go into the city and see shows, even on school nights! Message me if ur taking the DC Metro :)",
  )
  const [genres, setGenres] = useState('Indie rock, R&B')
  const [homeCity] = useState('Fairfax, VA')
  const [showBio, setShowBio] = useState(true)
  const [showHomeCity, setShowHomeCity] = useState(true)
  const [showFollowed, setShowFollowed] = useState(false)
  const navigate = useNavigate()

  return (
    <div className="page">
      <NavBar username={username} onLogout={onLogout} />

      <main className="page-body">
        <h1 className="results-title">Your profile</h1>
        <p className="results-subtitle">Customize your account so people can connect with you</p>

        <div className="profile-grid">
          <div className="profile-main">
            {/* Public profile information */}
            <section className="detail-card">
              <h3>Public profile information</h3>

              <label className="field-label" htmlFor="profile-name">
                Display name
              </label>
              <input
                id="profile-name"
                className="field-input"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <p className="field-help">
                Required on community posts. Use a nickname, not your email or legal name.
              </p>

              <p className="field-label">Profile photo</p>
              <div className="photo-row">
                <span className="photo-circle" aria-hidden="true" />
                <div className="photo-actions">
                  {/* Placeholder buttons: uploads are not wired up. */}
                  <button type="button" className="btn-primary photo-btn">
                    Upload Photo
                  </button>
                  <button type="button" className="btn-primary photo-btn">
                    Remove Photo
                  </button>
                </div>
              </div>

              <label className="field-label" htmlFor="profile-bio">
                Bio <span className="field-optional">(optional)</span>
              </label>
              <textarea
                id="profile-bio"
                className="field-input profile-textarea"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
              />
              <p className="field-help">Keep personal contact details out of your bio.</p>

              <label className="field-label" htmlFor="profile-genres">
                Favorite genres <span className="field-optional">(optional)</span>
              </label>
              <input
                id="profile-genres"
                className="field-input"
                value={genres}
                onChange={(event) => setGenres(event.target.value)}
              />
              <p className="field-help">People with similar interests can connect with you.</p>
            </section>

            {/* Privacy toggles */}
            <section className="detail-card">
              <h3>What people can see</h3>
              <p className="field-help">
                Your display name appears on posts. Everything below is optional and controlled by you.
              </p>

              <Toggle
                label="Show my bio on my public profile"
                checked={showBio}
                onChange={setShowBio}
              />
              <Toggle
                label="Show my home city on my public profile"
                hint={showHomeCity ? 'On — anyone can see your home city' : 'Off — your home city stays private'}
                checked={showHomeCity}
                onChange={setShowHomeCity}
              />
              <Toggle
                label="Show the artists I follow"
                hint={showFollowed ? 'On — your followed artists are public' : 'Off — your followed artists are visible only to you.'}
                checked={showFollowed}
                onChange={setShowFollowed}
              />
            </section>

            {/* Private account info */}
            <section className="detail-card">
              <h3>Private account information</h3>
              <label className="field-label" htmlFor="profile-email">
                Account email · Only visible to you
              </label>
              <input
                id="profile-email"
                className="field-input"
                type="password"
                value="hidden@example.com"
                readOnly
              />
              <div className="photo-actions private-actions">
                {/* Placeholder buttons. */}
                <button type="button" className="btn-outline">
                  Change email
                </button>
                <button type="button" className="btn-outline">
                  Change password
                </button>
              </div>
            </section>

            <div className="profile-save-row">
              {/* Placeholder: saving is not wired up yet. */}
              <button type="button" className="btn-primary">
                Save changes
              </button>
              <button type="button" className="btn-outline" onClick={() => navigate('/concerts')}>
                Cancel
              </button>
            </div>
          </div>

          {/* Right column: live preview + community identity */}
          <aside className="profile-aside">
            <section className="preview-card">
              <h3>Public profile preview</h3>
              <p className="preview-sub">This is what other people can see with your current choices.</p>
              <hr className="preview-divider" />
              <div className="preview-identity">
                <span className="photo-circle preview-photo" aria-hidden="true" />
                <strong>{displayName}</strong>
              </div>
              {showBio && <p className="preview-bio">{bio}</p>}
              {showHomeCity && <p className="preview-bio">Home city: {homeCity}</p>}
              {showFollowed && <p className="preview-bio">Followed artists visible</p>}
            </section>

            <section className="detail-card">
              <h3>Community identity</h3>
              <p className="field-help">
                Your event comments use &quot;{displayName}.&quot; Don&apos;t include private details in posts;
                everyone visiting the event board can read them.
              </p>
              <span className="link-muted">Community guidelines</span>
            </section>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}

/** A small labeled on/off switch used in the privacy section. */
function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className="toggle-row">
      <button
        type="button"
        className={`toggle ${checked ? 'on' : ''}`}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      >
        <span className="toggle-knob" />
      </button>
      <div>
        <p className="toggle-label">{label}</p>
        {hint && <p className="field-help">{hint}</p>}
      </div>
    </div>
  )
}

export default ProfilePage
