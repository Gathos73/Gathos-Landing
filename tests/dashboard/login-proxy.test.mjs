import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../../app/(dashboard)/dashboard/api/[...path]/route.ts', import.meta.url), 'utf8');
const modules = {
  '@/dashboard/lib/client-address': 'export function signClientAddress() {}',
  '@/dashboard/lib/cookie-names': 'export const cookieName = (name) => name',
  '@/dashboard/lib/server-user': 'export const getBackendUrl = () => "http://backend.test"',
  '@/dashboard/lib/server-account-cache': 'export const accountCache = { invalidate() {} }',
  '@/dashboard/lib/asset-download': 'export const resolveAssetDownload = async (response) => response',
};
let compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
for (const [name, code] of Object.entries(modules)) {
  compiled = compiled.replaceAll(JSON.stringify(name), JSON.stringify(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`));
}
const route = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

function request(method, origin = 'http://dashboard.test') {
  const req = new Request('http://dashboard.test/api/otp/forgot-password', {
    method,
    headers: { origin, 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify({ email: 'user@example.test', newPassword: 'test-new-password', verification_token: 'verified-proof' }) } : {}),
  });
  req.nextUrl = new URL(req.url);
  req.cookies = { get() {} };
  return req;
}
const context = { params: Promise.resolve({ path: ['otp', 'forgot-password'] }) };

test('transcription submission forwards session, key context, and idempotency to the catalog API', async (t) => {
  const body = {
    product_code: 'stt', api_key_id: 'selected-stt-key',
    input_payload: { audio_url: 'https://example.test/audio.wav', timestamps: true, formats: ['srt'] },
  };
  const req = new Request('http://dashboard.test/dashboard/api/generations', {
    method: 'POST', headers: {
      origin: 'http://dashboard.test', 'content-type': 'application/json',
      cookie: 'gathos_session=fixture-session', 'idempotency-key': 'transcription-request',
    }, body: JSON.stringify(body),
  });
  req.nextUrl = new URL(req.url);
  req.cookies = { get: () => ({ value: 'fixture-session' }) };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'http://backend.test/api/generations');
    assert.equal(options.headers.get('cookie'), 'gathos_session=fixture-session');
    assert.equal(options.headers.get('idempotency-key'), 'transcription-request');
    assert.deepEqual(JSON.parse(new TextDecoder().decode(options.body)), body);
    return Response.json({ generation_id: 'queued-transcription', status: 'queued' }, { status: 202 });
  });
  const response = await route.POST(req, { params: Promise.resolve({ path: ['generations'] }) });
  assert.equal(response.status, 202);
  assert.equal((await response.json()).generation_id, 'queued-transcription');
  assert.match(response.headers.get('cache-control'), /private.*no-store/);
});

test('catalog submissions reject cross-origin requests and keep product lists read-only', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('must not forward'); });
  assert.equal((await route.POST(request('POST', 'https://untrusted.test'), {
    params: Promise.resolve({ path: ['generations'] }),
  })).status, 403);
  assert.equal((await route.POST(request('POST'), {
    params: Promise.resolve({ path: ['generations', 'products'] }),
  })).status, 404);
});

test('password recovery forwards the verified reset body through the dashboard proxy', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'http://backend.test/api/otp/forgot-password');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(new TextDecoder().decode(options.body)), {
      email: 'user@example.test', newPassword: 'test-new-password', verification_token: 'verified-proof',
    });
    return Response.json({ ok: true });
  });
  const response = await route.POST(request('POST'), context);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
});

test('password recovery remains POST-only and rejects cross-origin requests', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('must not forward'); });
  assert.equal((await route.GET(request('GET'), context)).status, 404);
  assert.equal((await route.POST(request('POST', 'https://untrusted.test'), context)).status, 403);
});

test('desktop authorization is forwarded only as a same-origin POST with its session cookie', async (t) => {
  const body = { callback_url: 'gathos://auth/callback', state: 'production-test-state-123456', source: 'desktop-mac' };
  const req = new Request('http://dashboard.test/api/auth/desktop-authorize', {
    method: 'POST', headers: { origin: 'http://dashboard.test', 'content-type': 'application/json', cookie: 'gathos_session=session-value' },
    body: ` {\n  "source": "${body.source}",\n  "state": "${body.state}",\n  "callback_url": "${body.callback_url}"\n} `,
  });
  req.nextUrl = new URL(req.url);
  req.cookies = { get: (name) => name === 'gathos_session' ? { value: 'session-value' } : undefined };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, 'http://backend.test/api/auth/desktop-authorize');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(new TextDecoder().decode(options.body)), body);
    assert.equal(options.headers.get('cookie'), 'gathos_session=session-value');
    return Response.json({ ok: true, redirect_url: 'gathos://auth/callback?code=once&state=production-test-state-123456' });
  });
  const context = { params: Promise.resolve({ path: ['auth', 'desktop-authorize'] }) };
  const response = await route.POST(req, context);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).ok, true);
  const getRequest = new Request(req.url, { method: 'GET', headers: { origin: 'http://dashboard.test' } });
  getRequest.nextUrl = new URL(getRequest.url);
  getRequest.cookies = req.cookies;
  assert.equal((await route.GET(getRequest, context)).status, 404);
});

test('desktop authorization rejects unsafe callback bodies before forwarding', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('unsafe desktop body must not be forwarded'); });
  const req = new Request('http://dashboard.test/api/auth/desktop-authorize', {
    method: 'POST', headers: { origin: 'http://dashboard.test', 'content-type': 'application/json' },
    body: JSON.stringify({ callback_url: 'https://evil.test/callback', state: 'production-test-state-123456', source: 'desktop-mac' }),
  });
  req.nextUrl = new URL(req.url);
  req.cookies = { get() {} };
  const context = { params: Promise.resolve({ path: ['auth', 'desktop-authorize'] }) };
  const response = await route.POST(req, context);
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'invalid_desktop_request' });
});

test('desktop authorization rejects duplicate JSON security fields', async (t) => {
  t.mock.method(globalThis, 'fetch', () => { throw new Error('duplicate desktop fields must not be forwarded'); });
  const req = new Request('http://dashboard.test/api/auth/desktop-authorize', {
    method: 'POST', headers: { origin: 'http://dashboard.test', 'content-type': 'application/json' },
    body: '{"callback_url":"gathos://auth/callback","state":"production-test-state-123456","st\\u0061te":"attacker-state-123456","source":"desktop-mac"}',
  });
  req.nextUrl = new URL(req.url);
  req.cookies = { get() {} };
  const response = await route.POST(req, { params: Promise.resolve({ path: ['auth', 'desktop-authorize'] }) });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'invalid_desktop_request' });
});

test('offer inspection is GET-only and payment requires a same-origin POST', async (t) => {
  const token = '12345678-1234-4234-8234-123456789abc.' + 'a'.repeat(64);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(url.pathname, '/api/offers/' + token + (options.method === 'POST' ? '/checkout' : ''));
    return Response.json({ ok: true });
  });
  const inspect = { params: Promise.resolve({ path: ['offers', token] }) };
  const pay = { params: Promise.resolve({ path: ['offers', token, 'checkout'] }) };
  assert.equal((await route.GET(request('GET'), inspect)).status, 200);
  assert.equal((await route.POST(request('POST'), inspect)).status, 404);
  assert.equal((await route.GET(request('GET'), pay)).status, 404);
  assert.equal((await route.POST(request('POST', 'https://evil.test'), pay)).status, 403);
  assert.equal((await route.POST(request('POST'), pay)).status, 200);
  assert.equal(calls, 2);
});

test('campaign unsubscribe requires an explicit same-origin POST', async (t) => {
  const token = '12345678-1234-4234-8234-123456789abc.' + 'b'.repeat(64);
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls++;
    assert.equal(url.pathname, '/api/offers/' + token + '/unsubscribe');
    assert.equal(options.method, 'POST');
    return Response.json({ ok: true });
  });
  const context = { params: Promise.resolve({ path: ['offers', token, 'unsubscribe'] }) };
  assert.equal((await route.GET(request('GET'), context)).status, 404);
  assert.equal((await route.POST(request('POST', 'https://evil.test'), context)).status, 403);
  assert.equal((await route.POST(request('POST'), context)).status, 200);
  assert.equal(calls, 1);
});

test('Vercel previews keep cookies local while production retains shared-domain cookies', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, {
    status: 307,
    headers: [
      ['location', 'https://accounts.google.com/'],
      ['set-cookie', 'state=fixture; Domain=.gathos.com; Path=/; Secure; HttpOnly; SameSite=Lax'],
      ['set-cookie', 'verifier=fixture; Domain=.gathos.com; Path=/; Secure; HttpOnly; SameSite=Lax'],
    ],
  }));
  for (const host of ['preview.vercel.app', 'gathos.com']) {
    const req = new Request(`https://${host}/dashboard/api/auth/google`);
    req.nextUrl = new URL(req.url); req.cookies = { get() {} };
    const response = await route.GET(req, { params: Promise.resolve({ path: ['auth', 'google'] }) });
    assert.equal(response.status, 307);
    const cookies = response.headers.getSetCookie();
    assert.equal(cookies.length, 2);
    for (const cookie of cookies) {
      assert.equal(cookie.includes('Domain='), host === 'gathos.com');
      assert.match(cookie, /Secure; HttpOnly; SameSite=Lax/);
    }
  }
});

