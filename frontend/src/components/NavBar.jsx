import { Link, useNavigate } from 'react-router-dom'

/**
 * Top navigation bar shown on the signed-in pages.
 *
 * Only "Concerts" and "Log out" do anything. The other links
 * (Artists, Coming to your city, Find Friends) are UI-only placeholders
 * for features that are not built yet.
 */
function NavBar({ username, avatar, onLogout, activeLink = 'concerts' }) {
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
        <Link to="/concerts" className={`navbar-link ${activeLink === 'concerts' ? 'active' : ''}`}>
          Concerts
        </Link>
        <Link to="/artists" className={`navbar-link ${activeLink === 'artists' ? 'active' : ''}`}>
          Artists
        </Link>
        <Link to="/friends" className={`navbar-link ${activeLink === 'friends' ? 'active' : ''}`}>
          Find Friends
        </Link>
      </div>

      <div className="navbar-account">
        {avatar ? (
          <img className="navbar-avatar avatar-img" src={avatar} alt="" />
        ) : (
          <span className="navbar-avatar" aria-hidden="true" />
        )}
        <Link to="/profile" className="navbar-username">
          {username}
        </Link>
        <button type="button" className="navbar-logout" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </nav>
  )
}

export default NavBar
