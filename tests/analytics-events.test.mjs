import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutEvents, checkoutTransitionEvents, playgroundCompletion, subscriptionChanges, subscriptionSnapshot } from '../src/shared/analytics-events.ts';

const start = '2026-12-10T00:00:00Z';
const paid = { plan: 'pro', id: 'subscription-1', source: 'paid', status: 'active', starts_at: start, cancelled_at: null, monthly_price_usd: 19 };
const free = { plan: 'free_preview', id: 'free-1', source: 'free', status: 'active', starts_at: start, cancelled_at: null };

test('trial starts only after provider-confirmed trial activation; pending, failed and free offers never convert', () => {
  for (const status of ['pending', 'failed', 'inactive']) assert.deepEqual(checkoutEvents({ status }, paid), []);
  assert.deepEqual(checkoutEvents({ status: 'confirmed', offer_redemption: true }, paid), []);
  assert.deepEqual(checkoutEvents({ status: 'trial_active', trial_ends_at: '2026-12-17T00:00:00Z' }, free), []);
  const events = checkoutEvents({ status: 'trial_active', trial_ends_at: '2026-12-17T00:00:00Z' }, paid);
  assert.deepEqual(events.map(item => item.event), ['Subscription Started', 'Trial Started']);
  assert.deepEqual(events[1].properties, { plan: 'pro', trial_days: 7, trial_start_date: start, credit_card_required: true });
  assert.deepEqual(checkoutEvents({ status: 'confirmed' }, paid).map(item => item.event), ['Subscription Started']);
  assert.equal(checkoutEvents({ status: 'trial_active', trial_ends_at: 'invalid' }, paid).length, 1);
});

test('initial subscription load is a baseline; real changes distinguish start, upgrade, cancellation and expiry', () => {
  assert.deepEqual(subscriptionChanges(null, paid), []);
  assert.deepEqual(subscriptionChanges(paid, paid), []);
  assert.deepEqual(subscriptionChanges(free, paid).map(item => item.event), ['Subscription Started']);
  const creator = { ...paid, plan: 'creator', id: 'subscription-2', monthly_price_usd: 49 };
  assert.deepEqual(subscriptionChanges(paid, creator), [{ event: 'Subscription Upgraded', properties: {
    from_plan: 'pro', to_plan: 'creator', effective_date: start, monthly_price_usd: 49,
  } }]);
  assert.deepEqual(subscriptionChanges(creator, paid), []);
  assert.deepEqual(subscriptionChanges(paid, { ...paid, plan: 'custom-plan' }), []);
  assert.deepEqual(subscriptionChanges(paid, { ...paid, status: 'expired' }), []);
  assert.deepEqual(subscriptionChanges(paid, { ...free, id: null, status: null }), []);
  const cancellation = { ...paid, plan: 'free', status: 'cancelled', cancelled_at: '2026-12-11T00:00:00Z' };
  assert.deepEqual(subscriptionChanges(paid, cancellation), [{ event: 'Subscription Canceled', properties: {
    plan_at_cancellation: 'pro', cancellation_date: cancellation.cancelled_at,
  } }]);
  assert.deepEqual(subscriptionChanges(cancellation, cancellation), []);
});

test('subscription metadata retains only reporting fields and omits custom/foreign-currency monthly prices', () => {
  const user = { userId: 'user-1', email: 'private@example.com', name: 'Private', plan: 'pro',
    subscription: { ...paid, provider_subscription_id: 'billing-secret' },
    plan_details: { currency: 'USD', billing_interval: 'month', price_minor: 1900 } };
  const snapshot = subscriptionSnapshot(user);
  assert.equal(snapshot.monthly_price_usd, 19);
  assert.doesNotMatch(JSON.stringify(snapshot), /private|billing-secret|email|userId/i);
  assert.equal(subscriptionSnapshot({ ...user, plan_details: { ...user.plan_details, currency: 'INR' } }).monthly_price_usd, undefined);
});

test('checkout confirmation merges transitions once and does not recast an upgrade as a new subscription on reload', () => {
  const creator = { ...paid, plan: 'creator', id: 'subscription-2' };
  assert.deepEqual(checkoutTransitionEvents(paid, creator, { status: 'confirmed' }).map(item => item.event), ['Subscription Upgraded']);
  assert.deepEqual(checkoutTransitionEvents(creator, creator, { status: 'confirmed' }), []);
  assert.deepEqual(checkoutTransitionEvents(free, paid, { status: 'confirmed' }).map(item => item.event), ['Subscription Started']);
  assert.deepEqual(checkoutTransitionEvents(free, paid, { status: 'pending' }), []);
  assert.deepEqual(checkoutTransitionEvents(free, paid, { status: 'confirmed', offer_redemption: true }), []);
});

test('playground success requires usable output, keeps actual counts, and omits unavailable measurements', () => {
  assert.deepEqual(playgroundCompletion('image', false), []);
  assert.deepEqual(playgroundCompletion('unsupported', true), []);
  assert.deepEqual(playgroundCompletion('stt', false), []);
  assert.equal(playgroundCompletion('stt', true)[0].properties.job_modality, 'stt');
  const events = playgroundCompletion('image2image', true, undefined, 2);
  assert.deepEqual(events.map(item => item.event), ['Async Job Succeeded', 'Usage Event Recorded']);
  assert.equal(events[0].properties.job_modality, 'image_edit');
  assert.equal(events[0].properties.output_asset_count, 2);
  assert.equal(events[1].properties.assets_shipped_count, 2);
  assert.equal(events[1].properties.usage_source, 'dashboard');
  assert.equal('job_latency_seconds' in events[0].properties, false);
  const legacy = playgroundCompletion('video', true);
  assert.equal('output_asset_count' in legacy[0].properties, false);
  assert.equal('assets_shipped_count' in legacy[1].properties, false);
});
