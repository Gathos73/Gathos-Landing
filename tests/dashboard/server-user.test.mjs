import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import ts from 'typescript';
import * as sessionUserRequest from '../../src/dashboard/lib/session-user-request.ts';

const source = await readFile(new URL('../../src/dashboard/lib/server-user.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;

test('dashboard shares usage and renewal hints, and only falls back for a missing route', async (t) => {
  const paths = [];
  let status = 200;
  const user = { userId: 'u1', email: 'user@example.test', name: 'Test', plan: 'pro' };
  const usage = { total: 12 };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const path = new URL(url).pathname;
    paths.push(path);
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.cookie, 'session=test');
    if (path.endsWith('/me')) return Response.json({ user });
    return Response.json({ user, usage }, { status, headers: { 'x-session-refresh': '1' } });
  });
  const read = () => sessionUserRequest.readAccountSnapshot('session', 'test', 'dashboard');
  assert.deepEqual(await read(), { user, usage, refreshOnMount: true });
  status = 401;
  assert.equal(await read(), null);
  status = 403;
  await assert.rejects(read(), /temporarily unavailable/);
  assert.deepEqual(paths, Array(3).fill('/api/auth/dashboard'));
  status = 404;
  assert.deepEqual(await sessionUserRequest.readSessionIdentity('session', 'test'),
    { userId: 'u1', email: user.email, name: 'Test' });
  assert.deepEqual(paths.slice(3), ['/api/auth/identity', '/api/auth/me']);
});

test('layout rechecks a copied signed cookie and fails closed after revocation', async (t) => {
  const previous = process.env.SESSION_SECRET;
  process.env.SESSION_SECRET = 'isolated-test-secret';
  t.after(() => previous === undefined ? delete process.env.SESSION_SECRET : process.env.SESSION_SECRET = previous);
  let allowed = true;
  let validSignature = true;
  let unavailable = false;
  let hasCookie = true;
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls++;
    if (unavailable) throw new Error('backend unavailable');
    return allowed ? Response.json({ user: { userId: 'u1', email: 'test@example.test', name: 'Test' } })
      : Response.json({ error: 'unauthorized' }, { status: 401 });
  });
  const dependencies = {
    './session-user-request': sessionUserRequest, 'server-only': {}, react: { cache: fn => fn },
    'next/headers': { cookies: async () => ({ get: () => hasCookie ? { value: 'same-copied-cookie' } : undefined }) },
    '@/dashboard/lib/redirect': { redirect: () => { throw new Error('redirect'); } },
    '@/dashboard/lib/cookie-names': { cookieName: name => name },
    '@/dashboard/lib/demo-data': { DEMO_USER: {} },
    '@/dashboard/lib/session-token': { verifySession: () => validSignature ? { userId: 'u1', email: 'test@example.test' } : null },
  };
  const loaded = { exports: {} };
  new Function('require', 'module', 'exports', compiled)(id => {
    assert.ok(id in dependencies, id); return dependencies[id];
  }, loaded, loaded.exports);
  assert.equal((await loaded.exports.getSessionUser()).userId, 'u1');
  allowed = false;
  assert.equal(await loaded.exports.getSessionUser(), null);
  assert.equal(calls, 2);
  await assert.rejects(loaded.exports.requireSessionUser(), /redirect/);
  validSignature = false;
  const before = calls;
  assert.equal(await loaded.exports.getSessionUser(), null);
  assert.equal(calls, before, 'invalid/expired local proof never reaches the backend');
  delete process.env.SESSION_SECRET;
  allowed = true;
  assert.equal((await loaded.exports.getSessionUser()).userId, 'u1', 'backend fallback stays supported');
  unavailable = true;
  await assert.rejects(loaded.exports.getSessionUser(), /temporarily unavailable/);
  hasCookie = false;
  assert.equal(await loaded.exports.getSessionUser(), null);
});

test('stream renders a verified account before optional usage, including split UTF-8', async (t) => {
  let source;
  const stream = new ReadableStream({ start(c) { source = c; } });
  const encode = text => new TextEncoder().encode(text);
  t.mock.method(globalThis, 'fetch', async (_, opts) => {
    assert.equal(opts.headers.accept, 'application/x-ndjson');
    return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8' } });
  });
  const user = { userId: 'u1', email: 'test@example.test', name: 'Zoë' };
  const account = encode(JSON.stringify({ user }) + '\n{"usa');
  const cut = account.indexOf(0xc3) + 1;
  source.enqueue(account.slice(0, cut));
  source.enqueue(account.slice(cut));
  const snapshot = await sessionUserRequest.readAccountSnapshot('session', 'test', 'dashboard');
  assert.deepEqual(snapshot.user, user);
  source.enqueue(encode('ge":{"total":12}}\n'));
  source.close();
  assert.deepEqual(await snapshot.pendingUsage, { total: 12 });
});

test('stream never accepts a partial account and tolerates a missing usage record', async t => {
  let body = '{"user":';
  t.mock.method(globalThis, 'fetch', async () =>
    new Response(body, { headers: { 'content-type': 'application/x-ndjson' } }));
  const read = () => sessionUserRequest.readAccountSnapshot('session', 'test', 'dashboard');
  await assert.rejects(read(), /temporarily unavailable/);
  body = '{"user":{"email":"test@example.test","userId":"u"}}\n{"usage":';
  const snapshot = await read();
  assert.equal(snapshot.user.userId, 'u');
  assert.equal(await snapshot.pendingUsage, null);
  body = '{"user":{"email":"test@example.test","userId":"u"}}\n{"usage":{"total":7}}\n';
  assert.deepEqual(await (await read()).pendingUsage, { total: 7 });
});
