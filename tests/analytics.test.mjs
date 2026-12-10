import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { test } from 'node:test';
import { requiresAnalyticsConsent, analyticsConsentPolicy } from '../src/shared/analytics-policy.ts';

test('regional consent fails closed and distinguishes California from other US states', () => {
  for (const country of ['DE', 'FR', 'IE', 'IS', 'NO', 'LI', 'GB', 'CH']) {
    assert.equal(requiresAnalyticsConsent(country), true, country);
  }
  for (const country of [undefined, '', 'unknown', 'ZZ', 'AA', 'EU']) {
    assert.equal(requiresAnalyticsConsent(country), true);
  }
  for (const state of [undefined, '', 'CA', 'US-CA', 'xx', 'California']) {
    assert.equal(requiresAnalyticsConsent('US', state), true);
  }
  for (const [country, state] of [['IN'], ['JP'], ['AU'], ['US', 'NY'], ['us', 'us-tx']]) {
    assert.equal(requiresAnalyticsConsent(country, state), false);
  }
});

test('uses Vercel location or explicitly trusted VPS headers; never assumes hosting geography', () => {
  const headers = new Headers({ 'x-vercel-ip-country': 'IN', 'x-geo-country': 'US', 'x-geo-state': 'CA' });
  assert.deepEqual(analyticsConsentPolicy(headers, {}), { requires_consent: true });
  assert.deepEqual(analyticsConsentPolicy(headers, { VERCEL: '1' }), { requires_consent: false });
  assert.deepEqual(analyticsConsentPolicy(headers, {
    ANALYTICS_GEO_COUNTRY_HEADER: 'x-geo-country', ANALYTICS_GEO_REGION_HEADER: 'x-geo-state',
  }), { requires_consent: true });
  headers.set('x-geo-state', 'NY');
  assert.deepEqual(analyticsConsentPolicy(headers, {
    ANALYTICS_GEO_COUNTRY_HEADER: 'x-geo-country', ANALYTICS_GEO_REGION_HEADER: 'x-geo-state',
  }), { requires_consent: false });
});

// Exercise the real tracking module with browser and SDK boundaries replaced.
// No network requests or real Mixpanel events are sent by these tests.
let fixtureNumber = 0;
async function browser({ required = true, policyFails = false } = {}) {
  const calls = [];
  let currentUser;
  let optedOut = false;
  const saved = new Map();
  const sdk = {
    init: (...args) => calls.push(['init', ...args]),
    track: (...args) => calls.push(['track', ...args]),
    identify: id => { currentUser = id; calls.push(['identify', id]); },
    reset: () => { currentUser = undefined; calls.push(['reset']); },
    get_property: () => currentUser,
    has_opted_out_tracking: () => optedOut,
    opt_out_tracking: options => { optedOut = true; calls.push(['opt_out', options]); },
    opt_in_tracking: () => { optedOut = false; calls.push(['opt_in']); },
  };
  globalThis.__analyticsTestSDK = sdk;
  const target = new EventTarget();
  globalThis.window = Object.assign(target, { location: { pathname: '/' } });
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { doNotTrack: '0' } });
  globalThis.document = { cookie: '' };
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
  globalThis.fetch = async () => {
    if (policyFails) throw new Error('Offline');
    return Response.json({ requires_consent: required });
  };
  process.env.NEXT_PUBLIC_MIXPANEL_TOKEN = 'test-token';
  process.env.NEXT_PUBLIC_MIXPANEL_REGION = 'US';
  const source = await readFile(new URL('../src/shared/analytics.ts', import.meta.url), 'utf8');
  const fakeSdk = `data:text/javascript,export default globalThis.__analyticsTestSDK#${fixtureNumber}`;
  const compiled = stripTypeScriptTypes(source).replace('"mixpanel-browser/dist/mixpanel-core.cjs.js"', JSON.stringify(fakeSdk));
  const analytics = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}#${fixtureNumber++}`);
  await analytics.resolveConsentPolicy();
  return { analytics, calls, saved };
}

test('no initialization or identity before consent; decline and privacy signals override automatic tracking', async () => {
  const { analytics: a, calls } = await browser();
  await a.track('Page Viewed', { referred: false });
  await a.syncIdentity('user-1');
  assert.equal(a.preference(), 'undecided');
  assert.deepEqual(calls, []);
  a.choosePreference('allow');
  await a.track('Page Viewed', { referred: false });
  assert.equal(calls[0][0], 'init');
  assert.equal(calls[0][2].autocapture, false);
  assert.equal(calls[0][2].ip, false);
  a.choosePreference('decline');
  const count = calls.length;
  await a.track('Page Viewed', { referred: false });
  assert.equal(calls.length, count);
  assert.equal(calls.at(-1)[0], 'opt_out');
  a.choosePreference('allow');
  navigator.globalPrivacyControl = true;
  await a.track('Page Viewed', { referred: false });
  assert.equal(a.preference(), 'disabled');
  assert.equal(calls.length, count);

  const automatic = await browser({ required: false });
  assert.equal(automatic.analytics.preference(), 'allow');
  navigator.doNotTrack = '1';
  await automatic.analytics.track('Page Viewed', { referred: false });
  assert.deepEqual(automatic.calls, []);
  navigator.doNotTrack = '0';
  document.cookie = 'ga-optout=1';
  assert.equal(automatic.analytics.preference(), 'disabled');
});

test('failed location resolution requires opt-in and does not queue pre-consent events', async () => {
  const { analytics: a, calls } = await browser({ policyFails: true });
  await a.track('Signup CTA Clicked');
  a.choosePreference('allow');
  await a.track('Gallery Expanded');
  assert.deepEqual(calls.filter(c => c[0] === 'track').map(c => c[1]), ['Gallery Expanded']);
});

test('signup identifies first; logout/account switching reset; checkout uses immediate beacon', async () => {
  const { analytics: a, calls } = await browser({ required: false });
  await a.trackEmailSignup(async () => 'user-1');
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'track']);
  assert.equal(calls[2][1], 'Email Signup Completed');
  assert.equal(calls[2][2].sign_up_method, 'email');
  await a.syncIdentity('user-2');
  assert.deepEqual(calls.slice(-2).map(c => c[0]), ['reset', 'identify']);
  await a.syncIdentity(null);
  assert.equal(calls.at(-1)[0], 'reset');
  window.location.pathname = '/dashboard/checkout';
  await a.track('Checkout Opened', { plan: 'creator', priority: false });
  assert.deepEqual(calls.at(-1)[3], { send_immediately: true, transport: 'sendBeacon' });
  assert.equal(calls.at(-1)[2].surface, 'dashboard');
  const count = calls.length;
  await a.trackEmailSignup(async () => { throw new Error('Session unavailable'); });
  assert.equal(calls.length, count);
});

test('withdrawal while signup identity is pending discards that conversion; route normalization omits secrets', async () => {
  const { analytics: a, calls } = await browser({ required: false });
  let resolve;
  const pending = a.trackEmailSignup(() => new Promise(r => { resolve = r; }));
  a.choosePreference('decline');
  a.choosePreference('allow');
  resolve('user-1');
  await pending;
  assert.deepEqual(calls, []);
  assert.equal(a.pageName('/dashboard/generations/private-id?token=secret'), '/dashboard/generations/:id');
  assert.equal(a.pageName('/preview/private-id'), null);
  assert.equal(a.pageName('/dashboard/redeem/secret'), null);
});
