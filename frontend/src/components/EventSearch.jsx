import { useState } from 'react'
import { searchEvents } from '../api'

/**
 * Search form plus results list. Calls /api/events through api.js.
 */
function EventSearch({ onViewSetlists }) {
  const [city, setCity] = useState('Indianapolis')
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    setStatus('loading')
    try {
      const data = await searchEvents(city.trim())
      setEvents(data.events)
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  return (
    <section>
      <form onSubmit={handleSubmit} className="search-form">
        <input
          value={city}
          onChange={(changeEvent) => setCity(changeEvent.target.value)}
          placeholder="Enter a city"
          aria-label="City"
        />
        <button type="submit" disabled={!city.trim() || status === 'loading'}>
          Search
        </button>
      </form>

      {status === 'loading' && <p>Loading concerts...</p>}
      {status === 'error' && <p className="status error">{errorMessage}</p>}
      {status === 'done' && events.length === 0 && <p>No concerts found in {city}.</p>}

      <ul className="event-list">
        {events.map((concert) => {
          const artistName = concert.artists[0]?.name
          return (
            <li key={concert.id} className="event-card">
              <h3>{concert.name}</h3>
              <p>
                {concert.date}
                {concert.venue && ` at ${concert.venue.name}`}
              </p>
              {artistName && (
                <button
                  type="button"
                  className="setlist-button"
                  onClick={() => onViewSetlists(artistName)}
                >
                  See past setlists from this artist
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default EventSearch
