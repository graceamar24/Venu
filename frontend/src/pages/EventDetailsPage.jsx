import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  fetchSetlists,
  getEvent,
  getSubscriptionStatus,
  subscribeToEvent,
  unsubscribeFromEvent,
} from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

/** Format Ticketmaster's "HH:MM:SS" local time into "7:00 PM". */
function formatTime(raw) {
  if (!raw) return null
  const [hourStr, minute] = raw.split(':')
  const hour = Number(hourStr)
  if (Number.isNaN(hour)) return null
  const period = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12}:${minute ?? '00'} ${period}`
}

const TABS = [
  { id: 'venue', label: 'Venue guidelines' },
  { id: 'transit', label: 'Getting there' },
  { id: 'setlist', label: "See artist's recent setlists" },
  { id: 'board', label: 'Event board' },
]

/**
 * Event details page. The event is taken from router state when available,
 * and otherwise (or when key fields are missing, e.g. when arriving from a
 * subscription) fetched in full by id. Setlists are pulled from /api/setlists.
 */
function EventDetailsPage({ user, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { id: routeId } = useParams()
  const passedEvent = location.state?.event

  // The event we render: start from whatever was passed in, then enrich.
  const [event, setEvent] = useState(passedEvent || null)
  const [eventStatus, setEventStatus] = useState(passedEvent ? 'done' : 'loading')
  const [activeTab, setActiveTab] = useState('venue')
  const [subscribed, setSubscribed] = useState(false)
  const [subStatus, setSubStatus] = useState('idle') // idle | saving

  const eventId = passedEvent?.id || routeId

  // If the passed event is missing venue/artists (or nothing was passed),
  // fetch the full event by id so the page is complete.
  useEffect(() => {
    const needsDetails = !passedEvent || !passedEvent.venue || !passedEvent.artists
    if (!needsDetails || !eventId) return
    let active = true
    setEventStatus('loading')
    getEvent(eventId)
      .then((data) => {
        if (!active) return
        setEvent(data.event)
        setEventStatus('done')
      })
      .catch(() => {
        if (!active) return
        // Fall back to whatever we had; mark done so the page still renders.
        setEventStatus(passedEvent ? 'done' : 'error')
      })
    return () => {
      active = false
    }
  }, [eventId, passedEvent])

  // Check whether this user is already subscribed to this event.
  useEffect(() => {
    if (!user?.id || !eventId) return
    let active = true
    getSubscriptionStatus(user.id, eventId)
      .then((data) => {
        if (active) setSubscribed(data.subscribed)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user?.id, eventId])

  async function handleToggleSubscribe() {
    if (!user?.id || !event) return
    setSubStatus('saving')
    try {
      if (subscribed) {
        await unsubscribeFromEvent(user.id, event.id)
        setSubscribed(false)
      } else {
        await subscribeToEvent(user.id, {
          id: event.id,
          name: event.name,
          date: event.date,
          url: event.url,
        })
        setSubscribed(true)
      }
    } catch {
      /* leave state as-is on failure */
    } finally {
      setSubStatus('idle')
    }
  }

  const [setlists, setSetlists] = useState([])
  const [setlistStatus, setSetlistStatus] = useState('idle') // idle | loading | done | error
  const [setlistError, setSetlistError] = useState('')

  const artistName = event?.artists?.[0]?.name

  // Fetch setlists whenever the setlist tab is open for an artist.
  // Gating only on activeTab + artistName (not on status) avoids a
  // StrictMode double-mount race that could leave it stuck on "loading".
  useEffect(() => {
    if (activeTab !== 'setlist' || !artistName) return
    let active = true
    setSetlistStatus('loading')
    fetchSetlists(artistName)
      .then((data) => {
        if (!active) return
        setSetlists(data.setlists)
        setSetlistStatus('done')
      })
      .catch((error) => {
        if (!active) return
        setSetlistError(error.message)
        setSetlistStatus('error')
      })
    return () => {
      active = false
    }
  }, [activeTab, artistName])

  // Still loading the event (e.g. arrived from a subscription or a refresh).
  if (!event && eventStatus === 'loading') {
    return (
      <div className="page">
        <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} />
        <main className="page-body">
          <p>Loading event...</p>
        </main>
        <Footer />
      </div>
    )
  }

  // No event could be loaded.
  if (!event) {
    return (
      <div className="page">
        <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} />
        <main className="page-body">
          <p>This event could not be loaded.</p>
          <button type="button" className="btn-outline" onClick={() => navigate('/concerts')}>
            Back to concerts
          </button>
        </main>
        <Footer />
      </div>
    )
  }

  const venue = event.venue

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} />

      <main className="page-body event-page">
        <Link to="/concerts" className="back-link">
          &larr; Concerts
        </Link>

        <p className="event-date-line">{event.date}</p>
        <div className="event-head">
          <div>
            <h1 className="event-title">{event.name}</h1>
            <p className="event-meta">
              {venue ? `${venue.name} · ${venue.city ?? ''}` : 'Venue TBA'}
            </p>
            {formatTime(event.time) && (
              <p className="event-meta">Starts · {formatTime(event.time)}</p>
            )}
            {artistName && (
              <button
                type="button"
                className="link-muted link-button"
                onClick={() =>
                  navigate('/artists', { state: { artistName } })
                }
              >
                View artist profile
              </button>
            )}
          </div>
          <div className="event-head-actions">
            <button
              type="button"
              className={subscribed ? 'btn-outline is-subscribed' : 'btn-primary'}
              onClick={handleToggleSubscribe}
              disabled={subStatus === 'saving'}
            >
              {subStatus === 'saving'
                ? 'Saving...'
                : subscribed
                  ? '✓ Subscribed'
                  : 'Subscribe'}
            </button>
            {event.url ? (
              <a className="btn-outline" href={event.url} target="_blank" rel="noreferrer">
                Ticket information ↗
              </a>
            ) : (
              <span className="btn-outline disabled">Ticket information ↗</span>
            )}
          </div>
        </div>

        <div className="pill-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`pill ${activeTab === tab.id ? 'active' : ''} pill-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'venue' && (
          <section className="detail-card">
            <h3>Venue guidelines{venue ? ` · ${venue.name}` : ''}</h3>
            <p className="detail-label">Bag policy</p>
            <p>5&quot; x 7&quot; bags will be inspected upon entry.</p>
            <p className="detail-label">Re-entry</p>
            <p>No re-entry after leaving the venue.</p>
            <p className="detail-label">Prohibited items</p>
            <p>Outside food or drink, weapons, and professional recording equipment.</p>
            <span className="link-muted">Check official venue guidelines ↗</span>
          </section>
        )}

        {activeTab === 'transit' && (
          <section className="detail-card">
            <h3>Getting there</h3>
            <p>{venue ? `${venue.name} · ${venue.city ?? ''}` : 'Venue TBA'}</p>
            <p>Public transit options vary by city.</p>
            <span className="link-muted">Open public transit directions ↗</span>
          </section>
        )}

        {activeTab === 'setlist' && (
          <section className="detail-card">
            <h3>Likely setlist</h3>
            {!artistName && <p>No artist information for this event.</p>}
            {setlistStatus === 'loading' && <p>Loading setlist...</p>}
            {setlistStatus === 'error' && <p className="status error">{setlistError}</p>}
            {setlistStatus === 'done' && setlists.length === 0 && (
              <p>No recent setlists found for {artistName}.</p>
            )}
            {setlistStatus === 'done' &&
              setlists.map((setlist) => (
                <div key={setlist.id} className="setlist-block">
                  <p className="detail-label">
                    From previous concert · {artistName} · {setlist.date}
                    {setlist.city ? ` · ${setlist.city}` : ''}
                  </p>
                  <ol className="song-list">
                    {setlist.songs.map((song, index) => (
                      <li key={index}>{song}</li>
                    ))}
                  </ol>
                </div>
              ))}
          </section>
        )}

        {activeTab === 'board' && (
          <section className="detail-card">
            <h3>Event board</h3>
            <p className="detail-sub">2 posts</p>
            <p>
              Posts show your display name, not your email. Keep private contact
              details out of public posts. Report spam or unsafe behavior.
            </p>
            {/* Placeholder: posting is not wired up yet. */}
            <textarea
              className="field-input board-input"
              placeholder="Anyone taking the orange line to L'Enfant Plaza?"
              disabled
            />
            <div className="board-post">
              <p className="detail-label">ilovemusic · 1 hour ago</p>
              <p>Heading over before doors. Anyone want to meet outside the main entrance at 6:45?</p>
            </div>
            <div className="board-post">
              <p className="detail-label">user1234 · 2 hours ago</p>
              <p>Taking the train from downtown. Happy to coordinate here if anyone is coming the same way.</p>
            </div>
            <p className="detail-sub">
              Meet in public places and keep plans on the board. Never share your
              email, phone number, or home address in a post.
            </p>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default EventDetailsPage
