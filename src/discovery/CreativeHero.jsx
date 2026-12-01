import { signup } from './catalog'

export default function CreativeHero() {
  return (
    <section id="explore" className="dc-creative-hero" aria-labelledby="creative-title">
      <div className="dc-hero-copy">
        <a className="dc-announcement" href="#speech-to-text">Introducing the Speech-to-Text API <span aria-hidden="true">↗</span></a>
        <h1 id="creative-title" className="font-editorial">Your agent’s <em>creative engine.</em></h1>
        <p>Image generation, image editing, voice, video, and transcription APIs <strong>built for AI agents.</strong>{' '}
          <span>One platform. Five creative APIs. Outputs your pipeline can ship.</span>
        </p>
        <div className="dc-hero-actions">
          <a href={signup}>Start free <span aria-hidden="true">→</span></a>
          <a href="#apis">See the APIs <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  )
}
