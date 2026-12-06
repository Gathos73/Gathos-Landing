import { track } from '../shared/analytics'
import { signup } from './catalog'

export default function CreativeHero() {
  return (
    <section id="explore" className="dc-creative-hero" aria-labelledby="creative-title">
      <div className="dc-hero-copy">
        <h1 id="creative-title" className="font-editorial">Your agent’s <em>creative engine.</em></h1>
        <p>Image generation, image editing, voice, video, and transcription APIs <strong>built for AI agents.</strong>{' '}
          <span>One platform. Five creative APIs. Outputs your pipeline can ship.</span>
        </p>
        <div className="dc-hero-actions">
          <a href={signup} onClick={() => track("Signup CTA Clicked")}>Start free <span aria-hidden="true">→</span></a>
          <a href="#apis">See the APIs <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  )
}
