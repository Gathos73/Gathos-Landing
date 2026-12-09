import { Sun, Moon } from 'lucide-react'
import { SignedInContext } from '../marketing/session'
import { useContext, useEffect, useRef, useState } from 'react'
import { DASHBOARD_URL } from '../lib/urls'
import { Action } from './Showcase'
import { signup } from './catalog'

const catalogLinks = [
  ['Image generation', 'results'],
  ['Image to image', 'image-to-image'],
  ['Video generation', 'video'],
  ['Text to speech (TTS)', 'speech'],
  ['Speech to text', 'speech-to-text'],
  ['Agent skills', 'skills'],
]
const sectionLinks = [['Compare', 'compare'], ['API', 'apis'], ['Pricing', 'pricing'], ['Affiliate', 'affiliate']]
const mobileQuery = '(max-width:900px)'

export function Brand({ onClick }) {
  return <a className="dc-brand font-logo" href="#explore" aria-label="Gathos home" onClick={onClick}>Gathos</a>
}

export default function Header({ theme, select }) {
  const signedIn = useContext(SignedInContext)
  const [selected, setSelected] = useState('explore')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [catalog, setCatalog] = useState(null)
  const header = useRef(null)
  const menuButton = useRef(null)
  const catalogButton = useRef(null)

  function closeMenus() {
    setMobileOpen(false)
    setCatalog(null)
  }

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) setSelected(entry.target.id)
    }, { rootMargin: '-5% 0px -65% 0px' })
    for (const id of ['explore', ...[...catalogLinks, ...sectionLinks].map(([, id]) => id)]) {
      const target = document.getElementById(id)
      if (target) observer.observe(target)
    }
    const mobile = window.matchMedia(mobileQuery)
    function outside(event) {
      if (!header.current?.contains(event.target)) closeMenus()
    }
    function dismissHover(event) {
      if (event.key === 'Escape' && !header.current?.contains(document.activeElement)) setCatalog(null)
    }
    document.addEventListener('keydown', dismissHover)
    mobile.addEventListener('change', closeMenus)
    document.addEventListener('pointerdown', outside)
    return () => {
      observer.disconnect()
      document.removeEventListener('keydown', dismissHover)
      mobile.removeEventListener('change', closeMenus)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])

  function link([name, id]) {
    return <a key={id} href={'#' + id} aria-current={selected === id ? 'location' : undefined}
      onClick={() => { setSelected(id); closeMenus() }}>{name}</a>
  }

  function escape(event) {
    if (event.key !== 'Escape') return
    if (catalog) {
      setCatalog(null)
      catalogButton.current?.focus()
    } else if (mobileOpen) {
      closeMenus()
      menuButton.current?.focus()
    }
  }

  return (
    <header className="dc-header" ref={header} onKeyDown={escape}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) closeMenus() }}>
      <div className="dc-inner">
        <Brand onClick={closeMenus}/>
        <button type="button" ref={menuButton} className="dc-nav-toggle" aria-controls="discovery-navigation"
          aria-expanded={mobileOpen} aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => { setMobileOpen(!mobileOpen); setCatalog(null) }}>
          <span/><span/><span/>
        </button>
        <div id="discovery-navigation" className="dc-nav-panel" data-open={mobileOpen}>
          <nav aria-label="Main navigation">
            {link(['Explore', 'explore'])}
            <div className="dc-catalog-menu"
              onPointerEnter={event => {
                if (event.pointerType === 'mouse' && !window.matchMedia(mobileQuery).matches) setCatalog(current => current || 'hover')
              }}
              onPointerLeave={() => setCatalog(current => current === 'hover' ? null : current)}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setCatalog(null) }}>
              <button ref={catalogButton} type="button" aria-controls="catalog-links" aria-expanded={Boolean(catalog)}
                data-current={catalogLinks.some(([, id]) => id === selected)}
                onClick={() => setCatalog(current => current === 'open' ? null : 'open')}>
                Catalog <span className="dc-nav-chevron" aria-hidden="true"/>
              </button>
              <div className="dc-catalog-list" id="catalog-links" onFocus={() => setCatalog('open')} hidden={!catalog}>{catalogLinks.map(link)}</div>
            </div>
            {sectionLinks.map(link)}
          </nav>
          <div className="dc-controls">
            <div className="dc-switch" aria-label="Color theme" role="group">
              <button type="button" aria-label="Light theme" aria-pressed={theme === 'light'} onClick={() => select('light')}><Sun size={17} aria-hidden="true" /></button>
              <button type="button" aria-label="Dark theme" aria-pressed={theme === 'dark'} onClick={() => select('dark')}><Moon size={17} aria-hidden="true" /></button>
            </div>
            {signedIn ? <Action href={DASHBOARD_URL}>Dashboard</Action> : <>
              <a className="dc-login" href={DASHBOARD_URL + '/login/'}>Sign in</a>
              <Action href={signup}>Start free</Action>
            </>}
          </div>
        </div>
      </div>
    </header>
  )
}
