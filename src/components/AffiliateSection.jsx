import { Action } from '../discovery/Showcase'

const pillars = [
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
      </svg>
    ),
    title: 'Share your link',
    desc: 'Create a referral link for your newsletter, community or project.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>
      </svg>
    ),
    title: 'Track referrals',
    desc: 'See clicks, signups and paid conversions in your partner dashboard.',
  },
  {
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
      </svg>
    ),
    title: 'Collect your earnings',
    desc: "Request a PayPal or bank payout once your balance reaches the withdrawal minimum.",
  },
]

export default function AffiliateSection() {
  return (
    <section id="affiliate" aria-labelledby="affiliate-title" className="dc-affiliate">
      <div className="dc-affiliate-intro">
        <small>Affiliate programme</small>
        <h2 id="affiliate-title">Earn by sharing Gathos.</h2>
        <p>Introduce Gathos to developers, creators and teams. Earn a commission when a referral becomes a paying customer.</p>
        <Action href="https://gathos.com/affiliate">Become a partner</Action>
      </div>
      <ul className="dc-affiliate-benefits">
        {pillars.map(({ icon, title, desc }) => (
          <li key={title}>
            <span className="dc-affiliate-icon" aria-hidden="true">{icon}</span>
            <div><h3>{title}</h3><p>{desc}</p></div>
          </li>
        ))}
      </ul>
    </section>
  )
}
