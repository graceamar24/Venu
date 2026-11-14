import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { fetchSetlists } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

const TABS = [
  { id: 'venue', label: 'Venue guidelines' },
  { id: 'transit', label: 'Getting there' },
  { id: 'setlist', label: "See artist's recent setlists" },
  { id: 'board', label: 'Event board' },
]

/**
 * Event details page. Only the "Likely setlist" section is real: it pulls
 * recent setlists for the event's artist from /api/setlists. "Venue
 * guidelines", "Getting there" and "Event board" are UI-only placeholders.
 */
function EventDetailsPage({ username, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const event = location.state?.event
  const [activeTab, setActiveTab] = useState('venue')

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

  // If someone lands here without event data (e.g. a refresh), send them back.
  if (!event) {
    return (
      <div className="page">
        <NavBar username={username} onLogout={onLogout} />
        <main className="page-body">
          <p>No event selected.</p>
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
      <NavBar username={username} onLogout={onLogout} />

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
            <p className="event-meta">Doors · 7:00 PM</p>
            {/* Placeholder link. */}
            <span className="link-muted">View artist profile</span>
          </div>
          {event.url ? (
            <a className="btn-outline" href={event.url} target="_blank" rel="noreferrer">
              Ticket information ↗
            </a>
          ) : (
            <span className="btn-outline disabled">Ticket information ↗</span>
          )}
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
