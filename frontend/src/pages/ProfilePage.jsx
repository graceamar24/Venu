import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listFollows, listSubscriptions, updateProfile } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

const MAX_AVATAR_BYTES = 1_000_000 // ~1 MB raw image before base64

/**
 * Account / profile page. Editing a field and clicking "Save changes" writes
 * to the database via /api/users/<id>. An "Unsaved changes" note shows at the
 * top when the form differs from what was last saved. Subscribed events link
 * to their event pages.
 */
function ProfilePage({ user, onUserChange, onLogout }) {
  const [saved, setSaved] = useState({
    display_name: user?.display_name || '',
    bio: user?.bio || '',
    favorite_genres: user?.favorite_genres || '',
    home_city: user?.home_city || '',
    avatar: user?.avatar || '',
  })
  const [displayName, setDisplayName] = useState(saved.display_name)
  const [bio, setBio] = useState(saved.bio)
  const [genres, setGenres] = useState(saved.favorite_genres)
  const [homeCity, setHomeCity] = useState(saved.home_city)
  const [avatar, setAvatar] = useState(saved.avatar)
  const [saveStatus, setSaveStatus] = useState('idle') // idle | saving | saved | error
  const [saveError, setSaveError] = useState('')
  const [photoError, setPhotoError] = useState('')

  const [subscriptions, setSubscriptions] = useState([])
  const [follows, setFollows] = useState([])
  const fileInputRef = useRef(null)
  const navigate = useNavigate()

  const isDirty =
    displayName !== saved.display_name ||
    bio !== saved.bio ||
    genres !== saved.favorite_genres ||
    homeCity !== saved.home_city ||
    avatar !== saved.avatar

  useEffect(() => {
    if (!user?.id) return
    let active = true
    listSubscriptions(user.id)
      .then((data) => {
        if (active) setSubscriptions(data.events)
      })
      .catch(() => {})
    listFollows(user.id)
      .then((data) => {
        if (active) setFollows(data.artists)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user?.id])

  function openArtist(artist) {
    // Open the Artists page and auto-search this artist by name.
    navigate('/artists', { state: { artistName: artist.name } })
  }

  function handlePhotoPick(event) {
    setPhotoError('')
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file.')
      return
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setPhotoError('Image is too large. Please pick one under 1 MB.')
      return
    }
    // Read the file as a base64 data URL we can store and preview.
    const reader = new FileReader()
    reader.onload = () => setAvatar(reader.result)
    reader.readAsDataURL(file)
  }

  function handleRemovePhoto() {
    setAvatar('')
    setPhotoError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSave() {
    if (!user?.id) return
    setSaveStatus('saving')
    setSaveError('')
    try {
      const data = await updateProfile(user.id, {
        display_name: displayName,
        bio,
        favorite_genres: genres,
        home_city: homeCity,
        avatar,
      })
      const next = {
        display_name: data.user.display_name,
        bio: data.user.bio || '',
        favorite_genres: data.user.favorite_genres || '',
        home_city: data.user.home_city || '',
        avatar: data.user.avatar || '',
      }
      setSaved(next)
      setDisplayName(next.display_name)
      setBio(next.bio)
      setGenres(next.favorite_genres)
      setHomeCity(next.home_city)
      setAvatar(next.avatar)
      setSaveStatus('saved')
      if (onUserChange) onUserChange(data.user)
    } catch (err) {
      setSaveError(err.message)
      setSaveStatus('error')
    }
  }

  function handleCancel() {
    setDisplayName(saved.display_name)
    setBio(saved.bio)
    setGenres(saved.favorite_genres)
    setHomeCity(saved.home_city)
    setAvatar(saved.avatar)
    setPhotoError('')
    setSaveStatus('idle')
  }

  function openSubscribedEvent(event) {
    // Pass the cached fields so the event page can render immediately.
    navigate(`/event/${event.id}`, { state: { event } })
  }

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} />

      <main className="page-body">
        <h1 className="results-title">Your profile</h1>
        <p className="results-subtitle">Customize your account so people can connect with you</p>

        <div className="profile-grid">
          <div className="profile-main">
            <section className="detail-card">
              <div className="card-header-row">
                <h3>Public profile information</h3>
                {isDirty && saveStatus !== 'saving' && (
                  <span className="unsaved-badge">Unsaved changes</span>
                )}
                {saveStatus === 'saved' && !isDirty && (
                  <span className="saved-badge">All changes saved</span>
                )}
              </div>

              <label className="field-label" htmlFor="profile-name">
                Display name
              </label>
              <input
                id="profile-name"
                className="field-input"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your display name"
              />
              <p className="field-help">
                Required on community posts. Use a nickname, not your email or legal name.
              </p>

              <label className="field-label" htmlFor="profile-city">
                Home city <span className="field-optional">(optional)</span>
              </label>
              <input
                id="profile-city"
                className="field-input"
                value={homeCity}
                onChange={(event) => setHomeCity(event.target.value)}
                placeholder="e.g. Washington, D.C."
              />
              <p className="field-help">Used to find local shows.</p>

              <p className="field-label">Profile photo</p>
              <div className="photo-row">
                {avatar ? (
                  <img className="photo-circle avatar-img" src={avatar} alt="Your profile" />
                ) : (
                  <span className="photo-circle" aria-hidden="true" />
                )}
                <div className="photo-actions">
                  <input
                    ref={fileInputRef}
                    id="profile-photo-input"
                    type="file"
                    accept="image/*"
                    className="visually-hidden-input"
                    onChange={handlePhotoPick}
                  />
                  <button
                    type="button"
                    className="btn-primary photo-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    className="btn-primary photo-btn"
                    onClick={handleRemovePhoto}
                    disabled={!avatar}
                  >
                    Remove Photo
                  </button>
                </div>
              </div>
              {photoError && <p className="status error">{photoError}</p>}

              <label className="field-label" htmlFor="profile-bio">
                Bio <span className="field-optional">(optional)</span>
              </label>
              <textarea
                id="profile-bio"
                className="field-input profile-textarea"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Tell other fans a bit about the shows you like."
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
                placeholder="e.g. Indie rock, R&B"
              />
              <p className="field-help">People with similar interests can connect with you.</p>
            </section>

            {/* <section className="detail-card">
              <h3>Private account information</h3>
              <label className="field-label" htmlFor="profile-email">
                Account email · Only visible to you
              </label>
              <input id="profile-email" className="field-input" value={user?.email || ''} readOnly />
              <div className="photo-actions private-actions">
                <button type="button" className="btn-outline">
                  Change email
                </button>
                <button type="button" className="btn-outline">
                  Change password
                </button>
              </div>
            </section> */}

            <div className="profile-save-row">
              {saveStatus === 'error' && <span className="status error">{saveError}</span>}
              <button
                type="button"
                className="btn-primary"
                onClick={handleSave}
                disabled={!isDirty || saveStatus === 'saving'}
              >
                {saveStatus === 'saving' ? 'Saving...' : 'Save changes'}
              </button>
              <button type="button" className="btn-outline" onClick={handleCancel} disabled={!isDirty}>
                Cancel
              </button>
            </div>
          </div>

          <aside className="profile-aside">
            <section className="preview-card">
              <h3>Public profile preview</h3>
              <p className="preview-sub">This is what other people can see.</p>
              <hr className="preview-divider" />
              <div className="preview-identity">
                {avatar ? (
                  <img className="photo-circle preview-photo avatar-img" src={avatar} alt="" />
                ) : (
                  <span className="photo-circle preview-photo" aria-hidden="true" />
                )}
                <strong>{displayName || 'Your name'}</strong>
              </div>
              {bio && <p className="preview-bio">{bio}</p>}
              {homeCity && <p className="preview-bio">Home city: {homeCity}</p>}
              {genres && <p className="preview-bio">Genres: {genres}</p>}
            </section>

            <section className="detail-card">
              <h3>Subscribed events</h3>
              {subscriptions.length === 0 && (
                <p className="field-help">
                  You haven&apos;t subscribed to any event boards yet. Open an event and tap Subscribe.
                </p>
              )}
              {subscriptions.map((event) => (
                <button
                  key={event.id}
                  type="button"
                  className="sub-row sub-row-link"
                  onClick={() => openSubscribedEvent(event)}
                >
                  <span className="sub-row-name">{event.name}</span>
                  {event.date && <span className="sub-row-date">{event.date}</span>}
                </button>
              ))}
            </section>

            <section className="detail-card">
              <h3>Followed artists</h3>
              {follows.length === 0 && (
                <p className="field-help">
                  You aren&apos;t following any artists yet. Open an artist and tap Follow.
                </p>
              )}
              {follows.map((artist) => (
                <button
                  key={artist.id}
                  type="button"
                  className="sub-row sub-row-link followed-artist-row"
                  onClick={() => openArtist(artist)}
                >
                  {artist.image ? (
                    <img className="followed-artist-img" src={artist.image} alt="" />
                  ) : (
                    <span className="followed-artist-img placeholder" aria-hidden="true" />
                  )}
                  <span className="sub-row-name">{artist.name}</span>
                </button>
              ))}
            </section>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ProfilePage
