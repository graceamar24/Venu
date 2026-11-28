// All calls to the Flask backend live here, so components never build URLs themselves.

/**
 * GET a JSON endpoint on our backend and return the parsed body.
 * Throws an Error with the backend's message if the request fails.
 */
async function getJson(path, params = {}) {
  const query = new URLSearchParams(params).toString()
  const response = await fetch(query ? `${path}?${query}` : path)
  const body = await response.json()

  if (!response.ok) {
    throw new Error(body.error || `Request failed with status ${response.status}`)
  }
  return body
}

/** Search upcoming concerts in a city. */
export function searchEvents(city, keyword = '') {
  const params = { city }
  if (keyword) {
    params.q = keyword
  }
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
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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

/** Search users by display name. Returns a list of public user fields. */
export function searchUsers(query) {
  return getJson('/api/users', { q: query })
}
