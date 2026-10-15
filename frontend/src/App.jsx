import { useEffect, useState } from 'react'
import './App.css'
import EventSearch from './components/EventSearch'

function App() {
  const [message, setMessage] = useState('Connecting to the backend...')
  const [error, setError] = useState(false)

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
      <h1>Concert Companion</h1>
      <p className={error ? 'status error' : 'status'}>{message}</p>
      <EventSearch />
    </main>
  )
}

export default App
