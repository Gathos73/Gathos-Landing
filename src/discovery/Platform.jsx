import { apis } from '../content/platform-apis'
import { Heading } from './Showcase'

export default function Platform() {
  return (
    <section id="apis" className="dc-section dc-overview">
      <Heading label="The platform" title={<>Five APIs. <em>One creative workflow.</em></>}
        note="Generate and edit images, synthesize voices, create videos with audio, and transcribe recordings through REST APIs." />
      <div className="dc-endpoints">
        {apis.map(({ id, title, desc, icon, features, swatch }) => (
          <article id={id} className="dc-endpoint" key={title} data-swatch={swatch}>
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
