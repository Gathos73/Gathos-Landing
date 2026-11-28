import { useEffect, useRef, useState } from 'react'
import images from './generated.json'
import edits from './edits.json'
import { Action, Filters, Heading } from './Showcase'
import { art, playground } from './catalog'

const featuredIds = [
  'rain-market', 'paper-koi', 'midnight-observatory', 'copper-editorial',
  'mineral-skincare', 'dune-linen', 'citrus-campaign', 'cloud-courier',
  'pulse-music', 'ridge-trail-shoe', 'alpine-train', 'freckle-beauty',
]
const byId = new Map(images.map(image => [image.id, image]))
const ordered = [...featuredIds.map(id => byId.get(id)), ...images.filter(image => !featuredIds.includes(image.id))]
const categories = ['For you', ...new Set(images.map(image => image.category))]
const families = [...new Set(edits.map(edit => edit.family))]

export function ImageGallery() {
  const [category, setCategory] = useState('For you')
  const [limit, setLimit] = useState(12)
  const matches = category === 'For you' ? ordered : ordered.filter(image => image.category === category)
  const visible = matches.slice(0, limit)
  function select(name) {
    setCategory(name)
    setLimit(12)
  }
  return <section className="dc-section" id="results">
    <Heading label="Inspiration / Image" title="Explore what you can create" note="Product campaigns, imagined places and editorial portraits. Generated with Gathos."/>
    <Filters items={categories} active={category} select={select}/>
    <div className="dc-masonry">
      {[0, 1, 2, 3].map(column => <div className="dc-column" key={column}>
        {visible.filter((_, index) => index % 4 === column).map(item =>
          <figure key={item.id} className="dc-tile dc-generated">
            <img loading="lazy" src={art('generated', item.id)} width={item.width} height={item.height} alt={item.alt}/>
            <b className="dc-badge">{item.category}</b><figcaption>{item.title}</figcaption>
          </figure>
        )}
      </div>)}
    </div>
    <div className="dc-meta"><p aria-live="polite">{visible.length} of {matches.length} images</p>
      {limit < matches.length && <button className="dc-action" onClick={() => setLimit(limit + 12)}>Show more images</button>}
      <Action href={playground}>Open the image playground</Action>
    </div>
  </section>
}

function scrollIndex(track, pair, count) {
  const travel = track.offsetHeight - pair.offsetHeight
  if (travel <= 0) return 0
  const top = parseFloat(track.style.getPropertyValue('--edit-top')) || 0
  const progress = (top - track.getBoundingClientRect().top) / travel
  return Math.max(0, Math.min(count - 1, Math.floor(progress * count)))
}

// The extra track height is the distance available to scrub through one reference.
function useEditScroll(trackRef, pairRef, count) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const track = trackRef.current
    const pair = pairRef.current
    const header = document.querySelector('.dc-header')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function update() {
      frame = 0
      const top = (header?.offsetHeight ?? 0) + 8
      track.style.setProperty('--edit-top', top + 'px')
      setStep(scrollIndex(track, pair, count))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const resize = new ResizeObserver(schedule)
    for (const element of [track, pair, header]) if (element) resize.observe(element)
    window.addEventListener('scroll', schedule, { passive: true })
    motion.addEventListener('change', schedule)
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', schedule)
      motion.removeEventListener('change', schedule)
      cancelAnimationFrame(frame)
    }
  }, [count, trackRef, pairRef])
  return step
}

export function EditGallery() {
  const trackRef = useRef(null)
  const pairRef = useRef(null)
  const [family, setFamily] = useState(families[0])
  const [offset, setOffset] = useState(0)
  const variations = edits.filter(edit => edit.family === family)
  const step = useEditScroll(trackRef, pairRef, variations.length)
  const index = (step + offset + variations.length) % variations.length
  const item = variations[index]

  function selectFamily(nextFamily) {
    // Preserve the current scroll position when choosing another reference.
    const count = edits.filter(edit => edit.family === nextFamily).length
    setOffset(-scrollIndex(trackRef.current, pairRef.current, count))
    setFamily(nextFamily)
  }
  return <section className="dc-section" id="image-to-image">
    <Heading label="Inspiration / Image to image" title="Beyond the reference" note="Explore 50 transformations. Each starts with a Gathos-generated reference."/>
    <div className="dc-edit-controls"><label>Reference <select value={family} onChange={event => selectFamily(event.target.value)}>
      {families.map(family => <option key={family} value={family}>{family}</option>)}
    </select></label>
    <div className="dc-filters" aria-label="Transformations">{variations.map((edit, i) =>
      <button key={edit.id} aria-pressed={item.id === edit.id} onClick={() => setOffset(i - step)}>{edit.title}</button>
    )}</div></div>
    <div className="dc-edit-track" ref={trackRef}>
      <div className="dc-edit-pair" ref={pairRef}>
      <figure><img loading="lazy" src={art('edits', item.input_id)} alt={'Original ' + item.family + ' reference'}/><figcaption><small>Reference</small>Original {item.family}</figcaption></figure>
      <figure><img key={item.id} className="dc-edit-output" loading="eager" src={art('edits', item.id)} alt={item.family + ' transformation — ' + item.title}/><figcaption><small>Image-to-image result · {index + 1} / {variations.length}</small>{item.title}</figcaption></figure>
    </div>
    </div>
    <div className="dc-meta"><p>{item.capability}</p><Action href={playground}>Try image editing</Action></div>
  </section>
}
