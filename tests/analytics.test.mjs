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
async function browser({ required = true, policyFails = false, persistedUserId } = {}) {
  const calls = [];
  let currentUser = persistedUserId;
  let optedOut = false;
  const saved = new Map();
  const sdk = {
    init: (...args) => calls.push(['init', ...args]),
    track: (...args) => calls.push(['track', ...args]),
    people: { set: properties => calls.push(['profile', properties]) },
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
  globalThis.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key), key: i => [...saved.keys()][i], get length() { return saved.size; } };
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
  assert.equal(calls[0][2].ip, true); // Location enrichment is enabled only after permission.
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

test('successful signup identifies then tracks; failed identity lookup still records the confirmed signup', async () => {
  const { analytics: a, calls } = await browser({ required: false });
  await a.trackEmailSignup(async () => 'user-1');
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'track']);
  assert.equal(calls[2][1], 'Account Created');
  assert.equal(calls[2][2].signup_method, 'email');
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
  assert.equal(calls.length, count + 1);
  assert.equal(calls.at(-1)[1], 'Account Created');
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

test('lifecycle delivery deduplicates polls and clears consented metadata on decline', async () => {
  const { analytics: a, calls, saved } = await browser({ required: false });
  const item = { event: 'Usage Event Recorded', properties: { job_modality: 'image_generate', usage_source: 'dashboard', event_time: '2026-12-10T00:00:00Z' } };
  await Promise.all([a.trackLifecycle('user-1', item, 'job-1'), a.trackLifecycle('user-1', item, 'job-1')]);
  assert.equal(calls.filter(c => c[0] === 'track').length, 1);
  assert.equal(calls.at(-1)[2].$insert_id, 'user-1:usage_event_recorded:job-1');
  await a.trackLifecycle('user-1', item, 'job-1');
  assert.equal(calls.filter(c => c[0] === 'track').length, 1);
  saved.set('gathos:analytics-subscription:user-1', '{}');
  a.choosePreference('decline');
  assert.ok(![...saved.keys()].some(key => key.startsWith('gathos:analytics-')));
  await a.trackLifecycle('user-1', item, 'job-2');
  assert.equal(calls.filter(c => c[0] === 'track').length, 1);
});

test('logged-in events include an explicit stable account ID and guests never inherit it after logout', async () => {
  const { analytics: a, calls } = await browser({ required: false });
  await a.track('Page Viewed', { referred: false });
  assert.equal(calls.at(-1)[2].logged_in, false);
  assert.equal('user_id' in calls.at(-1)[2], false);
  await a.syncIdentity('user-7');
  window.location.pathname = '/dashboard/plans/creator';
  await a.track('Plan Summary Viewed', { plan: 'creator', plan_name: 'Creator', priority: false,
    coupon_applied: true, coupon_code: 'GATHOS50', price_minor: 4900, currency: 'USD', billing_interval: 'month', plan_summary_visit_id: 'visit-1' });
  assert.equal(calls.at(-1)[2].user_id, 'user-7');
  assert.equal(calls.at(-1)[2].logged_in, true);
  assert.equal(calls.at(-1)[2].page, '/dashboard/plans/:plan');
  assert.equal(calls.at(-1)[3].transport, 'sendBeacon');
  assert.doesNotMatch(JSON.stringify(calls.at(-1)[2]), /email|name.*Private|password/);
  await a.syncIdentity(null);
  await a.track('Page Viewed', { referred: false });
  assert.equal(calls.at(-1)[2].logged_in, false);
  assert.equal('user_id' in calls.at(-1)[2], false);
});

test('Title Case lifecycle names retain existing deduplication keys to avoid replaying old conversions', async () => {
  const { analytics: a, calls, saved } = await browser({ required: false });
  saved.set('gathos:analytics-events:user-1', JSON.stringify(['account_created:user-1']));
  await a.trackLifecycle('user-1', { event: 'Account Created', properties: { signup_method: 'email' } }, 'user-1');
  assert.equal(calls.filter(c => c[0] === 'track').length, 0);
});

test('Name and Email enrich only identified consented profiles, with deduplicated updates', async () => {
  const { analytics: a, calls } = await browser();
  const profile = { name: ' Test User ', email: ' test@example.com ', password: 'must-never-leak' };
  await a.syncIdentity('user-1', profile);
  assert.deepEqual(calls, []);
  a.choosePreference('allow');
  await a.syncIdentity('user-1', profile);
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'profile']);
  assert.deepEqual(calls.at(-1), ['profile', { $name: 'Test User', $email: 'test@example.com' }]);
  await a.syncIdentity('user-1', profile);
  assert.equal(calls.filter(c => c[0] === 'profile').length, 1);
  await a.syncIdentity('user-1', { name: 'Updated Name', email: 'test@example.com' });
  assert.equal(calls.filter(c => c[0] === 'profile').length, 2);
  await a.track('Page Viewed', { referred: false });
  assert.equal(calls.at(-1)[2].user_id, 'user-1');
  assert.equal('email' in calls.at(-1)[2], false);
  assert.equal('$email' in calls.at(-1)[2], false);
  await a.syncIdentity(null, profile);
  await a.syncIdentity(undefined, profile);
  assert.equal(calls.filter(c => c[0] === 'profile').length, 2);
  a.choosePreference('decline');
  await a.syncIdentity('user-1', profile);
  assert.equal(calls.filter(c => c[0] === 'profile').length, 2);
});

test('verified signup profiles are attached after identify and before Account Created', async () => {
  const { analytics: a, calls } = await browser({ required: false });
  await a.trackEmailSignup(async () => ({ userId: 'user-1', name: 'Signup User', email: 'signup@example.com' }));
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'profile', 'track']);
  assert.equal(calls.at(-1)[1], 'Account Created');
  assert.equal(calls.at(-1)[2].user_id, 'user-1');
});

test('restored browser identity is identified once per SDK boot so profile updates are not left queued', async () => {
  const { analytics: a, calls } = await browser({ required: false, persistedUserId: 'returning-user' });
  await a.syncIdentity('returning-user', { name: 'Returning User', email: 'returning@example.com' });
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'profile']);
  await a.syncIdentity('returning-user', { name: 'Returning User', email: 'returning@example.com' });
  assert.deepEqual(calls.map(c => c[0]), ['init', 'identify', 'profile']);
});
