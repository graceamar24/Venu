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