test('preview validates the browser before forwarding its canonical backend origin', async (t) => {
  const previous = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = 'preview';
  t.after(() => { if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous; });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls += 1;
    assert.equal(options.headers.get('origin'), 'https://gathos.com');
    return Response.json({ ok: true });
  });
  assert.equal((await route.POST(request('POST', 'https://attacker.example'), context)).status, 403);
  const missingOrigin = request('POST'); missingOrigin.headers.delete('origin');
  assert.equal((await route.POST(missingOrigin, context)).status, 403);
  assert.equal(calls, 0);
  assert.equal((await route.POST(request('POST'), context)).status, 200);
  assert.equal(calls, 1);
});

test('MCP consent and revocation use the session-bound same-origin dashboard proxy', async t => {
  const secret = 'x'.repeat(43);
  const grant = '123e4567-e89b-42d3-a456-426614174000';
  for (const [method, path, body] of [
    ['GET', ['mcp', 'oauth', 'requests', secret], undefined],
    ['POST', ['mcp', 'oauth', 'requests', secret], { approve: true, product_codes: ['image'] }],
    ['GET', ['mcp', 'oauth', 'connections'], undefined],
    ['DELETE', ['mcp', 'oauth', 'connections', grant], undefined],
  ]) {
    const req = new Request(`http://dashboard.test/dashboard/api/${path.join('/')}`, {
      method, headers: { origin: 'http://dashboard.test', cookie: 'gathos_session=fixture-session', 'content-type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    req.nextUrl = new URL(req.url); req.cookies = { get: () => ({ value: 'fixture-session' }) };
    const fetchMock = t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(url.href, `http://backend.test/api/${path.join('/')}`);
      assert.equal(new Headers(options.headers).get('cookie'), 'gathos_session=fixture-session');
      return Response.json({ ok: true });
    });
    assert.equal((await route[method](req, { params: Promise.resolve({ path }) })).status, 200);
    fetchMock.mock.restore();
  }
  for (const method of ['POST', 'DELETE']) {
    const path = method === 'POST' ? ['mcp', 'oauth', 'requests', secret] : ['mcp', 'oauth', 'connections', grant];
    const req = new Request(`http://dashboard.test/dashboard/api/${path.join('/')}`, { method, headers: { origin: 'https://evil.test' } });
    req.nextUrl = new URL(req.url); req.cookies = { get() {} };
    assert.equal((await route[method](req, { params: Promise.resolve({ path }) })).status, 403);
  }
});
