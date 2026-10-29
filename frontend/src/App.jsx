import { useEffect, useState } from 'react'
import './App.css'
import EventSearch from './components/EventSearch'
import SetlistPage from './components/SetlistPage'

function App() {
  const [message, setMessage] = useState('Connecting to the backend...')
  const [error, setError] = useState(false)
  // When set, we show that artist's past setlists instead of the search view.
  const [selectedArtist, setSelectedArtist] = useState(null)

  // Ask the Flask backend if it is running when the page first loads.
  useEffect(() => {
    fetch('/api/hello')
      .then((response) => response.json())
      .then((data) => setMessage(data.message))
      .catch(() => {
        setError(true)
        setMessage('Could not reach the backend. Is Flask running on port 5001?')
      })
  }, [])

  return (
    <main className="app">
      <h1>Venu</h1>
      <h2>Plan your next concert experience!</h2>
      {/* <p className={error ? 'status error' : 'status'}>{message}</p> */}
      {selectedArtist ? (
        <SetlistPage artist={selectedArtist} onBack={() => setSelectedArtist(null)} />
      ) : (
        <EventSearch onViewSetlists={setSelectedArtist} />
      )}
    </main>
  )
}

export default App
