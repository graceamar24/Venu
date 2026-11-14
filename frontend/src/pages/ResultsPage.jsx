import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchEvents } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]

/**
 * Split an ISO date (YYYY-MM-DD) into the chip's three lines.
 * Returns nulls if the date is missing so the UI can stay graceful.
 */
function dateChipParts(isoDate) {
  if (!isoDate) return { weekday: 'DATE', rest: 'TBA' }
  const date = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(date.getTime())) return { weekday: 'DATE', rest: 'TBA' }
  return {
    weekday: WEEKDAYS[date.getDay()],
    rest: `${MONTHS[date.getMonth()]} ${date.getDate()} ${date.getFullYear()}`,
  }
}

/** Build a short label describing the search, e.g. "by Coldplay in Boston". */
function describeSearch(artist, city) {
  const parts = []
  if (artist) parts.push(`by ${artist}`)
  if (city) parts.push(`in ${city}`)
  return parts.join(' ')
}

/**
 * Concert results page. The city search is real (hits /api/events).
 * The Dates filter and Sort-by control are UI-only placeholders.
 */
function ResultsPage({ username, onLogout }) {
  const [artist, setArtist] = useState('')
  const [city, setCity] = useState('Washington, D.C.')
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [searchLabel, setSearchLabel] = useState('')
  const navigate = useNavigate()

  // Enable search when at least one field has something in it.
  const canSearch = Boolean(artist.trim() || city.trim())

  async function handleSearch(submitEvent) {
    submitEvent.preventDefault()
    if (!canSearch) return
    const trimmedArtist = artist.trim()
    const trimmedCity = city.trim()
    setStatus('loading')
    try {
      const data = await searchEvents(trimmedCity, trimmedArtist)
      setEvents(data.events)
      setSearchLabel(describeSearch(trimmedArtist, trimmedCity))
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  function openEvent(concert) {
    // Pass the event through router state so the details page can render
    // immediately without re-fetching.
    navigate(`/event/${concert.id}`, { state: { event: concert } })
  }

  const heading = searchLabel ? `Concerts ${searchLabel}` : 'Find concerts'

  return (
    <div className="page">
      <NavBar username={username} onLogout={onLogout} />

      <main className="page-body">
        <h1 className="results-title">{heading}</h1>
        <p className="results-subtitle">
          Explore upcoming shows and find the details you need to plan your night.
        </p>

        <form className="results-search" onSubmit={handleSearch}>
          <div className="field-group results-artist">
            <label className="field-label" htmlFor="results-artist">
              Artist <span className="field-optional">(optional)</span>
            </label>
            <input
              id="results-artist"
              className="field-input"
              value={artist}
              onChange={(event) => setArtist(event.target.value)}
              placeholder="Search by artist"
            />
          </div>

          <div className="results-search-row">
            <div className="field-group">
              <label className="field-label" htmlFor="results-city">
                City <span className="field-optional">(optional)</span>
              </label>
              <input
                id="results-city"
                className="field-input"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Enter a city"
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="results-dates">
                Dates
              </label>
              {/* Placeholder: date filtering is not wired up yet. */}
              <select id="results-dates" className="field-input" disabled>
                <option>Any dates</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={!canSearch || status === 'loading'}
            >
              Update search
            </button>
          </div>
        </form>

        <div className="results-meta">
          <span className="results-count">
            {status === 'done' ? `${events.length} concerts` : ''}
          </span>
          <div className="field-group sort-group">
            <label className="field-label" htmlFor="results-sort">
              Sort by
            </label>
            {/* Placeholder: sorting is not wired up yet. */}
            <select id="results-sort" className="field-input" disabled>
              <option>Date: soonest first</option>
            </select>
          </div>
        </div>

        {status === 'loading' && <p>Loading concerts...</p>}
        {status === 'error' && <p className="status error">{errorMessage}</p>}
        {status === 'done' && events.length === 0 && (
          <p>No concerts found {searchLabel}.</p>
        )}

        <ul className="concert-list">
          {events.map((concert) => {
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
                  <p className="concert-sub">with openers · Doors 7:00 PM</p>
                </div>
                <button type="button" className="btn-outline" onClick={() => openEvent(concert)}>
                  View event
                </button>
              </li>
            )
          })}
        </ul>

        {status === 'done' && (
          <div className="results-hint-box">
            <div>
              <strong>Not finding your show?</strong>
              <p>Try another city or expand your dates. New events can be added later.</p>
            </div>
            <span className="link-muted">Clear date filter</span>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default ResultsPage
