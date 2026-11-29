import { apis } from '../content/platform-apis'
import { Heading } from './Showcase'

export default function Platform() {
  return (
    <section id="apis" className="dc-section dc-overview">
      <Heading label="The platform" title={<>Four endpoints. <em>One creative workflow.</em></>}
        note="Image generation, Creator image-to-image editing, TTS voice cloning, and Creator video with generated audio. Simple async REST endpoints your agent can call directly." />
      <div className="dc-endpoints">
        {apis.map(({ title, desc, icon, features, swatch }) => (
          <article className="dc-endpoint" key={title} data-swatch={swatch}>
            <span className="dc-endpoint-icon" aria-hidden="true">{icon}</span>
            <h3>{title}</h3>
            <p>{desc}</p>
            <ul>{features.map(feature => <li key={feature}>{feature}</li>)}</ul>
          </article>
        ))}
      </div>
    </section>
  )
}
