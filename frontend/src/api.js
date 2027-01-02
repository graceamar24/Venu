// All calls to the Flask backend live here, so components never build URLs themselves.

// In production the backend lives on a different domain (Render), so calls go
// to VITE_API_URL. Locally it is empty, and the Vite dev proxy forwards /api.
const API_BASE = import.meta.env.VITE_API_URL || ''

/** Prefix a relative /api path with the backend base URL. */
function url(path) {
  return `${API_BASE}${path}`
}

/**
 * GET a JSON endpoint on our backend and return the parsed body.
 * Throws an Error with the backend's message if the request fails.
 */
async function getJson(path, params = {}) {
  const query = new URLSearchParams(params).toString()
  const full = query ? `${url(path)}?${query}` : url(path)
  // credentials: 'include' sends the session cookie so the backend knows who we are.
  const response = await fetch(full, {
    credentials: 'include',
  })
  const body = await response.json()

  if (!response.ok) {
    throw new Error(body.error || `Request failed with status ${response.status}`)
  }
  return body
}

/** Search upcoming concerts by city and/or artist, with an optional date range. */
export function searchEvents(city, keyword = '', { startDate, endDate } = {}) {
  const params = {}
  if (city) params.city = city
  if (keyword) params.q = keyword
  if (startDate) params.start_date = startDate
  if (endDate) params.end_date = endDate
  return getJson('/api/events', params)
}

/** Fetch recent setlists for an artist. */
export function fetchSetlists(artist) {
  return getJson('/api/setlists', { artist })
}

/**
 * POST a JSON body to a backend endpoint and return the parsed response.
 * Throws an Error with the backend's message if the request fails.
 */
async function postJson(path, body) {
  const response = await fetch(url(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  })
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`)
  }
  return data
}

/** Create a new account. Returns the new user's public fields. */
export function signup({ displayName, email, password, homeCity }) {
  return postJson('/api/signup', {
    display_name: displayName,
    email,
    password,
    home_city: homeCity || null,
  })
}

/** Log in with an email and password. Returns the user's public fields. */
export function login(email, password) {
  return postJson('/api/login', { email, password })
}

/** Return the currently logged-in user (via the session cookie), or null. */
export function fetchMe() {
  return getJson('/api/me')
}

/** Clear the server session. */
export function logout() {
  return postJson('/api/logout', {})
}

/**
 * Search users by display name. Returns a list of public user fields.
 * `excludeUserId` leaves that user out (used to hide yourself from results).
 */
export function searchUsers(query, excludeUserId) {
  const params = { q: query }
  if (excludeUserId != null) params.exclude = excludeUserId
  return getJson('/api/users', params)
}

/** Get a single user's public profile by id. */
export function getUser(userId) {
  return getJson(`/api/users/${userId}`)
}

/** Update the logged-in user's profile. Returns the updated user. */
function patchJson(path, body) {
  return fetch(url(path), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body),
  }).then(async (response) => {
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`)
    }
    return data
  })
}

export function updateProfile(userId, fields) {
  return patchJson(`/api/users/${userId}`, fields)
}

/** Search artists by name (Ticketmaster). */
export function searchArtists(query) {
  return getJson('/api/artists', { q: query })
}

/** Fetch one event's full details (venue, artists) by id. */
export function getEvent(eventId) {
  return getJson(`/api/events/${eventId}`)
}

/** List the board posts (with replies) for an event. */
export function listPosts(eventId) {
  return getJson(`/api/events/${eventId}/posts`)
}

/**
 * Create a post or reply on an event's board.
 * `parentId` is set only when replying. `event` caches the event server-side.
 */
export function createPost(eventId, { userId, body, parentId, event }) {
  return postJson(`/api/events/${eventId}/posts`, {
    user_id: userId,
    body,
    parent_id: parentId,
    event,
  })
}

/** List a user's subscribed events. */
export function listSubscriptions(userId) {
  return getJson(`/api/users/${userId}/subscriptions`)
}

/** Check whether the user is subscribed to a given event. */
export function getSubscriptionStatus(userId, eventId) {
  return getJson(`/api/users/${userId}/subscriptions/${eventId}`)
}

/** Subscribe the user to an event (caches the event). */
export function subscribeToEvent(userId, event) {
  return postJson(`/api/users/${userId}/subscriptions`, { event })
}

/** Unsubscribe the user from an event. */
export function unsubscribeFromEvent(userId, eventId) {
  return deleteJson(`/api/users/${userId}/subscriptions/${eventId}`)
}

/** List the artists a user follows. */
export function listFollows(userId) {
  return getJson(`/api/users/${userId}/follows`)
}

/** Check whether the user follows a given artist. */
export function getFollowStatus(userId, artistId) {
  return getJson(`/api/users/${userId}/follows/${artistId}`)
}

/** Follow an artist (caches the artist). */
export function followArtist(userId, artist) {
  return postJson(`/api/users/${userId}/follows`, { artist })
}

/** Unfollow an artist. */
export function unfollowArtist(userId, artistId) {
  return deleteJson(`/api/users/${userId}/follows/${artistId}`)
}

/** DELETE a backend endpoint and return the parsed response. */
function deleteJson(path) {
  return fetch(url(path), { method: 'DELETE', credentials: 'include' }).then(async (response) => {
    const data = await response.json()
    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`)
    }
    return data
  })
}
