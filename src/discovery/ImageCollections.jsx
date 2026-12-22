import { track } from '../shared/analytics'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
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
// Four portrait edits/illustrations make the final, shorter reveal a level strip.
const closingIds = ['clay-gardener', 'atlas-travel', 'copper-blue-edit', 'alto-sage-edit']
const ordered = [
  ...featuredIds.map(id => byId.get(id)),
  ...images.filter(image => !featuredIds.includes(image.id) && !closingIds.includes(image.id)),
  ...closingIds.map(id => byId.get(id)),
]
const pageSize = 12
const categories = ['For you', ...new Set(images.map(image => image.category))]
const families = [...new Set(edits.map(edit => edit.family))]

function groupsOf(items, size) {
  const groups = []
  for (let i = 0; i < items.length; i += size) groups.push(items.slice(i, i + size))
  return groups
}

const narrowGallery = '(max-width:700px)'
function watchGalleryWidth(notify) {
  const query = window.matchMedia(narrowGallery)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}
const isNarrow = () => window.matchMedia(narrowGallery).matches
const desktopSnapshot = () => false

// Reserve the intrinsic space but defer lower rows beyond the browser's
// generous native lazy-load distance. Leave the first row available to SSR.
function GalleryImage({ item, first }) {
  const ref = useRef(null)
  const [ready, setReady] = useState(first)
  const src = art('image-generation', item.id)
  useEffect(() => {
    if (ready || first) return
    const image = ref.current
    if (!('IntersectionObserver' in window)) {
      image.src = src
      return
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect()
        setReady(true)
      }
    }, { rootMargin: '300px' })
    observer.observe(image)
    return () => observer.disconnect()
  }, [ready, first, src])
  const attrs = { loading: 'lazy', decoding: 'async', width: item.width, height: item.height }
  return <>
    <img ref={ref} {...attrs} alt={item.alt} src={first || ready ? src : undefined}/>
    {!first && <noscript><img {...attrs} alt={item.alt} src={src}/></noscript>}
  </>
}

function GalleryBatch({ items, narrow }) {
  const maxColumns = narrow ? 2 : 4
  // Equal card counts give every column the same total gutter height.
  let count = Math.min(items.length, maxColumns)
  while (items.length % count !== 0) count--
  const columns = Array.from({ length: count }, () => ({ weight: 0, cards: [] }))
  const ratio = image => image.height / image.width
  for (const image of [...items].sort((a, b) => ratio(b) - ratio(a))) {
    const available = columns.filter(column => column.cards.length < items.length / count)
    const shortest = available.reduce((a, b) => a.weight <= b.weight ? a : b)
    shortest.cards.push(image)
    shortest.weight += ratio(image)
  }
  // A column's natural height is width × sum(height/width). Inverse weights
  // make the bottom edges meet without stretching or cropping any image.
  const maxWeight = Math.max(...columns.map(column => column.weight))
  return <div className="dc-gallery-batch">
    {columns.map(column => <div className="dc-gallery-column" key={column.cards[0].id}
      style={{ flexGrow: maxWeight / column.weight }}>
      {column.cards.sort((a, b) => items.indexOf(a) - items.indexOf(b)).map((item, index) =>
        <figure key={item.id} className="dc-tile dc-generated" style={{aspectRatio: item.width + ' / ' + item.height}}>
          <GalleryImage item={item} first={index === 0}/>
          <b className="dc-badge">{item.category}</b><figcaption>{item.title}</figcaption>
        </figure>
      )}
    </div>)}
  </div>
}

