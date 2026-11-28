import { useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import LoginPage from './pages/LoginPage'
import CreateAccountPage from './pages/CreateAccountPage'
import ResultsPage from './pages/ResultsPage'
import EventDetailsPage from './pages/EventDetailsPage'
import ProfilePage from './pages/ProfilePage'
import FindFriendsPage from './pages/FindFriendsPage'

function App() {
  // Simple front-end-only auth gate. `user` is the display name when logged
  // in, or null when logged out. There is no real backend session yet.
  const [user, setUser] = useState(null)

  function requireAuth(element) {
    return user ? element : <Navigate to="/login" replace />
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={setUser} />} />
        <Route path="/signup" element={<CreateAccountPage onLogin={setUser} />} />
        <Route
          path="/profile"
          element={requireAuth(
            <ProfilePage username={user} onLogout={() => setUser(null)} />,
          )}
        />
        <Route
          path="/friends"
          element={requireAuth(
            <FindFriendsPage username={user} onLogout={() => setUser(null)} />,
          )}
        />
        <Route
          path="/concerts"
          element={requireAuth(
            <ResultsPage username={user} onLogout={() => setUser(null)} />,
          )}
        />
        <Route
          path="/event/:id"
          element={requireAuth(
            <EventDetailsPage username={user} onLogout={() => setUser(null)} />,
          )}
        />
        <Route path="*" element={<Navigate to={user ? '/concerts' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
