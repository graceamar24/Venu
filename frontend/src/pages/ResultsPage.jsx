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

/** Split an ISO date (YYYY-MM-DD) into the chip's two lines. */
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
  return parts.join(' ') || 'everywhere'
}

/**
 * Concert results page. City/artist search and the date range are real and
 * hit /api/events.
 */
function ResultsPage({ user, onLogout }) {
  const [artist, setArtist] = useState('')
  const [city, setCity] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [searchLabel, setSearchLabel] = useState('')
  const navigate = useNavigate()

  const canSearch = Boolean(artist.trim() || city.trim())
  // End date can't be before start date.
  const dateRangeInvalid = Boolean(startDate && endDate && endDate < startDate)

  async function handleSearch(submitEvent) {
    submitEvent.preventDefault()
    if (!canSearch || dateRangeInvalid) return
    const trimmedArtist = artist.trim()
    const trimmedCity = city.trim()
    setStatus('loading')
    try {
      const data = await searchEvents(trimmedCity, trimmedArtist, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      })
      setEvents(data.events)
      setSearchLabel(describeSearch(trimmedArtist, trimmedCity))
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  function openEvent(concert) {
    navigate(`/event/${concert.id}`, { state: { event: concert } })
  }

  const heading = searchLabel ? `Concerts ${searchLabel}` : 'Find concerts'

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} />

      <main className="page-body">
        <h1 className="results-title">{heading}</h1>
        <p className="results-subtitle">
          Explore upcoming shows and find the details you need to plan your night.
        </p>

        <form className="results-search" onSubmit={handleSearch}>
          <div className="field-group results-artist">
            <label className="field-label" htmlFor="results-artist">
              Artist <span className="field-optional"></span>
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
                City <span className="field-optional"></span>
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
              <label className="field-label" htmlFor="results-start">
                Start date <span className="field-optional"></span>
              </label>
              <input
                id="results-start"
                type="date"
                className="field-input"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="results-end">
                End date <span className="field-optional"></span>
              </label>
              <input
                id="results-end"
                type="date"
                className="field-input"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={!canSearch || dateRangeInvalid || status === 'loading'}
            >
              Update search
            </button>
          </div>
          {dateRangeInvalid && (
            <p className="status error">End date can&apos;t be before the start date.</p>
          )}
        </form>

        {status === 'done' && (
          <div className="results-meta">
            <span className="results-count">{events.length} concerts</span>
          </div>
        )}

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
                </div>
                <button type="button" className="btn-outline" onClick={() => openEvent(concert)}>
                  View event
                </button>
              </li>
            )
          })}
        </ul>
      </main>

      <Footer />
    </div>
  )
}

export default ResultsPage
