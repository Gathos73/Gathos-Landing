import { track } from '../shared/analytics'
import { DASHBOARD_URL } from '../lib/urls.js'
import { publicFetch } from '../lib/public-api.js'
import { useEffect, useState } from 'react'
import { loadPublicPlans } from '../lib/plan-catalog.js'
import { Action } from '../discovery/Showcase'
import { signup } from '../discovery/catalog'
import Button from './Button'
import { pricingRows, metricValue, planSubtitle } from '../lib/pricing-metrics.mjs'
import { Check, X } from 'lucide-react'
import './pricing.css'


function BusinessCard() {
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '', website: '' })
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  // Autofill tools can insert extra DOM beside the email input before hydration.
  useEffect(() => { setShowForm(true) }, [])

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const onSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const res = await publicFetch('/api/contact/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || data.ok !== true) { setStatus('error'); setError(data.error || 'Could not send.'); return }
      setStatus('sent')
      setForm({ name: '', email: '', company: '', message: '', website: '' })
    } catch {
      setStatus('error')
      setError('Network error. Email support@gathos.com directly.')
    }
  }

  const input = "w-full h-10 px-3 rounded-lg bg-cream border-2 border-black/20 text-[0.88rem] text-black placeholder:text-warm-silver focus:outline-none focus:border-black/70 transition-colors"

  return (
    <div className="relative h-full rounded-[28px] bg-white border-2 border-black/90 p-8 flex flex-col">
      <div className="mb-6">
        <div className="inline-block px-2.5 py-1 rounded text-[0.62rem] font-bold uppercase tracking-[0.12em] bg-slushie-500/20 text-slushie-800 mb-4">
          Enterprise
        </div>
        <h3 className="text-2xl font-semibold tracking-[-0.02em] text-black">For Businesses</h3>
        <p className="text-sm text-warm-silver mt-1">Volume, white-label, on-prem, SLA</p>
      </div>

      <p className="text-[0.93rem] text-warm-charcoal leading-[1.6] mb-6">
        Higher rate limits, dedicated support, white-label APIs, private-cloud or on-prem deployment,
        and volume pricing. For teams embedding Gathos into their product.
      </p>

      <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-2 mb-7">
        {['Custom rate limits & SLAs','White-label API + skills','Private-cloud / on-prem','Dedicated Slack channel','Volume & annual pricing','Security review & DPA'].map((f) => (
          <li key={f} className="flex items-start gap-2 text-[0.85rem] text-warm-charcoal">
            <svg className="flex-shrink-0 mt-0.5 text-matcha-600" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            {f}
          </li>
        ))}
      </ul>

      {status === 'sent' ? (
        <div className="p-6 rounded-xl bg-matcha-300/30 border border-matcha-600/30 text-center mt-auto">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#078a52" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-2"><polyline points="20 6 9 17 4 12" /></svg>
          <p className="text-matcha-800 font-semibold mb-1">Message sent</p>
          <p className="text-sm text-warm-charcoal">We'll reply within 24 hours.</p>
        </div>
      ) : showForm ? (
        <form onSubmit={onSubmit} className="space-y-3 mt-auto">
          <input type="text" name="website" value={form.website} onChange={onChange} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', opacity: 0, pointerEvents: 'none' }} />
          <div className="grid sm:grid-cols-2 gap-3">
            <input type="text" name="name" value={form.name} onChange={onChange} required placeholder="Your name" className={input} />
            <input type="email" name="email" value={form.email} onChange={onChange} required placeholder="Work email" className={input} />
          </div>
          <input type="text" name="company" value={form.company} onChange={onChange} placeholder="Company (optional)" className={input} />
          <textarea name="message" value={form.message} onChange={onChange} required rows={3} placeholder="Use case, volume, timeline." className={`${input} h-auto py-2.5 resize-none`} />
          {status === 'error' && error && <p className="text-xs text-pomegranate-400 px-1">{error}</p>}
          <Button type="submit" disabled={status === 'sending'} className="w-full">
            {status === 'sending' ? 'Sending…' : 'Send enquiry'}
          </Button>
        </form>
      ) : (
        <p className="mt-auto text-sm">For business enquiries, email <a className="underline" href="mailto:support@gathos.com">support@gathos.com</a>.</p>
      )}
    </div>
  )
}

function PlanCard({ plan }) {
  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: plan.currency, trailingZeroDisplay: 'stripIfInteger' })
  const price = plan.display_price_label || formatter.format(
    plan.price_minor / 10 ** (formatter.resolvedOptions().maximumFractionDigits ?? 2),
  )
  const cadence = plan.billing_label || ({ none: 'one-time payment', month: 'per month', quarter: 'per quarter', year: 'per year' }[plan.billing_interval] || plan.billing_interval)
  return <article className={`pricing-card pricing-card-${plan.code}${plan.code === 'creator' ? ' pricing-card-featured' : ''}`}>
    <h3>{plan.display_name}</h3>
    <p className="pricing-subtitle">{planSubtitle(plan)}</p>
    <p className="pricing-price">{price} <span>{cadence}</span></p>
    <Action href={DASHBOARD_URL + '/plans/' + encodeURIComponent(plan.code)} onClick={() => track('Plan Selected', { plan: plan.code })}>Choose {plan.display_name}</Action>
  </article>
}

