import test from 'node:test'
import assert from 'node:assert/strict'
import { metricValue, pricingRows } from '../src/lib/pricing-metrics.mjs'
const plan = { queue_weight: 1, priority_support: false, fixed_window_limit: 100, products: [{ code: 'tts', fixed_window_limit: 70 }] }
const catalog = { window_seconds: 14400, plans: [plan, { ...plan }, { ...plan }] }
test('monthly projections honor product and shared caps, without a cadence suffix', () => {
  assert.equal(metricValue(plan, 'tts', catalog), '12,600*')
  assert.equal(metricValue({ ...plan, fixed_window_limit: 10 }, 'tts', catalog), '1,800*')
  assert.equal(metricValue(plan, 'video', catalog), '—')
})
test('support and queue priority follow configured entitlements rather than marketing text', () => {
  assert.equal(metricValue(plan, 'support', catalog), 'Not included')
  assert.equal(metricValue({ ...plan, priority_support: true }, 'support', catalog), 'Included')
  assert.equal(metricValue(plan, 'queue', catalog), 'Standard')
  const ranked = { ...catalog, plans: [plan, { ...plan, queue_weight: 2 }, { ...plan, queue_weight: 3 }] }
  assert.equal(metricValue(ranked.plans[2], 'queue', ranked), 'Highest')
})
test('comparison follows the requested product order', () => {
  assert.deepEqual(pricingRows.map(row => row.key), ['tts', 'stt', 'image', 'image2image', 'video', 'queue', 'support'])
})
