import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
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

function scrollIndex(pair, count) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0
  // Cycle as the comparison moves through the visible area below the navbar.
  const top = document.querySelector('.dc-header')?.offsetHeight ?? 0
  const available = Math.max(1, window.innerHeight - top)
  const bounds = pair.getBoundingClientRect()
  const center = bounds.top + bounds.height / 2
  const progress = (top + available * 0.84 - center) / (available * 0.56)
  return Math.max(0, Math.min(count - 1, Math.floor(progress * count)))
}

function useEditScroll(pairRef, count) {
  const [step, setStep] = useState(0)
  useEffect(() => {
    const pair = pairRef.current
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function update() {
      frame = 0
      setStep(scrollIndex(pair, count))
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const resize = new ResizeObserver(schedule)
    resize.observe(pair)
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    preference.addEventListener('change', schedule)
    update()
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule)
      preference.removeEventListener('change', schedule)
      cancelAnimationFrame(frame)
    }
  }, [count, pairRef])
  return step
}

function EditOutput({ item }) {
  const [shown, setShown] = useState(item)
  const reduceMotion = useReducedMotion()
  useEffect(() => {
    let current = true
    const next = new Image()
    next.src = art('edits', item.id)
    // Keep the current frame until the selected image is ready to paint.
    // A superseded request must never replace a more recent selection.
    const reveal = () => { if (current) setShown(item) }
    next.decode().then(reveal, reveal)
    return () => { current = false }
  }, [item])

  const siblings = edits.filter(edit => edit.family === shown.family)
  return <figure>
    <div className="dc-edit-stage">
      <AnimatePresence initial={false}>
        <motion.img key={shown.id} className="dc-edit-output" src={art('edits', shown.id)}
          alt={shown.family + ' transformation — ' + shown.title}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.36, ease: 'easeInOut' }}/>
      </AnimatePresence>
    </div>
    <figcaption><small>Image-to-image result · {siblings.indexOf(shown) + 1} / {siblings.length}</small>{shown.title}</figcaption>
  </figure>
}

export function EditGallery() {
  const pairRef = useRef(null)
  const [family, setFamily] = useState(families[0])
  const [offset, setOffset] = useState(0)
  const variations = edits.filter(edit => edit.family === family)
  const step = useEditScroll(pairRef, variations.length)
  const index = (step + offset + variations.length) % variations.length
  const item = variations[index]

  function selectFamily(nextFamily) {
    // Preserve the current scroll position when choosing another reference.
    const count = edits.filter(edit => edit.family === nextFamily).length
    setOffset(-scrollIndex(pairRef.current, count))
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
    <div className="dc-edit-pair" ref={pairRef}>
      <figure><img loading="lazy" src={art('edits', item.input_id)} alt={'Original ' + item.family + ' reference'}/><figcaption><small>Reference</small>Original {item.family}</figcaption></figure>
      <EditOutput item={item}/>
    </div>
    <div className="dc-meta"><p>{item.capability}</p><Action href={playground}>Try image editing</Action></div>
  </section>
}
