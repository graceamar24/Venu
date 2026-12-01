import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { fetchMe, logout as logoutRequest } from './api'
import LoginPage from './pages/LoginPage'
import CreateAccountPage from './pages/CreateAccountPage'
import ResultsPage from './pages/ResultsPage'
import EventDetailsPage from './pages/EventDetailsPage'
import ProfilePage from './pages/ProfilePage'
import FindFriendsPage from './pages/FindFriendsPage'
import UserProfilePage from './pages/UserProfilePage'
import ArtistsPage from './pages/ArtistsPage'

function App() {
  // `user` is the full user object (with id) when logged in, or null when
  // logged out. It is restored from the server session on page load.
  const [user, setUser] = useState(null)
  // Until the /api/me check finishes we don't know if there's a session, so
  // we hold off rendering routes to avoid bouncing a logged-in user to /login.
  const [authChecked, setAuthChecked] = useState(false)

  useEffect(() => {
    let active = true
    fetchMe()
      .then((data) => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        /* no session; stay logged out */
      })
      .finally(() => {
        if (active) setAuthChecked(true)
      })
    return () => {
      active = false
    }
  }, [])

  function requireAuth(element) {
    return user ? element : <Navigate to="/login" replace />
  }

  function logout() {
    logoutRequest().catch(() => {})
    setUser(null)
  }

  // Wait for the session check before rendering any routes.
  if (!authChecked) {
    return <div className="page auth-loading">Loading...</div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage onLogin={setUser} />} />
        <Route path="/signup" element={<CreateAccountPage onLogin={setUser} />} />
        <Route
          path="/profile"
          element={requireAuth(
            <ProfilePage user={user} onUserChange={setUser} onLogout={logout} />,
          )}
        />
        <Route
          path="/friends"
          element={requireAuth(<FindFriendsPage user={user} onLogout={logout} />)}
        />
        <Route
          path="/artists"
          element={requireAuth(<ArtistsPage user={user} onLogout={logout} />)}
        />
        <Route
          path="/user/:id"
          element={requireAuth(<UserProfilePage user={user} onLogout={logout} />)}
        />
        <Route
          path="/concerts"
          element={requireAuth(<ResultsPage user={user} onLogout={logout} />)}
        />
        <Route
          path="/event/:id"
          element={requireAuth(<EventDetailsPage user={user} onLogout={logout} />)}
        />
        <Route path="*" element={<Navigate to={user ? '/concerts' : '/login'} replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
