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
const apiLinks = [['REST Api', 'apis'], ['MCP', 'mcp']]
const sectionLinks = [['Pricing', 'pricing'], ['Affiliate', 'affiliate']]
const mobileQuery = '(max-width:900px)'

export function Brand({ onClick }) {
  return <a className="dc-brand font-logo" href="#explore" aria-label="Gathos home" onClick={onClick}><span>Gathos</span></a>
}

export default function Header({ theme, select }) {
  const signedIn = useContext(SignedInContext)
  const [selected, setSelected] = useState('explore')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menu, setMenu] = useState(null)
  const header = useRef(null)
  const menuButton = useRef(null)
  const sheet = useRef(null)
  const catalogButton = useRef(null)
  const apiButton = useRef(null)

  function closeMenus() {
    setMobileOpen(false)
    setMenu(null)
  }

  useEffect(() => {
    // Nested links (e.g. Speech to text) belong to their containing section.
    const ids = ['explore', 'compare', ...[...catalogLinks, ...apiLinks, ...sectionLinks].map(([, id]) => id)]
    const sections = ids.map(id => document.getElementById(id)).filter(target => target?.matches('section'))
    let observer
    function observeSections() {
      observer?.disconnect()
      // Use one line below the sticky header so adjacent sections cannot compete.
      const height = Math.max(1, window.innerHeight)
      const line = Math.min(height - 1, Math.max(112, Math.round(height / 4)))
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) setSelected(entry.target.id)
      }, { rootMargin: `-${line}px 0px ${line + 1 - height}px 0px` })
      sections.forEach(section => observer.observe(section))
    }
    observeSections()
    window.addEventListener('resize', observeSections)
    const mobile = window.matchMedia(mobileQuery)
    function outside(event) {
      if (!header.current?.contains(event.target)) closeMenus()
    }
    function dismissHover(event) {
      if (event.key === 'Escape' && !header.current?.contains(document.activeElement)) setMenu(null)
    }
    document.addEventListener('keydown', dismissHover)
    mobile.addEventListener('change', closeMenus)
    document.addEventListener('pointerdown', outside)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', observeSections)
      document.removeEventListener('keydown', dismissHover)
      mobile.removeEventListener('change', closeMenus)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])

  function link([name, id]) {
    return <a key={id} href={'#' + id} aria-current={selected === id ? 'location' : undefined}
      onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        // Jump behind the closing sheet so the pinned video cannot interrupt a long smooth scroll.
        const target = document.getElementById(id)
        if (mobileOpen) target?.scrollIntoView({ behavior: 'instant' })
        setSelected(target?.closest('section[id]')?.id ?? id)
        closeMenus()
      }}><span>{name}</span></a>
  }

  function dropdown(id, label, items, buttonRef) {
    const expanded = menu?.startsWith(id + ':') ?? false
    return <div className="dc-catalog-menu"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !window.matchMedia(mobileQuery).matches) {
          setMenu(current => current?.startsWith(id + ':') ? current : id + ':hover')
        }
      }}
      onPointerLeave={() => setMenu(current => current === id + ':hover' ? null : current)}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setMenu(current => current?.startsWith(id + ':') ? null : current)
        }
      }}>
      <button ref={buttonRef} type="button" aria-controls={id + '-links'} aria-expanded={expanded}
        data-current={items.some(([, section]) => section === selected)}
        onClick={() => setMenu(current => current === id + ':open' ? null : id + ':open')}>
        <span>{label}</span> <span className="dc-nav-chevron" aria-hidden="true"/>
      </button>
      <div className="dc-catalog-list" id={id + '-links'} onFocus={() => setMenu(id + ':open')} hidden={!expanded}>
        {items.map(link)}
      </div>
    </div>
  }

  function escape(event) {
    if (event.key !== 'Escape') return
    if (menu) {
      event.preventDefault()
      setMenu(null)
      const trigger = menu.startsWith('api:') ? apiButton : catalogButton
      trigger.current?.focus()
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
          onClick={() => {
            if (!mobileOpen) sheet.current.scrollTop = 0
            setMobileOpen(!mobileOpen)
            setMenu(null)
          }}>
          <span/><span/><span/>
        </button>
        <div id="discovery-navigation" className="dc-nav-panel" data-open={mobileOpen}>
          <div className="dc-nav-sheet" ref={sheet}>
            <nav aria-label="Main navigation">
              {link(['Explore', 'explore'])}
              {dropdown('catalog', 'Catalog', catalogLinks, catalogButton)}
              {link(['Compare', 'compare'])}
              {dropdown('api', 'Setup', apiLinks, apiButton)}
              {sectionLinks.map(link)}
            </nav>
            <div className="dc-controls">
              <div className="dc-switch" aria-label="Color theme" role="group">
                <button type="button" aria-label="Light theme" aria-pressed={theme === 'light'} onClick={() => select('light')}><Sun size={17} aria-hidden="true" /></button>
                <button type="button" aria-label="Dark theme" aria-pressed={theme === 'dark'} onClick={() => select('dark')}><Moon size={17} aria-hidden="true" /></button>
              </div>
              {signedIn ? <Action href={DASHBOARD_URL}>Dashboard</Action> : <Action href={signup}>Start free</Action>}
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
