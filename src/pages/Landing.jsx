import { useEffect, useState } from 'react'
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
import { QuickStart, Banner, AgentSetup, FAQ, EndPage } from '../discovery/Layout'
import { ImageGallery, EditGallery } from '../discovery/ImageCollections'
import { playground } from '../discovery/catalog'
import '../discovery/discovery.css'
import { HOMEPAGE_FAQS } from '../content/home-faqs.js'

export default function Landing() {
  const [theme, setTheme] = useState('light')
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
      <Comparison/>
      <Platform/></div>
      <Speech/>
      <div className="dc-inner"><section id="skills" className="dc-section"><Heading label="Agent skills" title="One idea. A whole creative workflow." note="Three ready-to-use skills. Available from your signed-in dashboard."/><WorkflowCards/></section>
      <AgentSetup/><Pricing/><FAQ/>
      <div className="dc-topics"><h3>More ways to make it yours</h3>{['Image generation','Readable typography','Product concepts','Cinematic worlds','600+ languages & dialects','Text-to-speech','Speech-to-text','Voice cloning','Custom voices','Video + audio','PNG output','MP4 stories','Presentation skills','Creative API','Agent workflows'].map(topic => <span key={topic}>{topic}</span>)}</div>
      <div className="dc-bottom-promos">
      <QuickStart/>
      <Banner id="image" name="statement" label="Gathos Image / Words meet worlds" title={<>Make a<br/>statement.</>} cta="Explore image generation" href={playground}>Readable headlines, labels and long text.<br/>Generate images that have something to say.</Banner>
      </div>
      <AffiliateSection/>
      </div></main><EndPage/><NewsletterPopup/>
  </div>
}
