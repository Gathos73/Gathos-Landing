import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlanSummarySession } from '../src/shared/plan-summary-session.ts';

const plan = { plan: 'creator', plan_name: 'Creator', priority: false, coupon_applied: true,
  coupon_code: 'GATHOS50', price_minor: 4900, discounted_price_minor: 2450, currency: 'USD', billing_interval: 'month' };

test('plan summary view is emitted once per visit with validated offer details', () => {
  const events = [];
  const session = createPlanSummarySession('visit-1', plan, event => events.push(event), () => 1000);
  session.start();
  session.start();
  assert.deepEqual(events, [{ event: 'Plan Summary Viewed', properties: { ...plan, plan_summary_visit_id: 'visit-1' } }]);
});

test('Continue records the final choice and suppresses subsequent navigation/unload abandonment', () => {
  const events = [];
  let now = 1000;
  const session = createPlanSummarySession('visit-1', plan, event => events.push(event), () => now);
  session.start();
  session.update({ plan: 'creator', plan_name: 'Creator', priority: true, coupon_applied: false,
    price_minor: 6900, currency: 'USD', billing_interval: 'month' });
  now = 12500;
  session.continue();
  session.continue();
  session.abandon('navigation');
  session.abandon('page_exit');
  assert.deepEqual(events.map(event => event.event), ['Plan Summary Viewed', 'Plan Summary Continue Clicked']);
  const result = events[1].properties;
  assert.equal(result.duration_seconds, 12);
  assert.equal(result.priority, true);
  assert.equal(result.coupon_applied, false);
  assert.equal('coupon_code' in result, false);
  assert.equal('discounted_price_minor' in result, false);
  assert.equal(session.outcome, 'continued');
});

test('leaving or timing out without Continue records a single abandonment with a correlatable visit ID', () => {
  for (const reason of ['navigation', 'page_exit', 'inactivity']) {
    const events = [];
    let now = 1000;
    const session = createPlanSummarySession(`visit-${reason}`, plan, event => events.push(event), () => now);
    session.start();
    now += 30000;
    session.abandon(reason);
    session.abandon(reason);
    session.continue();
    assert.equal(events.length, 2);
    assert.equal(events[1].event, 'Plan Summary Abandoned');
    assert.equal(events[1].properties.exit_reason, reason);
    assert.equal(events[1].properties.duration_seconds, 30);
    assert.equal(events[1].properties.plan_summary_visit_id, events[0].properties.plan_summary_visit_id);
  }
});

test('revoked consent discards a visit without inventing continuation or abandonment', () => {
  const events = [];
  const session = createPlanSummarySession('visit-1', plan, event => events.push(event));
  session.start();
  session.discard();
  session.abandon('page_exit');
  session.continue();
  assert.deepEqual(events.map(event => event.event), ['Plan Summary Viewed']);
  const empty = createPlanSummarySession('never-consented', plan, event => events.push(event));
  empty.discard();
  empty.start();
  assert.equal(events.length, 1);
});
