import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getUser, listFollows, listSubscriptions } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

function dateChipParts(isoDate) {
  if (!isoDate) return { weekday: 'DATE', rest: 'TBA' }
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return { weekday: 'DATE', rest: 'TBA' }
  return {
    weekday: WEEKDAYS[date.getDay()],
    rest: `${MONTHS[date.getMonth()]} ${date.getDate()} ${date.getFullYear()}`,
  }
}

/**
 * Read-only view of another user's public profile, reached from Find Friends.
 * Shows the real public fields plus that user's subscribed events as a list.
 */
function UserProfilePage({ user, onLogout }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [status, setStatus] = useState('loading') // loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [subscriptions, setSubscriptions] = useState([])
  const [follows, setFollows] = useState([])

  useEffect(() => {
    let active = true
    setStatus('loading')
    getUser(id)
      .then((data) => {
        if (!active) return
        setProfile(data.user)
        setStatus('done')
      })
      .catch((error) => {
        if (!active) return
        setErrorMessage(error.message)
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [id])

  // Load the subscribed events and followed artists for this user.
  useEffect(() => {
    let active = true
    listSubscriptions(id)
      .then((data) => {
        if (active) setSubscriptions(data.events)
      })
      .catch(() => {})
    listFollows(id)
      .then((data) => {
        if (active) setFollows(data.artists)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [id])

  function openEvent(event) {
    navigate(`/event/${event.id}`, { state: { event } })
  }

  function openArtist(artist) {
    navigate('/artists', { state: { artistName: artist.name } })
  }

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} activeLink="friends" />

      <main className="page-body">
        <Link to="/friends" className="back-link">
          &larr; Back to search
        </Link>

        {status === 'loading' && <p>Loading profile...</p>}
        {status === 'error' && <p className="status error">{errorMessage}</p>}

        {status === 'done' && profile && (
          <>
            <div className="friend-head">
              {profile.avatar ? (
                <img className="photo-circle friend-photo avatar-img" src={profile.avatar} alt="" />
              ) : (
                <span className="photo-circle friend-photo" aria-hidden="true" />
              )}
              <div className="friend-identity">
                <p className="friend-meta">
                  {[profile.favorite_genres, profile.home_city].filter(Boolean).join(' · ') ||
                    'No details shared'}
                </p>
                <h1 className="friend-handle">@{profile.display_name}</h1>
              </div>
              {/* Placeholder: friend requests are not wired up yet. */}
              <button type="button" className="btn-primary friend-request-btn">
                Send friend request
              </button>
            </div>
            {profile.bio && <p className="friend-bio">{profile.bio}</p>}

            <h2 className="friends-section-title">Subscribed events</h2>
            {subscriptions.length === 0 ? (
              <p className="field-help">
                {profile.display_name} hasn&apos;t subscribed to any events yet.
              </p>
            ) : (
              <ul className="concert-list">
                {subscriptions.map((event) => {
                  const { weekday, rest } = dateChipParts(event.date)
                  return (
                    <li key={event.id} className="concert-card">
                      <div className="date-chip date-chip-yellow">
                        <span className="date-chip-weekday">{weekday}</span>
                        <span className="date-chip-rest">{rest}</span>
                      </div>
                      <div className="concert-info">
                        <h3>{event.name}</h3>
                      </div>
                      <button type="button" className="btn-outline" onClick={() => openEvent(event)}>
                        View event
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            <h2 className="friends-section-title">Followed artists</h2>
            {follows.length === 0 ? (
              <p className="field-help">
                {profile.display_name} isn&apos;t following any artists yet.
              </p>
            ) : (
              <ul className="concert-list">
                {follows.map((artist) => (
                  <li key={artist.id} className="concert-card user-result-card" onClick={() => openArtist(artist)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') openArtist(artist) }}>
                    {artist.image ? (
                      <img className="photo-circle friend-result-photo avatar-img" src={artist.image} alt="" />
                    ) : (
                      <span className="photo-circle friend-result-photo" aria-hidden="true" />
                    )}
                    <div className="concert-info">
                      <h3>{artist.name}</h3>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default UserProfilePage