export function ImageGallery() {
  const [category, setCategory] = useState('For you')
  const [limit, setLimit] = useState(pageSize)
  const narrow = useSyncExternalStore(watchGalleryWidth, isNarrow, desktopSnapshot)
  const matches = category === 'For you' ? ordered : ordered.filter(image => image.category === category)
  const visible = matches.slice(0, limit)
  function select(name) {
    setCategory(name)
    setLimit(pageSize)
  }
  function showMore() {
    track("Gallery Expanded")
    // A browser may anchor to the focused button or to content below it.
    // Commit the new batch and correct that adjustment before the next paint.
    const top = window.scrollY
    const root = document.documentElement
    root.classList.add('dc-revealing')
    flushSync(() => setLimit(current => current + pageSize))
    if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' })
    requestAnimationFrame(() => root.classList.remove('dc-revealing'))
  }

  return <section className="dc-section" id="results">
    <Heading title={<>Explore what <em>you can create</em></>} cover={art('image-generation', 'alpine-train')}/>
    <Filters items={categories} active={category} select={select}/>
    <div className="dc-gallery-view">
      <div className="dc-image-grid" id="discovery-gallery">
        {groupsOf(visible, pageSize).map(batch =>
          <GalleryBatch key={batch[0].id} items={batch} narrow={narrow}/>
        )}
      </div>
      {limit < matches.length && <div className="dc-gallery-more">
        <button type="button" aria-controls="discovery-gallery" onClick={showMore}>
          Show more images
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="m2.5 4.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>}
    </div>
    <div className="dc-meta"><p aria-live="polite">{visible.length} of {matches.length} images</p>
      <Action href={playground}>Open the image playground</Action>
    </div>
  </section>
}

function usePinnedEdits(trackRef, frameRef, count) {
  const [index, setIndex] = useState(0)
  const lastScrollIndex = useRef(null)

  useEffect(() => {
    const track = trackRef.current
    const frame = frameRef.current
    const header = document.querySelector('.dc-header')
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    let pending = 0

    function updateIndex() {
      pending = 0
      if (!track.hasAttribute('data-pinned')) return
      const travel = track.offsetHeight - frame.offsetHeight
      if (travel <= 0) return
      const top = parseFloat(track.style.getPropertyValue('--pin-top'))
      const progress = (top - track.getBoundingClientRect().top) / travel
      const next = Math.max(0, Math.min(count - 1, Math.floor(progress * count)))
      if (next !== lastScrollIndex.current) {
        lastScrollIndex.current = next
        setIndex(next)
      }
    }
    function schedule() {
      if (!pending) pending = requestAnimationFrame(updateIndex)
    }
    function fit() {
      const top = (header?.offsetHeight ?? 0) + 12
      track.style.setProperty('--pin-top', top + 'px')
      // Keep controls and captions in view. Very short viewports use manual controls.
      const stage = frame.querySelector('.dc-edit-stage')
      const chrome = frame.offsetHeight - stage.offsetHeight
      const available = window.innerHeight - top - chrome - 10
      const pinned = !preference.matches && available >= 140
      track.style.setProperty('--edit-height-limit', Math.max(140, available) + 'px')
      track.toggleAttribute('data-pinned', pinned)
      schedule()
    }
    const resize = new ResizeObserver(fit)
    resize.observe(frame)
    if (header) resize.observe(header)
    window.addEventListener('resize', fit)
    window.addEventListener('scroll', schedule, { passive: true })
    preference.addEventListener('change', fit)
    fit()
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', fit)
      window.removeEventListener('scroll', schedule)
      preference.removeEventListener('change', fit)
      cancelAnimationFrame(pending)
    }
  }, [count, frameRef, trackRef])

  function choose(next) {
    const track = trackRef.current
    const frame = frameRef.current
    const distance = parseFloat(track.style.getPropertyValue('--pin-top')) - track.getBoundingClientRect().top
    const travel = track.offsetHeight - frame.offsetHeight
    if (track.hasAttribute('data-pinned') && distance >= 0 && distance <= travel) {
      window.scrollBy({ top: (next + 0.5) * travel / count - distance, behavior: 'instant' })
    }
    setIndex(next)
  }

  return [Math.min(index, count - 1), choose]
}

function EditOutput({ item }) {
  const [shown, setShown] = useState(item)
  const reduceMotion = useReducedMotion()
  useEffect(() => {
    let current = true
    const next = new Image()
    next.src = art('image-to-image/results', item.id)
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
        <motion.img key={shown.id} className="dc-edit-output" src={art('image-to-image/results', shown.id)}
          alt={shown.family + ' transformation — ' + shown.title}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.36, ease: 'easeInOut' }}/>
      </AnimatePresence>
    </div>
    <figcaption><small>Image-to-image result · {siblings.indexOf(shown) + 1} / {siblings.length}</small>{shown.title}</figcaption>
  </figure>
}

export function EditGallery() {
  const trackRef = useRef(null)
  const frameRef = useRef(null)
  const [family, setFamily] = useState('sneaker')
  const variations = edits.filter(edit => edit.family === family)
  const [index, choose] = usePinnedEdits(trackRef, frameRef, variations.length)
  const item = variations[index]

  function selectFamily(nextFamily) {
    choose(0)
    setFamily(nextFamily)
  }
  return <section className="dc-section dc-edit-track" id="image-to-image" ref={trackRef}
    style={{ '--edit-count': variations.length }}>
    <div className="dc-edit-frame" ref={frameRef}>
    <Heading title={<>Beyond <em>the reference</em></>} cover={art('image-to-image/results', 'chair-metal')}/>
    <div className="dc-edit-controls"><label>Reference <select value={family} onChange={event => selectFamily(event.target.value)}>
      {families.map(family => <option key={family} value={family}>{family}</option>)}
    </select></label>
    <div className="dc-filters" aria-label="Transformations">{variations.map((edit, i) =>
      <button key={edit.id} aria-pressed={item.id === edit.id} onClick={() => choose(i)}>{edit.title}</button>
    )}</div></div>
    <div className="dc-edit-pair">
      <figure><img loading="lazy" src={art('image-to-image/references', item.input_id)} alt={'Original ' + item.family + ' reference'}/><figcaption><small>Reference</small>Original {item.family}</figcaption></figure>
      <EditOutput item={item}/>
    </div>
    <div className="dc-meta"><p>{item.capability}</p><Action href={playground}>Try image editing</Action></div>
    </div>
  </section>
}
