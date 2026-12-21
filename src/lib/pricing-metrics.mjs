export const pricingRows = [
  { key: 'tts', label: 'Text-to-speech' },
  { key: 'stt', label: 'Speech-to-text' },
  { key: 'image', label: 'Image generations' },
  { key: 'image2image', label: 'Image edits' },
  { key: 'video', label: 'Video Generations' },
  { key: 'queue', label: 'Queue Priority' },
  { key: 'support', label: 'Priority support' },
]

export function metricValue(plan, key, catalog) {
  if (key === 'support') return plan.priority_support ? 'Included' : 'Not included'
  if (key === 'queue') {
    const weights = [...new Set(catalog.plans.map(item => item.queue_weight).filter(Number.isFinite))].sort((a, b) => a - b)
    const rank = weights.indexOf(plan.queue_weight)
    return rank < 0 ? '—' : rank === 0 ? 'Standard' : rank === weights.length - 1 && rank > 1 ? 'Highest' : 'Higher'
  }
  const product = plan.products.find(item => item.code === key)
  if (!product) return '—'
  const limit = Math.min(product.fixed_window_limit ?? Infinity, plan.fixed_window_limit ?? Infinity)
  if (!Number.isFinite(limit)) return 'Unlimited'
  if (!(catalog.window_seconds > 0)) return '—'
  return Math.floor(limit * 30 * 86400 / catalog.window_seconds).toLocaleString('en-US') + '*'
}

export function planSubtitle(plan) {
  return ({ starter: 'Your voice toolkit', pro: 'Images and voice, together', pro_new: 'Images and voice, together', creator: 'Your complete AI media toolkit' })[plan.code] || ''
}
