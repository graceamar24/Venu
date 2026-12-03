import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPost, listPosts } from '../api'

/** Turn an ISO timestamp into a short relative time like "2 hours ago". */
function relativeTime(iso) {
  if (!iso) return ''
  const then = new Date(iso)
  const seconds = Math.round((Date.now() - then.getTime()) / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`
  return then.toLocaleDateString()
}

/** One post's author + timestamp line, with the name linking to a profile. */
function PostMeta({ author, createdAt }) {
  return (
    <p className="detail-label board-meta">
      <Link to={`/user/${author.id}`} className="board-author">
        {author.display_name}
      </Link>{' '}
      · {relativeTime(createdAt)}
    </p>
  )
}

/**
 * The event board: real posts and one-level replies, saved to the backend.
 * `event` is the current event (used to cache it when the first post is made);
 * `user` is the logged-in user (needed to post).
 */
function EventBoard({ event, user }) {
  const [posts, setPosts] = useState([])
  const [status, setStatus] = useState('loading') // loading | done | error
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)
  const [replyTo, setReplyTo] = useState(null) // post id being replied to
  const [replyBody, setReplyBody] = useState('')

  const eventPayload = {
    id: event.id,
    name: event.name,
    date: event.date,
    url: event.url,
  }

  function refresh() {
    return listPosts(event.id)
      .then((data) => {
        setPosts(data.posts)
        setStatus('done')
      })
      .catch(() => setStatus('error'))
  }

  useEffect(() => {
    let active = true
    listPosts(event.id)
      .then((data) => {
        if (!active) return
        setPosts(data.posts)
        setStatus('done')
      })
      .catch(() => {
        if (active) setStatus('error')
      })
    return () => {
      active = false
    }
  }, [event.id])

  async function handlePost(submitEvent) {
    submitEvent.preventDefault()
    if (!body.trim() || !user?.id) return
    setPosting(true)
    try {
      await createPost(event.id, { userId: user.id, body: body.trim(), event: eventPayload })
      setBody('')
      await refresh()
    } finally {
      setPosting(false)
    }
  }

  async function handleReply(parentId) {
    if (!replyBody.trim() || !user?.id) return
    setPosting(true)
    try {
      await createPost(event.id, {
        userId: user.id,
        body: replyBody.trim(),
        parentId,
        event: eventPayload,
      })
      setReplyBody('')
      setReplyTo(null)
      await refresh()
    } finally {
      setPosting(false)
    }
  }

  return (
    <section className="detail-card">
      <h3>Event board</h3>
      <p className="detail-sub">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</p>
      <p>
        Posts show your display name, not your email. Keep private contact details out of
        public posts.
      </p>

      {/* New post box */}
      <form onSubmit={handlePost}>
        <textarea
          className="field-input board-input"
          placeholder="Share plans, ask about meetups, coordinate transit..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1000}
        />
        <div className="board-post-row">
          <span className="field-help">{body.length} / 1000 characters</span>
          <button type="submit" className="btn-primary" disabled={!body.trim() || posting}>
            {posting ? 'Posting...' : 'Post comment'}
          </button>
        </div>
      </form>

      {status === 'loading' && <p>Loading posts...</p>}
      {status === 'error' && <p className="status error">Could not load the board.</p>}
      {status === 'done' && posts.length === 0 && (
        <p className="field-help">No posts yet. Be the first to say something.</p>
      )}

      {posts.map((post) => (
        <div key={post.id} className="board-post">
          <PostMeta author={post.author} createdAt={post.created_at} />
          <p>{post.body}</p>

          {/* Replies */}
          {post.replies.map((reply) => (
            <div key={reply.id} className="board-reply">
              <PostMeta author={reply.author} createdAt={reply.created_at} />
              <p>{reply.body}</p>
            </div>
          ))}

          {/* Reply affordance */}
          {replyTo === post.id ? (
            <div className="board-reply-form">
              <textarea
                className="field-input board-input"
                placeholder={`Reply to ${post.author.display_name}...`}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                maxLength={1000}
              />
              <div className="board-post-row">
                <button
                  type="button"
                  className="link-muted link-button"
                  onClick={() => {
                    setReplyTo(null)
                    setReplyBody('')
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleReply(post.id)}
                  disabled={!replyBody.trim() || posting}
                >
                  Reply
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              className="link-muted link-button board-reply-link"
              onClick={() => {
                setReplyTo(post.id)
                setReplyBody('')
              }}
            >
              Reply
            </button>
          )}
        </div>
      ))}
    </section>
  )
}

export default EventBoard
