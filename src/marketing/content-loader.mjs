import { PREFIX_KIND } from '../content/metadata.js'
import { API_URL } from '../lib/urls.js'
const paths = { blog: 'blog', compare: 'compare', skill: 'skills', agent: 'for', alternatives: 'alternatives', industry: 'industry', voice: 'voice' }
const nonContent = new Set(['/', '/legal', '/tools', '/tools/savings-calculator', '/tools/ai-pricing-tracker', '/data-deletion', '/data-deletion/status', '/desktop-login'])
function apiBase() {
  const base = process.env.CONTENT_API_URL || API_URL
  const url = new URL(base)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid CONTENT_API_URL')
  return base.replace(/\/$/, '')
}
export async function loadPage(path, request = fetch) {
  const url = new URL(path, 'https://landing.invalid')
  const parts = url.pathname.split('/').filter(Boolean)
  const kind = PREFIX_KIND[parts[0]]
  const seed = { lists: {} }
  let status = 200
  async function get(endpoint) {
    const response = await request(`${apiBase()}${endpoint}`, { signal: AbortSignal.timeout(8000), headers: { accept: 'application/json' } })
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Content API unavailable (${response.status})`)
    return response.json()
  }
  try {
    if (parts[0] === 'preview' && parts.length === 2) {
      const data = await get(`/api/content/preview?token=${encodeURIComponent(parts[1])}`)
      if (!data) return { seed: { previewError: true, lists: {} }, status: 404, renderPath: path }
      Object.assign(seed, data, { preview: true })
    } else if (kind && parts.length === 2) {
      seed.key = `${kind}/${decodeURIComponent(parts[1])}`; seed.kind = kind
      const data = await get(`/api/content/${kind}/${encodeURIComponent(decodeURIComponent(parts[1]))}`)
      if (data?.redirect) return { seed: { redirect: `/${paths[kind]}/${encodeURIComponent(data.redirect)}` }, status: 308, renderPath: path }
      seed.item = data?.item || null
      if (!seed.item) status = 404
    } else if (kind && parts.length === 1) {
      const page = Math.max(1, Number.parseInt(url.searchParams.get('page'), 10) || 1)
      const data = await get(`/api/content?kind=${kind}&page=${page}&page_size=12`)
      if (!data) throw new Error('Content list unavailable')
      seed.lists[`${kind}:${page}:12`] = data
      if (page > 1 && !data.items.length) status = 404
    } else if (!nonContent.has(url.pathname)) status = 404
    // Include current related cards in the initial HTML, without loading bodies.
    if (seed.item) {
      const currentKind = kind || seed.kind
      const kinds = [currentKind, ...(['compare', 'skill', 'agent'].includes(kind || seed.kind) ? ['skill', 'compare'] : [])]
      for (const related of new Set(kinds)) {
        const size = related === 'blog' ? 4 : related === currentKind || related === 'skill' && currentKind === 'agent' ? 100 : 4
        try {
          const data = await get(`/api/content?kind=${related}&page=1&page_size=${size}`)
          if (data) seed.lists[`${related}:1:${size}`] = data
        } catch { /* Related cards are optional; the article is authoritative. */ }
      }
    }
  } catch {
    status = 503
    seed.error = 'Content is temporarily unavailable. Please try again.'
    seed.key = kind && parts.length === 2 ? `${kind}/${decodeURIComponent(parts[1])}` : undefined
    if (kind && parts.length === 1) {
      const page = Math.max(1, Number.parseInt(url.searchParams.get('page'), 10) || 1)
      seed.lists[`${kind}:${page}:12`] = { items: [], total: 0, error: seed.error }
    }
  }
  return { seed, status, renderPath: status === 404 ? '/404' : path }
}
