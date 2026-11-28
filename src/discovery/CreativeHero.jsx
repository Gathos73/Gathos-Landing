import HeroBackground from '../components/HeroBackground'
import { signup } from './catalog'

export default function CreativeHero() {
  return (
    <section id="explore" className="dc-creative-hero" aria-labelledby="creative-title">
      <HeroBackground />
      <div className="dc-hero-copy">
        <span className="dc-announcement">Creator image editing + video APIs now live</span>
        <h1 id="creative-title" className="font-editorial">Your agent’s <em>creative engine.</em></h1>
        <p>Image generation, image editing, voice, and video APIs <strong>built for AI agents.</strong>{' '}
          <span>One platform. Four creative endpoints. Outputs your pipeline can ship.</span>
        </p>
        <div className="dc-hero-actions">
          <a href={signup}>Start free <span aria-hidden="true">→</span></a>
          <a href="#apis">See the APIs <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  )
}
