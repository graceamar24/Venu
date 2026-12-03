import { useMemo, useState } from 'react'

// The Google Maps Embed key, read from frontend/.env at build time. It must be
// named VITE_GOOGLEMAPS_API_KEY for Vite to expose it to the browser.
const API_KEY = import.meta.env.VITE_GOOGLEMAPS_API_KEY

/**
 * "Getting there" map. Shows the venue on an embedded Google Map, and once the
 * user enters a starting location, switches to a directions embed.
 *
 * The destination is the event's venue: its lat/lng when available (most
 * accurate), otherwise its name and city as text.
 */
function GettingThere({ venue }) {
  const [origin, setOrigin] = useState('')
  const [submittedOrigin, setSubmittedOrigin] = useState('')
  const [mode, setMode] = useState('driving')

  const apiKey = API_KEY
  const keyStatus = API_KEY ? 'ready' : 'missing'

  // The destination string Google should route to.
  const destination = useMemo(() => {
    if (!venue) return null
    if (venue.latitude && venue.longitude) {
      return `${venue.latitude},${venue.longitude}`
    }
    return [venue.name, venue.city].filter(Boolean).join(', ') || null
  }, [venue])

  // Build the iframe src: directions once an origin is submitted, else a
  // simple place view of the venue.
  const mapSrc = useMemo(() => {
    if (!apiKey || !destination) return null
    if (submittedOrigin) {
      return (
        'https://www.google.com/maps/embed/v1/directions' +
        `?key=${apiKey}` +
        `&origin=${encodeURIComponent(submittedOrigin)}` +
        `&destination=${encodeURIComponent(destination)}` +
        `&mode=${mode}`
      )
    }
    return (
      'https://www.google.com/maps/embed/v1/place' +
      `?key=${apiKey}` +
      `&q=${encodeURIComponent(destination)}`
    )
  }, [apiKey, destination, submittedOrigin, mode])

  function handleSubmit(event) {
    event.preventDefault()
    const trimmed = origin.trim()
    if (!trimmed) return
    setSubmittedOrigin(trimmed)
  }

  return (
    <section className="detail-card">
      <h3>Getting there</h3>
      <p>{venue ? [venue.name, venue.city].filter(Boolean).join(' · ') : 'Venue TBA'}</p>

      {!destination && (
        <p className="field-help">No venue location available for directions.</p>
      )}
      {keyStatus === 'missing' && (
        <p className="field-help">Map is unavailable right now.</p>
      )}

      {destination && keyStatus === 'ready' && (
        <>
          <form className="directions-form" onSubmit={handleSubmit}>
            <div className="field-group directions-origin">
              <label className="field-label" htmlFor="origin">
                Starting location
              </label>
              <input
                id="origin"
                className="field-input"
                placeholder="Enter your starting address"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="travel-mode">
                Travel mode
              </label>
              <select
                id="travel-mode"
                className="field-input"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="driving">Driving</option>
                <option value="walking">Walking</option>
                <option value="bicycling">Cycling</option>
                <option value="transit">Public Transit</option>
              </select>
            </div>
            <button type="submit" className="btn-primary" disabled={!origin.trim()}>
              Get directions
            </button>
          </form>

          <iframe
            title="Google Maps directions"
            className="directions-map"
            src={mapSrc}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </>
      )}
    </section>
  )
}

export default GettingThere
