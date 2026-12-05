import { API_URL } from './urls.js'

export function publicFetch(path, options) {
  // Same-origin cookies let Vercel authenticate protected previews. The pricing
  // route deliberately forwards no credentials to the backend.
  if (path === '/api/plans') return fetch('/api/public/plans', { ...options, credentials: 'same-origin' })
  return fetch(`${API_URL}${path}`, options)
}