function PlanMetric({ plan, metric, catalog }) {
  if (metric !== 'support') return metricValue(plan, metric, catalog)
  const Icon = plan.priority_support ? Check : X
  return <span className="pricing-support-icon">
    <Icon size={18} strokeWidth={1.75} aria-hidden="true"/>
    <span className="sr-only">{plan.priority_support ? 'Included' : 'Not included'}</span>
  </span>
}

function PlanComparison({ catalog }) {
  const [selectedCode, setSelectedCode] = useState('creator')
  const plans = catalog.plans
  const selected = plans.find(plan => plan.code === selectedCode) || plans[0]
  const selectTab = (event, index) => {
    const keys = { ArrowRight: (index + 1) % plans.length, ArrowLeft: (index - 1 + plans.length) % plans.length, Home: 0, End: plans.length - 1 }
    if (!(event.key in keys)) return
    event.preventDefault()
    const plan = plans[keys[event.key]]
    setSelectedCode(plan.code)
    document.getElementById(`pricing-tab-${plan.code}`)?.focus()
  }
  return <>
    <div className="pricing-mobile">
      <div className="pricing-tabs" role="tablist" aria-label="Choose a plan">
        {plans.map((plan, index) => <button key={plan.code} id={`pricing-tab-${plan.code}`} role="tab" aria-selected={selected.code === plan.code} aria-controls="pricing-panel" tabIndex={selected.code === plan.code ? 0 : -1} onClick={() => setSelectedCode(plan.code)} onKeyDown={event => selectTab(event, index)}>{plan.display_name}</button>)}
      </div>
      <div id="pricing-panel" role="tabpanel" aria-labelledby={`pricing-tab-${selected.code}`} tabIndex={0}>
        <PlanCard plan={selected}/>
        <h3 className="pricing-capacities">Metric</h3>
        <dl className="pricing-metrics">{pricingRows.map(row => <div key={row.key}><dt>{row.label}</dt><dd><PlanMetric plan={selected} metric={row.key} catalog={catalog}/></dd></div>)}</dl>
      </div>
    </div>
    <div className="pricing-desktop-cards" style={{ gridTemplateColumns: `repeat(${plans.length + 1}, minmax(0, 1fr))` }}>
      <div aria-hidden="true"/>
      {plans.map(plan => <PlanCard key={plan.code} plan={plan}/>)}
    </div>
    <table className="pricing-desktop">
      <caption className="sr-only">Compare Gathos plans and projected monthly capacities</caption>
      <thead className="sr-only"><tr><th scope="col">Metric</th>{plans.map(plan => <th scope="col" key={plan.code}>{plan.display_name}</th>)}</tr></thead>
      <tbody><tr className="pricing-capacities"><th colSpan={plans.length + 1}>Metric</th></tr>
        {pricingRows.map(row => <tr key={row.key}><th scope="row">{row.label}</th>{plans.map(plan => <td key={plan.code}><PlanMetric plan={plan} metric={row.key} catalog={catalog}/></td>)}</tr>)}
      </tbody>
    </table>
  </>
}

export default function Pricing() {
  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setError('')
    void loadPublicPlans().then((result) => {
      if (active) setCatalog(result)
    }).catch(() => {
      if (active) setError('Plans could not be loaded. Please try again.')
    })
    return () => { active = false }
  }, [attempt])

  return (
    <section id="pricing" className="dc-section">
      <header className="pricing-heading"><h2>Pick your creative range.<br/>Build more with your agent.</h2><p>Image, voice, editing and video APIs in one subscription.</p></header>
      <div className="dc-free-offer">
        <div><h3>Start for free</h3><p>{catalog?.free_generations_per_product ?? 5} free generations per product. No expiry. No card required.</p></div>
        <Action href={signup}>Start free</Action>
      </div>
      {error ? <div role="alert"><p>{error}</p><button className="dc-action" onClick={() => setAttempt(value => value + 1)}>Try again</button></div> :
        !catalog ? <p role="status">Loading plans…</p> : catalog.plans.length === 0 ? <p>No public plans are currently available.</p> : <PlanComparison catalog={catalog}/>}
      <div className="pricing-footnotes"><p>* Up to projected monthly capacity, assuming 30 days of use for each product individually. Shared plan limits apply.</p><p>Your first recurring subscription includes {catalog?.subscription_trial_days ?? 7} days free. Payment method required. Cancel before the trial ends to avoid a charge. Applicable taxes are shown at checkout. Free generation allowance ends permanently when subscription access starts.</p></div>
      <div className="pricing-business"><div><small>Business</small><h3>Built around your business.</h3><p>Custom rate limits &amp; SLAs · Volume pricing<br/>White-label APIs · Private-cloud or on-prem deployment</p></div><div><p>Custom pricing</p><details><summary className="dc-action">Contact sales</summary><BusinessCard/></details></div></div>
    </section>
  )
}
