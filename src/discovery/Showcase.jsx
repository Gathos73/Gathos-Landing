import { useRef, useState } from 'react'
import { DASHBOARD_URL } from '../lib/urls'
import { VOICE_RESULTS } from '../showcase/data'
import { art, heroes, skills, imageColumns, videoConcepts, playground } from './catalog'

export function Action({ href, children }) {
  return <a className="dc-action" href={href}>{children}<span aria-hidden="true">↗</span></a>
}

export function Heading({ label, title, note }) {
  return <div className="dc-heading"><div><small>{label}</small><h2>{title}</h2></div>{note && <p>{note}</p>}</div>
}

export function CardRow({ workflow = false }) {
  const [start, setStart] = useState(0)
  const items = workflow ? skills : heroes.map((_, i) => heroes[(i + start) % heroes.length])
  return <>
    <div className={'dc-three ' + (workflow ? 'dc-workflows' : 'dc-heroes')}>
      {items.map(([key, tag, title, caption, dest]) => <a key={key} href={workflow ? DASHBOARD_URL + '/skills/' : dest}>
        <div className="dc-cover"><img src={art(workflow ? 'skills' : 'heroes', key)} alt="" loading={workflow ? 'lazy' : 'eager'}/><b className="dc-badge">{tag}</b></div>
        <h3>{title}<i aria-hidden="true">↗</i></h3><p>{caption}</p>
      </a>)}
    </div>
    {!workflow && <div className="dc-pagination"><span>Your ideas. Every medium.</span><div><span aria-live="polite">0{start + 1} — 03</span>
      <button aria-label="Previous medium" onClick={() => setStart((start + 2) % 3)}>←</button>
      <button aria-label="Next medium" onClick={() => setStart((start + 1) % 3)}>→</button></div></div>}
  </>
}

function Filters({ items, active, select }) {
  return <div className="dc-filters">{items.map(name => <button key={name} aria-pressed={name === active} onClick={() => select(name)}>{name}</button>)}</div>
}

function ImageTile({ item }) {
  const [key, label, title, , height] = item
  return <figure className="dc-tile" style={{ aspectRatio: '320 / ' + height }}><img loading="lazy" alt="" src={art('images', key)}/><b className="dc-badge">{label}</b><figcaption>{title}</figcaption></figure>
}

export function ImageGallery() {
  const [filter, setFilter] = useState('For you')
  return <section className="dc-section" id="results">
    <Heading label="Inspiration / Image" title="Explore what you can create" note="A collection of illustrative concepts. Find a direction, then make it your own."/>
    <Filters items={['For you', 'Cinematic', 'Fashion', 'Product', 'Portraits', '3D & illustration', 'Landscapes']} active={filter} select={setFilter}/>
    <div className="dc-masonry">
      {filter === 'For you' ? imageColumns.map(column => <div className="dc-column" key={column[0][0]}>{column.map(item => <ImageTile key={item[0]} item={item}/>)}</div>) :
        imageColumns.flat().filter(item => item[3] === filter).map(item => <ImageTile key={item[0]} item={item}/>)}
    </div>
    <div className="dc-meta"><p>New directions start with a prompt. Multiple PNG resolutions. Diverse visual styles.</p><Action href={playground}>Open the image playground</Action></div>
  </section>
}

export function VideoGallery() {
  const [filter, setFilter] = useState('All concepts')
  const [active, setActive] = useState(null)
  return <section className="dc-video-section" id="user-videos"><Heading label="Inspiration / Video" title="Ideas that move you" note="Illustrative concepts · Sample clips"/>
    <Filters items={['All concepts', 'Stories', 'Travel', 'Product', 'Nature', 'Surreal']} active={filter} select={name => {setFilter(name); setActive(null)}}/>
    <div className="dc-three">{videoConcepts.filter(item => filter === 'All concepts' || item[3] === filter).map(([key, label, title, , clip]) =>
      <div key={key} className="dc-video">{active === key ? <video aria-label={title + ' sample clip'} src={'/showcase/video/' + clip + '.mp4'} playsInline controls autoPlay onEnded={() => setActive(null)}/> :
        <button className="dc-tile" aria-label={'Play sample for ' + title} onClick={() => setActive(key)}><img loading="lazy" src={art('video-posters', key)} alt=""/><b className="dc-badge">{label}</b><span className="dc-play">▶</span><span className="dc-caption">{title}</span></button>}</div>)}</div>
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
    audio.src = item.src
    setActive(item.id)
    audio.play().catch(e => {
      if (e.name !== 'AbortError') { setActive(null); setError('Could not play this sample. Please try again.') }
    })
  }
  return <section className="dc-speech" id="speech"><div className="dc-inner dc-speech-grid">
    <div><small>Speech / Find your sound</small><h2>A voice for every<br/>world you build.</h2><h3>600+ languages &amp; dialects.</h3><p>Start with six presets. Or create a custom voice with a 5–30-second consented sample using zero-shot cloning.</p><Action href={DASHBOARD_URL + '/voices/'}>Explore speech &amp; voices</Action></div>
    <div><div className="dc-voice-grid">{VOICE_RESULTS.map((item, i) => <button className="dc-voice" key={item.id} onClick={() => toggle(item)} aria-label={(active === item.id ? 'Pause ' : 'Play ') + item.voice} aria-pressed={active === item.id}>
      <strong><em/>{item.voice.split(' · ')[0]}<i>{active === item.id ? 'Ⅱ' : '▷'}</i></strong>
      <span className="dc-wave" aria-hidden="true">{Array.from({ length: 38 }, (_, j) => <s key={j} style={{height: (18 + Math.abs(Math.sin(j*2.3+i)*Math.cos(j*.3))*80) + '%'}}/>)}</span>
      <small>{item.kind === 'preset' ? 'Preset voice' : 'Voice clone'} · {item.language}</small></button>)}</div>
      <audio ref={player} onEnded={() => setActive(null)}/><p className="dc-fine">Clone only a voice you own or have explicit permission to use.</p>{error && <p role="alert">{error}</p>}
    </div></div></section>
}
