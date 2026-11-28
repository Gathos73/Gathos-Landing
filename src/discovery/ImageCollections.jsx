import { useState } from 'react'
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

export function EditGallery() {
  const [item, setItem] = useState(edits[0])
  const variations = edits.filter(edit => edit.family === item.family)
  return <section className="dc-section" id="image-to-image">
    <Heading label="Inspiration / Image to image" title="Beyond the reference" note="Explore 50 transformations. Each starts with a Gathos-generated reference."/>
    <div className="dc-edit-controls"><label>Reference <select value={item.family} onChange={event => setItem(edits.find(edit => edit.family === event.target.value))}>
      {families.map(family => <option key={family} value={family}>{family}</option>)}
    </select></label>
    <div className="dc-filters" aria-label="Transformations">{variations.map(edit =>
      <button key={edit.id} aria-pressed={item.id === edit.id} onClick={() => setItem(edit)}>{edit.title}</button>
    )}</div></div>
    <div className="dc-edit-pair" aria-live="polite">
      <figure><img loading="lazy" src={art('edits', item.input_id)} alt={'Original ' + item.family + ' reference'}/><figcaption><small>Reference</small>Original {item.family}</figcaption></figure>
      <figure><img loading="lazy" src={art('edits', item.id)} alt={item.family + ' transformation — ' + item.title}/><figcaption><small>Image-to-image result</small>{item.title}</figcaption></figure>
    </div>
    <div className="dc-meta"><p>{item.capability}</p><Action href={playground}>Try image editing</Action></div>
  </section>
}
