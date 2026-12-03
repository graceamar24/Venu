import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  followArtist,
  getFollowStatus,
  searchArtists,
  searchEvents,
  unfollowArtist,
} from '../api'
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
 * Artist discovery page, structured like Find Friends: a search returns a
 * list of matching artists, and clicking one opens that artist's profile
 * with their upcoming shows. Search, shows, and Follow are all real.
 */
function ArtistsPage({ user, onLogout }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [query, setQuery] = useState(location.state?.artistName || '')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [searchedQuery, setSearchedQuery] = useState('')

  // The selected artist's detail view.
  const [selected, setSelected] = useState(null)
  const [shows, setShows] = useState([])
  const [showsStatus, setShowsStatus] = useState('idle') // idle | loading | done
  const [following, setFollowing] = useState(false)
  const [followBusy, setFollowBusy] = useState(false)

  async function runSearch(name) {
    const trimmed = name.trim()
    if (!trimmed) return
    setStatus('loading')
    setSelected(null)
    try {
      const data = await searchArtists(trimmed)
      setResults(data.artists)
      setSearchedQuery(trimmed)
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  function handleSearch(submitEvent) {
    submitEvent.preventDefault()
    runSearch(query)
  }

  async function selectArtist(artist) {
    setSelected(artist)
    setFollowing(false)
    setShowsStatus('loading')

    // Check whether the user already follows this artist.
    if (user?.id) {
      getFollowStatus(user.id, artist.id)
        .then((data) => setFollowing(data.following))
        .catch(() => {})
    }

    try {
      const eventData = await searchEvents('', artist.name)
      setShows(eventData.events)
    } catch {
      setShows([])
    }
    setShowsStatus('done')
  }

  async function handleToggleFollow() {
    if (!user?.id || !selected) return
    setFollowBusy(true)
    try {
      if (following) {
        await unfollowArtist(user.id, selected.id)
        setFollowing(false)
      } else {
        await followArtist(user.id, {
          id: selected.id,
          name: selected.name,
          image: selected.image,
        })
        setFollowing(true)
      }
    } catch {
      /* leave state as-is on failure */
    } finally {
      setFollowBusy(false)
    }
  }

  // If we arrived from an event's "View artist profile" link, search for that
  // artist and jump straight into the top match's profile.
  useEffect(() => {
    const name = location.state?.artistName
    if (!name) return
    let active = true
    setStatus('loading')
    searchArtists(name)
      .then((data) => {
        if (!active) return
        setResults(data.artists)
        setSearchedQuery(name)
        setStatus('done')
        if (data.artists[0]) selectArtist(data.artists[0])
      })
      .catch((error) => {
        if (!active) return
        setErrorMessage(error.message)
        setStatus('error')
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state?.artistName])

  function openEvent(concert) {
    navigate(`/event/${concert.id}`, { state: { event: concert } })
  }

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} activeLink="artists" />

      <main className="page-body">
        <form className="friends-search" onSubmit={handleSearch}>
          <div className="field-group">
            <label className="field-label" htmlFor="artist-query">
              Discover artists
            </label>
            <input
              id="artist-query"
              className="field-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by artist name"
            />
          </div>
          <button type="submit" className="btn-pink" disabled={!query.trim() || status === 'loading'}>
            Search artists
          </button>
        </form>

        {status === 'loading' && <p>Searching...</p>}
        {status === 'error' && <p className="status error">{errorMessage}</p>}
        {status === 'done' && results.length === 0 && (
          <p className="field-help">
            Can&apos;t find an artist matching &quot;{searchedQuery}.&quot; Try a different spelling.
          </p>
        )}

        {/* Results list (shown until an artist is selected). */}
        {status === 'done' && results.length > 0 && !selected && (
          <>
            <h2 className="friends-section-title">
              {results.length} {results.length === 1 ? 'result' : 'results'} for &quot;{searchedQuery}&quot;
            </h2>
            <ul className="concert-list">
              {results.map((artist) => (
                <li
                  key={artist.id}
                  className="concert-card user-result-card"
                  onClick={() => selectArtist(artist)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') selectArtist(artist)
                  }}
                >
                  {artist.image ? (
                    <img className="photo-circle friend-result-photo avatar-img" src={artist.image} alt="" />
                  ) : (
                    <span className="photo-circle friend-result-photo" aria-hidden="true" />
                  )}
                  <div className="concert-info">
                    <h3>{artist.name}</h3>
                    <p className="concert-venue">{artist.genre || 'Music'}</p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Selected artist's profile. */}
        {selected && (
          <>
            <button type="button" className="back-link link-button" onClick={() => setSelected(null)}>
              &larr; Back to results
            </button>

            <div className="friend-head">
              {selected.image ? (
                <img className="artist-photo" src={selected.image} alt={selected.name} />
              ) : (
                <span className="photo-circle friend-photo" aria-hidden="true" />
              )}
              <div className="friend-identity">
                <p className="friend-meta">{selected.genre || 'Music'}</p>
                <h1 className="friend-handle">{selected.name}</h1>
              </div>
              <button
                type="button"
                className={`btn-pink ${following ? 'is-following' : ''}`}
                onClick={handleToggleFollow}
                disabled={followBusy}
              >
                {followBusy ? 'Saving...' : following ? '✓ Following' : '+ Follow artist'}
              </button>
            </div>

            <h2 className="friends-section-title">Upcoming shows</h2>
            {showsStatus === 'loading' && <p>Loading shows...</p>}
            {showsStatus === 'done' && shows.length === 0 && (
              <p className="field-help">No upcoming shows found for {selected.name}.</p>
            )}
            <ul className="concert-list">
              {shows.map((concert) => {
                const { weekday, rest } = dateChipParts(concert.date)
                const venue = concert.venue
                return (
                  <li key={concert.id} className="concert-card">
                    <div className="date-chip">
                      <span className="date-chip-weekday">{weekday}</span>
                      <span className="date-chip-rest">{rest}</span>
                    </div>
                    <div className="concert-info">
                      <h3>{concert.name}</h3>
                      <p className="concert-venue">
                        {venue ? `${venue.name} · ${venue.city ?? ''}` : 'Venue TBA'}
                      </p>
                    </div>
                    <button type="button" className="btn-outline" onClick={() => openEvent(concert)}>
                      View event
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default ArtistsPage
