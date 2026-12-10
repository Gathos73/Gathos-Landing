import { track } from '../shared/analytics'
import { useRef, useState } from 'react'
import { assetUrl } from '../lib/assets'
import { DASHBOARD_URL } from '../lib/urls'
import { VOICE_RESULTS } from '../showcase/data'
import { art, signup, skills, videoConcepts, videoUrl } from './catalog'

export function Action({ href, children, onClick }) {
  return <a className="dc-action" href={href} onClick={onClick || (href === signup ? () => track("Signup CTA Clicked") : undefined)}>{children}<span aria-hidden="true">↗</span></a>
}

export function Heading({ title, cover }) {
  return (
    <header className={`dc-heading dc-heading-${cover ? 'cover' : 'editorial'}`}>
      {cover && <img className="dc-heading-art" src={cover} alt="" loading="lazy" />}
      <h2>{title}</h2>
    </header>
  )
}

export function WorkflowCards() {
  return <div className="dc-three dc-workflows">
    {skills.map(([key, tag, title, caption]) => <a key={key} href="/docs/skills">
      <div className="dc-cover"><img src={art('agent-skills', key)} alt="" loading="lazy"/><b className="dc-badge">{tag}</b></div>
      <h3>{title}<i aria-hidden="true">↗</i></h3><p>{caption}</p>
    </a>)}
  </div>
}

export function Filters({ items, active, select }) {
  return <div className="dc-filters">{items.map(name => <button key={name} aria-pressed={name === active} onClick={() => select(name)}>{name}</button>)}</div>
}

export function VideoGallery() {
  const [filter, setFilter] = useState('All concepts')
  const [active, setActive] = useState(null)
  return <section className="dc-video-section" id="video"><Heading title={<>Ideas that <em>move you</em></>} cover={videoUrl('minecraft-rain-citadel', true)}/>
    <Filters items={['All concepts', ...new Set(videoConcepts.map(item => item.style))]} active={filter} select={name => {setFilter(name); setActive(null)}}/>
    <div className="dc-three" id="user-videos">{videoConcepts.filter(item => filter === 'All concepts' || item.style === filter).map(({ id: key, style: label, title }) =>
      <div key={key} className="dc-video">{active === key ? <video aria-label={title + ' sample clip'} src={videoUrl(key)} playsInline controls autoPlay onPlay={() => track('Showcase Sample Played', { media_type: 'video', sample_id: key })} onEnded={() => setActive(null)}/> :
        <button className="dc-tile" aria-label={'Play sample for ' + title} onClick={() => setActive(key)}><img loading="lazy" src={videoUrl(key, true)} alt=""/><b className="dc-badge">{label}</b><span className="dc-play">▶</span><span className="dc-caption">{title}</span></button>}</div>)}</div>
    <div className="dc-meta"><p>Text → video + generated audio → MP4</p><p>Optional styles · Asynchronous generation with status polling · Creator plan</p></div>
  </section>
}

export function Speech() {
  const player = useRef(null)
  const [active, setActive] = useState(null)
  const [error, setError] = useState('')
  function toggle(item) {
    const audio = player.current
    audio.pause()
    setError('')
    if (active === item.id) { setActive(null); return }
    audio.src = assetUrl(item.src)
    setActive(item.id)
    audio.play().then(() => {
      track('Showcase Sample Played', { media_type: 'audio', sample_id: item.id })
    }).catch(e => {
      if (e.name !== 'AbortError') { setActive(null); setError('Could not play this sample. Please try again.') }
    })
  }
  return <section className="dc-speech" id="speech"><div className="dc-inner dc-speech-grid">
    <div><small>Speech / Find your sound</small><h2>A voice for every<br/>world you build.</h2><h3>600+ languages &amp; dialects.</h3><p>Start with six presets. Or create a custom voice with a 5–30-second consented sample using zero-shot cloning.</p><Action href={DASHBOARD_URL + '/voices/'}>Explore speech &amp; voices</Action></div>
    <div><div className="dc-voice-grid">{VOICE_RESULTS.map((item, i) => <button className="dc-voice" key={item.id} onClick={() => toggle(item)} aria-label={(active === item.id ? 'Pause ' : 'Play ') + item.voice} aria-pressed={active === item.id}>
      <strong><em/>{item.voice.split(' · ')[0]}<i>{active === item.id ? 'Ⅱ' : '▷'}</i></strong>
      <span className="dc-wave" aria-hidden="true">{Array.from({ length: 38 }, (_, j) => <s key={j} style={{height: Math.round(18 + Math.abs(Math.sin(j * 2.3 + i) * Math.cos(j * 0.3)) * 80) + '%'}}/>)}</span>
      <small>{item.kind === 'preset' ? 'Preset voice' : 'Voice clone'} · {item.language}</small></button>)}</div>
      <audio ref={player} onEnded={() => setActive(null)}/><p className="dc-fine">Clone only a voice you own or have explicit permission to use.</p>{error && <p role="alert">{error}</p>}
    </div></div></section>
}
