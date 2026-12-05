import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../cloudflare/dashboard-worker.mjs'

const publicUrl = 'https://gathos.com'
const upstreamUrl = 'https://gathos-dashboard.vercel.app'

test('dashboard root queries, nested routes and escaped paths go directly to the dashboard', async (t) => {
  for (const path of ['/dashboard?tab=docs&ref=PARTNER', '/dashboard/login?returnTo=%2Fdesktop-login%3Fresume%3D1', '/dashboard/api/files/a%2Fb?x=1&x=2']) {
    t.mock.method(globalThis, 'fetch', async (request, options) => {
      assert.equal(request.url, upstreamUrl + path)
      assert.equal(request.headers.get('host'), 'gathos-dashboard.vercel.app')
      assert.equal(request.headers.get('x-forwarded-host'), 'gathos.com')
      assert.equal(request.headers.get('x-forwarded-proto'), 'https')
      assert.equal(options.redirect, 'manual')
      assert.equal(options.cache, 'no-store')
      return new Response('dashboard')
    })
    assert.equal(await (await worker.fetch(new Request(publicUrl + path))).text(), 'dashboard')
  }
})

test('landing, affiliate and similarly named paths keep the existing origin', async (t) => {
  for (const path of ['/', '/blog/article', '/affiliate', '/dashboard-tools', '/dashboarding', '/Dashboard']) {
    const incoming = new Request(publicUrl + path)
    const original = new Response('landing')
    t.mock.method(globalThis, 'fetch', async (request) => {
      assert.equal(request, incoming)
      return original
    })
    assert.equal(await worker.fetch(incoming), original)
  }
})

test('uploads, cookies, authorization, origin, and Next RSC headers survive forwarding', async (t) => {
  const bytes = new Uint8Array([0, 1, 2, 255])
  t.mock.method(globalThis, 'fetch', async (request) => {
    assert.equal(request.method, 'POST')
    assert.deepEqual(new Uint8Array(await request.arrayBuffer()), bytes)
    for (const [name, value] of Object.entries(headers)) {
      if (name !== 'x-forwarded-host') assert.equal(request.headers.get(name), value)
    }
    assert.equal(request.headers.get('x-forwarded-host'), 'gathos.com')
    return new Response(null, { status: 204 })
  })
  const headers = {
    'content-type': 'application/octet-stream', cookie: 'gathos_session=session',
    authorization: 'Bearer example', origin: publicUrl, rsc: '1',
    'next-router-state-tree': 'encoded-tree', 'next-action': 'action-id',
    'x-forwarded-host': 'untrusted.example',
  }
  const response = await worker.fetch(new Request(publicUrl + '/dashboard/api/voices/upload', { method: 'POST', body: bytes, headers }))
  assert.equal(response.status, 204)
})

test('redirects stay on the public domain and external OAuth redirects are never followed', async (t) => {
  for (const [location, expected] of [
    ['/dashboard/login?error=expired', publicUrl + '/dashboard/login?error=expired'],
    [upstreamUrl + '/dashboard/checkout?plan=pro#summary', publicUrl + '/dashboard/checkout?plan=pro#summary'],
    ['https://provider.example/authorize?state=opaque', 'https://provider.example/authorize?state=opaque'],
    ['gathos://auth/callback?code=one-time', 'gathos://auth/callback?code=one-time'],
  ]) {
    let calls = 0
    t.mock.method(globalThis, 'fetch', async (_request, options) => {
      calls++
      assert.equal(options.redirect, 'manual')
      return new Response(null, { status: 307, headers: { location } })
    })
    const response = await worker.fetch(new Request(publicUrl + '/dashboard/api/auth/google'))
    assert.equal(response.status, 307)
    assert.equal(response.headers.get('location'), expected)
    assert.equal(calls, 1)
  }
})

test('distinct session cookies, RSC Vary and download headers remain intact', async (t) => {
  const headers = new Headers({ vary: 'RSC, Next-Router-State-Tree', 'content-disposition': 'attachment; filename=output.png' })
  headers.append('set-cookie', 'gathos_session=token; Domain=.gathos.com; Path=/; HttpOnly; Secure')
  headers.append('set-cookie', 'gathos_ref=PARTNER; Domain=.gathos.com; Path=/; HttpOnly; Secure')
  t.mock.method(globalThis, 'fetch', async () => new Response('file', { headers }))
  const response = await worker.fetch(new Request(publicUrl + '/dashboard/api/assets/id/download'))
  assert.deepEqual(response.headers.getSetCookie(), headers.getSetCookie())
  assert.equal(response.headers.get('vary'), headers.get('vary'))
  assert.equal(response.headers.get('content-disposition'), headers.get('content-disposition'))
})

test('SSE reaches the caller before the upstream stream finishes', { timeout: 1000 }, async (t) => {
  let source
  const stream = new ReadableStream({ start(controller) { source = controller } })
  t.mock.method(globalThis, 'fetch', async () => new Response(stream, { headers: { 'content-type': 'text/event-stream' } }))
  const response = await worker.fetch(new Request(publicUrl + '/dashboard/api/generations/id/events'))
  assert.equal(response.headers.get('content-type'), 'text/event-stream')
  const reader = response.body.getReader()
  source.enqueue(new TextEncoder().encode('data: running\n\n'))
  assert.equal(new TextDecoder().decode((await reader.read()).value), 'data: running\n\n')
  source.enqueue(new TextEncoder().encode('data: complete\n\n'))
  source.close()
  assert.equal(new TextDecoder().decode((await reader.read()).value), 'data: complete\n\n')
  assert.equal((await reader.read()).done, true)
})

test('personalized responses and errors override upstream shared-cache policies', async (t) => {
  for (const path of ['/dashboard', '/dashboard/api/auth/me', '/dashboard/voices?_rsc=abc']) {
    t.mock.method(globalThis, 'fetch', async () => new Response('private', { headers: { 'cache-control': 'public, max-age=3600', 'cdn-cache-control': 'public', 'cloudflare-cdn-cache-control': 'public' } }))
    const response = await worker.fetch(new Request(publicUrl + path))
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    assert.equal(response.headers.get('cdn-cache-control'), 'no-store')
    assert.equal(response.headers.get('cloudflare-cdn-cache-control'), 'no-store')
  }
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('network error with private details') })
  const error = await worker.fetch(new Request(publicUrl + '/dashboard'))
  assert.equal(error.status, 502)
  assert.equal(error.headers.get('cache-control'), 'private, no-store')
  assert.doesNotMatch(await error.text(), /private details/)
})

test('hashed bundles retain browser caching, but asset errors and cookies never do', async (t) => {
  for (const [status, cookie] of [[200, false], [404, false], [200, true]]) {
    const headers = { 'cache-control': 'public, max-age=31536000, immutable', ...(cookie ? { 'set-cookie': 'session=value' } : {}) }
    t.mock.method(globalThis, 'fetch', async () => new Response('bundle', { status, headers }))
    const response = await worker.fetch(new Request(publicUrl + '/dashboard/_next/static/chunk.js'))
    assert.equal(response.headers.get('cache-control'), status === 200 && !cookie ? headers['cache-control'] : 'private, no-store')
  }
})
