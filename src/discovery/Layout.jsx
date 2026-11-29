import { useEffect, useState } from 'react'
import { DASHBOARD_URL, SITE_URL } from '../lib/urls'
import { columns } from '../lib/footer-links'
import { HOMEPAGE_FAQS } from '../content/home-faqs'
import { Action } from './Showcase'
import { signup, art } from './catalog'

const sections = [['Explore', 'explore'], ['Image', 'results'], ['Video', 'video'], ['Speech', 'speech'], ['Agent skills', 'skills'], ['API', 'apis'], ['Pricing', 'pricing']]
const shortcuts = [
  ['▧', 'Image', 'Make the idea visible', '#results'], ['≋', 'Speech', 'Text with a voice', '#speech'], ['▷', 'Video', 'Generated audio included', '#video'],
  ['♩', 'Voices', 'Six presets. Your own voice.', '#speech'], ['›_', 'Agent setup', 'Create in your own tools', '#agent-setup'], ['{ }', 'API', 'Build with REST + JSON', DASHBOARD_URL + '/docs/'],
]
function Brand() {
  return <a className="dc-brand" href="#explore" aria-label="Gathos home"><span>G</span>Gathos</a>
}
export function Header({ theme, select }) {
  const [selected, setSelected] = useState('explore')
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setSelected(entry.target.id)
    }, { rootMargin: '-5% 0px -65% 0px' })
    sections.forEach(([, id]) => { const el = document.getElementById(id); if (el) observer.observe(el) })
    return () => observer.disconnect()
  }, [])
  return <header className="dc-header"><div className="dc-inner"><Brand/><nav aria-label="Explore Gathos">{sections.map(([name,id]) => <a aria-current={selected === id ? 'location' : undefined} href={'#'+id} key={id}>{name}</a>)}</nav>
    <div className="dc-controls"><div className="dc-switch" aria-label="Color theme" role="group">{['light','dark'].map(mode => <button key={mode} aria-pressed={theme === mode} onClick={() => select(mode)}>{mode}</button>)}</div>
    <a className="dc-login" href={DASHBOARD_URL+'/login/'}>Sign in</a><Action href={signup}>Start free</Action></div></div></header>
}

export function Banner({ name, label, title, children, cta, href, id }) {
  return <section id={id} className={'dc-banner dc-'+name} style={{'--art': 'url('+art('banners',name)+')'}}>
    <div><small>{label}</small><h2>{title}</h2><p>{children}</p><Action href={href}>{cta}</Action>{name === 'statement' && <small className="dc-credit">SHAPE / Exhibition identity</small>}</div></section>
}
export function QuickStart() {
  return <div className="dc-quick"><Banner name="trial" label="Start exploring" title={<>Your next idea<br/>starts here.</>} href={signup} cta="Start creating free">Try five generations per product.<br/>No expiry. No credit card.</Banner>
    <div className="dc-shortcuts">{shortcuts.map(([icon,title,desc,href]) => <a key={title} href={href}><span aria-hidden="true">{icon}<i>↗</i></span><strong>{title}</strong><p>{desc}</p></a>)}</div></div>
}
export function AgentSetup() {
  const [status, setStatus] = useState('Copy')
  const command = 'curl -sL '+SITE_URL+'/install.sh | bash'
  async function copy() {
    try { await navigator.clipboard.writeText(command); setStatus('Copied') } catch { setStatus('Select the command to copy') }
  }
  return <section id="agent-setup" className="dc-setup"><div><small>For developers / For your agent</small><h2>Your tools. More creative range.</h2><p>Bring image, speech and Creator video into your workflow. REST, Bearer tokens and JSON. <a href={DASHBOARD_URL+'/docs/'}>Read the API docs ↗</a></p></div>
    <div><small>Agent setup</small><div className="dc-command"><code>{command}</code><button onClick={copy} aria-live="polite">{status}</button></div><p>Sign in to your dashboard for setup instructions and API keys.</p></div>
    <div className="dc-agents">{['Claude Code','Cursor','Windsurf','Gemini CLI','OpenClaw','Aider','GitHub Copilot','ChatGPT Custom GPTs','Continue'].map(agent => <span key={agent}>{agent}</span>)}</div></section>
}
function Answer({ item, open = false }) {
  return <details open={open}><summary>{item.q}</summary><p>{item.a}</p></details>
}

export function FAQ() {
  const featured = [8, 0, 3, 7]
  return <section className="dc-section dc-faq"><div><small>Good to know</small><h2>A few answers.<br/>Then go make<br/>something.</h2><p><a href="/legal?tab=faq">Full FAQ &amp; terms ↗</a></p><a href="mailto:hello@gathos.com">hello@gathos.com</a></div>
    <div>{featured.map(index => <Answer key={index} item={HOMEPAGE_FAQS[index]} open/>)}
      <details><summary>More questions about Gathos</summary>
        {HOMEPAGE_FAQS.map((item, index) => featured.includes(index) ? null : <Answer key={item.q} item={item}/>)}
      </details>
    </div></section>
}
export function EndPage() {
  return <footer className="dc-footer"><div className="dc-inner"><div className="dc-end"><div><small>Imagination is the starting point.</small><h2>Now make<br/>something Gathos.</h2></div><div><Action href={signup}>Start creating free</Action><p>Five generations per product.<br/>No credit card required.</p></div></div>
    <div className="dc-footer-links"><div><Brand/><p>A creative platform for images,<br/>voices and stories in motion.</p></div>{[columns[0], columns[5], columns[6], columns[7]].map(group => <div key={group.title}><strong>{group.title}</strong>{group.links.filter(link => link.href !== '/tools/ai-watermark-remover').map(link => <a href={link.href} key={link.href}>{link.label}</a>)}</div>)}</div>
    <details><summary>More ways to explore Gathos</summary><div className="dc-more">{columns.slice(1,5).map(group => <div key={group.title}>{group.links.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</div></details>
    <div className="dc-meta"><p>© {new Date().getFullYear()} Gathos. All rights reserved.</p><p>Showcase imagery presents illustrative concepts.</p><a href="#explore">Back to top ↑</a></div></div></footer>
}
