import { useEffect, useState } from 'react'
import MCPShowcase from '../discovery/MCPShowcase'
import NewsletterPopup from '../components/NewsletterPopup'
import TrustBar from '../components/TrustBar'
import HowItWorks from '../components/HowItWorks'
import Comparison from '../components/Comparison'
import Platform from '../discovery/Platform'
import AffiliateSection from '../components/AffiliateSection'
import Pricing from '../components/Pricing'
import CreativeHero from '../discovery/CreativeHero'
import { WorkflowCards, Heading, VideoGallery, Speech } from '../discovery/Showcase'
import Header from '../discovery/Header'
import { art } from '../discovery/catalog'
import { AgentSetup, FAQ, EndPage } from '../discovery/Layout'
import { ImageGallery, EditGallery } from '../discovery/ImageCollections'

import { HOMEPAGE_FAQS } from '../content/home-faqs.js'

export default function Landing() {
  const [theme, setTheme] = useState('light')
  useEffect(() => {
    // The browser can follow a fragment before the galleries and sticky demos
    // have measured their client-side heights. Align again after layout settles.
    const hash = window.location.hash
    const target = document.getElementById(hash.slice(1))
    if (!target?.closest('.discovery main')) return

    const controller = new AbortController()
    const { signal } = controller
    const cancel = () => controller.abort()
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'hashchange']) {
      window.addEventListener(event, cancel, { signal, passive: true })
    }
    function align() {
      if (!signal.aborted && window.location.hash === hash) {
        target.scrollIntoView({ behavior: 'instant', block: 'start' })
      }
    }
    const frame = requestAnimationFrame(() => {
      align()
      document.fonts.ready.then(align).finally(cancel)
    })
    return () => {
      cancelAnimationFrame(frame)
      cancel()
    }
  }, [])
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      let saved
      try { saved = localStorage.getItem('gathos-discovery-theme') } catch { /* Storage may be disabled. */ }
      setTheme(saved === 'light' || saved === 'dark' ? saved : media.matches ? 'dark' : 'light')
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  function selectTheme(mode) {
    setTheme(mode)
    try { localStorage.setItem('gathos-discovery-theme', mode) } catch { /* Use this session's selection. */ }
  }
  useEffect(() => {
    if (document.querySelector('meta[name="gathos-managed-head"]')) return
    // Inject FAQPage JSON-LD into <head> only when the Landing component
    // is mounted. Cleanup removes it on unmount so navigating to a
    // different route never leaves a stray homepage FAQPage behind.
    const existing = document.getElementById('gathos-home-faq-jsonld')
    if (existing) existing.remove()
    const tag = document.createElement('script')
    tag.type = 'application/ld+json'
    tag.id = 'gathos-home-faq-jsonld'
    tag.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOMEPAGE_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
    document.head.appendChild(tag)
    return () => {
      const t = document.getElementById('gathos-home-faq-jsonld')
      if (t) t.remove()
    }
  }, [])

  return <div className="discovery" data-theme={theme}>
    <Header theme={theme} select={selectTheme}/>
    <main><CreativeHero/>
      <div className="dc-inner">
      <ImageGallery/>
      <TrustBar/>
      <EditGallery/>
      <HowItWorks/>
      <VideoGallery/>
      </div>
      <Speech/>
      <div className="dc-inner">
      <Comparison/>
      <Platform/>
      <section id="skills" className="dc-section"><Heading title={<>One idea. <em>A whole creative workflow.</em></>} cover={art('agent-skills', 'summit')}/><WorkflowCards/></section>
      <AgentSetup/><MCPShowcase/><Pricing/><FAQ/>
      <div className="dc-topics"><h3>More ways to make it yours</h3>{['Image generation','Readable typography','Product concepts','Cinematic worlds','600+ languages & dialects','Text-to-speech','Speech-to-text','Voice cloning','Custom voices','Video + audio','PNG output','MP4 stories','Presentation skills','Creative API','Agent workflows'].map(topic => <span key={topic}>{topic}</span>)}</div>
      <AffiliateSection/>
      </div></main><EndPage/><NewsletterPopup/>
  </div>
}
