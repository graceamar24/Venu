import { Link, useNavigate } from 'react-router-dom'

/**
 * Top navigation bar shown on the signed-in pages.
 *
 * Only "Concerts" and "Log out" do anything. The other links
 * (Artists, Coming to your city, Find Friends) are UI-only placeholders
 * for features that are not built yet.
 */
function NavBar({ username, onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    onLogout()
    navigate('/login')
  }

  return (
    <nav className="navbar">
      <Link to="/concerts" className="navbar-logo">
        Venu
      </Link>

      <div className="navbar-links">
        <Link to="/concerts" className="navbar-link active">
          Concerts
        </Link>
        {/* Placeholder links: no page behind these yet. */}
        <span className="navbar-link disabled">Artists</span>
        <span className="navbar-link disabled">Coming to your city</span>
        <span className="navbar-link disabled">Find Friends</span>
      </div>

      <div className="navbar-account">
        <span className="navbar-avatar" aria-hidden="true" />
        <span className="navbar-username">{username}</span>
        <button type="button" className="navbar-logout" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </nav>
  )
}

export default NavBar
