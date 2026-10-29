import { useEffect, useState } from 'react'
import { fetchSetlists } from '../api'

/**
 * Shows past setlists for one artist. Calls /api/setlists through api.js.
 * `artist` is the artist name to look up; `onBack` returns to the search view.
 */
function SetlistPage({ artist, onBack }) {
  const [setlists, setSetlists] = useState([])
  const [status, setStatus] = useState('loading') // loading | done | error
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let active = true
    setStatus('loading')
    fetchSetlists(artist)
      .then((data) => {
        if (!active) return
        setSetlists(data.setlists)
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
  }, [artist])

  return (
    <section>
      <button type="button" onClick={onBack} className="back-button">
        &larr; Back to search
      </button>
      <h2>Recent setlists for {artist}</h2>

      {status === 'loading' && <p>Loading setlists...</p>}
      {status === 'error' && <p className="status error">{errorMessage}</p>}
      {status === 'done' && setlists.length === 0 && (
        <p>No past setlists found for {artist}.</p>
      )}

      <ul className="event-list">
        {setlists.map((setlist) => (
          <li key={setlist.id} className="event-card">
            <h3>
              {setlist.date}
              {setlist.venue && ` at ${setlist.venue}`}
              {setlist.city && `, ${setlist.city}`}
            </h3>
            <ol className="song-list">
              {setlist.songs.map((song, index) => (
                <li key={index}>{song}</li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default SetlistPage
