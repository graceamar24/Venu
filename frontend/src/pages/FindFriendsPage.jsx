import { useState } from 'react'
import { searchUsers } from '../api'
import NavBar from '../components/NavBar'
import Footer from '../components/Footer'

// The friends sidebar is still UI-only: there is no friends relationship in
// the database yet, so these are sample names with local Add Friend toggles.
const SAMPLE_FRIENDS = [
  { handle: 'mithulahooray', isFriend: true },
  { handle: 'nakitayippee', isFriend: false },
  { handle: 'karenwow', isFriend: false },
]

/**
 * Find Friends page. The user search is real: it queries /api/users by
 * display name and lists matching accounts. The friends sidebar and the
 * "Send friend request" button are still UI-only placeholders.
 */
function FindFriendsPage({ username, onLogout }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMessage, setErrorMessage] = useState('')
  const [searchedQuery, setSearchedQuery] = useState('')
  const [friends, setFriends] = useState(SAMPLE_FRIENDS)

  async function handleSearch(submitEvent) {
    submitEvent.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    setStatus('loading')
    try {
      const data = await searchUsers(trimmed)
      setResults(data.users)
      setSearchedQuery(trimmed)
      setStatus('done')
    } catch (error) {
      setErrorMessage(error.message)
      setStatus('error')
    }
  }

  function toggleFriend(handle) {
    setFriends((current) =>
      current.map((friend) =>
        friend.handle === handle ? { ...friend, isFriend: !friend.isFriend } : friend,
      ),
    )
  }

  return (
    <div className="page">
      <NavBar username={username} onLogout={onLogout} activeLink="friends" />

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

        <div className="friends-grid">
          <div className="friends-shows">
            {status === 'idle' && (
              <p className="field-help">Search for a display name to find other fans.</p>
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
                  {results.map((user) => (
                    <li key={user.id} className="concert-card">
                      <span className="photo-circle friend-result-photo" aria-hidden="true" />
                      <div className="concert-info">
                        <h3>@{user.display_name}</h3>
                        <p className="concert-venue">
                          {user.home_city ? user.home_city : 'No home city set'}
                        </p>
                      </div>
                      {/* Placeholder: friend requests are not wired up yet. */}
                      <button type="button" className="btn-primary friend-request-btn">
                        Send friend request
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="friends-list-card">
            <h3>Your friends</h3>
            {friends.map((friend) => (
              <div key={friend.handle} className="friend-row">
                <span className="navbar-username friend-row-handle">{friend.handle}</span>
                <button
                  type="button"
                  className={`btn-outline friend-toggle ${friend.isFriend ? 'is-friend' : ''}`}
                  onClick={() => toggleFriend(friend.handle)}
                >
                  {friend.isFriend ? '✓ Friends' : '+ Add Friend'}
                </button>
              </div>
            ))}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default FindFriendsPage
