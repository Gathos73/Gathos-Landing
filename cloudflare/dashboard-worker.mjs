const PUBLIC_ORIGIN = 'https://gathos.com'
const DASHBOARD_ORIGIN = 'https://gathos-dashboard.vercel.app'

function privateResponse(response) {
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('CDN-Cache-Control', 'no-store')
  response.headers.set('Cloudflare-CDN-Cache-Control', 'no-store')
  return response
}

export default {
  async fetch(request) {
    const url = new URL(request.url)
    // The route's trailing wildcard also matches /dashboard-other. Let those
    // requests reach the existing DNS origin without changing their behavior.
    if (url.pathname !== '/dashboard' && !url.pathname.startsWith('/dashboard/')) {
      return fetch(request)
    }

    const upstreamUrl = new URL(DASHBOARD_ORIGIN)
    upstreamUrl.pathname = url.pathname
    upstreamUrl.search = url.search
    const upstreamRequest = new Request(upstreamUrl, request)
    upstreamRequest.headers.set('Host', upstreamUrl.host)
    upstreamRequest.headers.set('X-Forwarded-Host', new URL(PUBLIC_ORIGIN).host)
    upstreamRequest.headers.set('X-Forwarded-Proto', 'https')

    let upstream
    try {
      // Never follow OAuth/storage redirects with the visitor's credentials.
      upstream = await fetch(upstreamRequest, { redirect: 'manual', cache: 'no-store' })
    } catch {
      return privateResponse(new Response('Dashboard is temporarily unavailable.', { status: 502 }))
    }

    // Reuse the body stream: no buffering for uploads, downloads, RSC, or SSE.
    // The constructor also preserves distinct Set-Cookie headers.
    const response = new Response(upstream.body, upstream)
    const location = response.headers.get('Location')
    if (location) {
      const destination = new URL(location, upstreamUrl)
      if (destination.origin === DASHBOARD_ORIGIN) {
        response.headers.set('Location', `${PUBLIC_ORIGIN}${destination.pathname}${destination.search}${destination.hash}`)
      }
    }

    // Hashed Next.js bundles keep their browser cache policy. Everything else
    // may contain account data, including RSC and generated media responses.
    const immutableAsset = url.pathname.startsWith('/dashboard/_next/static/')
      && ['GET', 'HEAD'].includes(request.method) && response.ok
      && /\bimmutable\b/i.test(response.headers.get('Cache-Control') || '')
    if (!immutableAsset || response.headers.has('Set-Cookie')) {
      privateResponse(response)
    }
    return response
  },
}
