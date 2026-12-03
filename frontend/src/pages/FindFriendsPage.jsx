import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchUsers } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

/**
 * Find Friends page. The user search is real: it queries /api/users by
 * display name and lists matching accounts. Clicking a result opens that
 * user's profile.
 */
function FindFriendsPage({ user, onLogout }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [searchedQuery, setSearchedQuery] = useState('')
  const navigate = useNavigate()

  async function handleSearch(submitEvent) {
    submitEvent.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    setStatus('loading')
    try {
      const data = await searchUsers(trimmed, user?.id)
      setResults(data.users)
      setSearchedQuery(trimmed)
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  return (
    <div className="page">
      <NavBar username={user?.display_name} avatar={user?.avatar} onLogout={onLogout} activeLink="friends" />

      <main className="page-body">
        <form className="friends-search" onSubmit={handleSearch}>
          <div className="field-group">
            <label className="field-label" htmlFor="friends-query">
              Search for Friends
            </label>
            <input
              id="friends-query"
              className="field-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by display name"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={!query.trim() || status === 'loading'}>
            Search users
          </button>
        </form>

        {status === 'idle' && (
          <p className="field-help"></p>
        )}
        {status === 'loading' && <p>Searching...</p>}
        {status === 'error' && <p className="status error">{errorMessage}</p>}
        {status === 'done' && results.length === 0 && (
          <p className="field-help">
            Can&apos;t find a user matching &quot;{searchedQuery}.&quot; Try a different spelling.
          </p>
        )}

        {status === 'done' && results.length > 0 && (
          <>
            <h2 className="friends-section-title">
              {results.length} {results.length === 1 ? 'result' : 'results'} for &quot;{searchedQuery}&quot;
            </h2>
            <ul className="concert-list">
              {results.map((result) => (
                <li
                  key={result.id}
                  className="concert-card user-result-card"
                  onClick={() => navigate(`/user/${result.id}`)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') navigate(`/user/${result.id}`)
                  }}
                >
                  {result.avatar ? (
                    <img
                      className="photo-circle friend-result-photo avatar-img"
                      src={result.avatar}
                      alt=""
                    />
                  ) : (
                    <span className="photo-circle friend-result-photo" aria-hidden="true" />
                  )}
                  <div className="concert-info">
                    <h3>@{result.display_name}</h3>
                    <p className="concert-venue">
                      {result.home_city ? result.home_city : 'No home city set'}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default FindFriendsPage
