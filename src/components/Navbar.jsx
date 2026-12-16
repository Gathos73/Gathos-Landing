import { DASHBOARD_URL } from '../lib/urls.js'
import { SignedInContext } from '../marketing/session'
import { useContext, useState, useEffect } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import Button from './Button'

const links = [
  { label: 'APIs', id: 'apis' },
  { label: 'Docs', href: "/docs" },
  { label: 'Use Cases', href: '/industry' },
  { label: 'Skills', href: '/skills' },
  { label: 'Compare', href: '/compare' },
  { label: 'Pricing', id: 'pricing' },
  // External-style link kept in the same array; href is honored when set
  // because `handleNavClick` short-circuits non-anchor entries.
  { label: 'Blog', href: '/blog' },
  { label: 'News', href: 'https://news.gathos.com' },
]

function handleNavClick(e, link) {
  if (link.href) return // let the browser navigate normally
  e.preventDefault()
  const el = document.getElementById(link.id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    return
  }
  window.location.href = '/#' + link.id
}

export default function Navbar() {
  const signedIn = useContext(SignedInContext)
  const reduceMotion = useReducedMotion()
  const menuReveal = {
    initial: reduceMotion ? false : { opacity: 0, y: -4 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.15 },
  }
  const dashboardLink = <a href={DASHBOARD_URL} className="dc-action">Dashboard <span aria-hidden="true">↗</span></a>
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    const desktop = window.matchMedia('(min-width: 768px)')
    const closeMenu = () => setMobileOpen(false)
    window.addEventListener('scroll', onScroll, { passive: true })
    desktop.addEventListener('change', closeMenu)
    return () => {
      window.removeEventListener('scroll', onScroll)
      desktop.removeEventListener('change', closeMenu)
    }
  }, [])

  return (
    <nav className="sticky top-0 -mb-16 z-[100]"
      onKeyDown={event => { if (event.key === 'Escape') setMobileOpen(false) }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMobileOpen(false) }}>
      {/* Keep the backdrop filter off the fixed menu's containing block. */}
      <div aria-hidden="true" className={`absolute inset-0 -z-10 transition-all duration-200 ${
        scrolled
          ? 'bg-cream/85 backdrop-blur-md border-b border-oat'
          : 'bg-cream/70 backdrop-blur border-b border-transparent'
      }`} />
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        <a
          href="/"
          onClick={(e) => {
            if (window.location.pathname === '/') {
              e.preventDefault()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }
          }}
          className={`font-logo text-[1.75rem] leading-none text-black ${mobileOpen ? 'fixed z-10 top-[calc(2rem+env(safe-area-inset-top))] left-[calc(1.5rem+env(safe-area-inset-left))] -translate-y-1/2' : ''}`}
        >
          {mobileOpen ? <motion.span className="block" {...menuReveal}>Gathos</motion.span> : 'Gathos'}
        </a>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-5 lg:gap-7">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href || `/#${l.id}`}
              onClick={(e) => handleNavClick(e, l)}
              className="text-[0.92rem] text-warm-charcoal hover:text-black transition-colors font-medium"
            >
              {l.label}
            </a>
          ))}

          <div className="flex items-center gap-3">
            {signedIn ? dashboardLink :
              <Button href={(DASHBOARD_URL + "/login/")} size="sm">
                Start free
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 5l7 7-7 7" /></svg>
              </Button>
            }
          </div>
        </div>

        <button
          className={`md:hidden p-2 -mr-2 ${mobileOpen ? 'fixed z-10 top-[calc(2rem+env(safe-area-inset-top))] right-6 -translate-y-1/2' : ''}`}
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="marketing-menu"
        >
          <span className={`block w-5 h-0.5 bg-black rounded transition-transform duration-200 ${mobileOpen ? 'rotate-45 translate-y-[6px]' : ''}`} />
          <span className={`block w-5 h-0.5 bg-black rounded my-1 transition-opacity ${mobileOpen ? 'opacity-0' : ''}`} />
          <span className={`block w-5 h-0.5 bg-black rounded transition-transform duration-200 ${mobileOpen ? '-rotate-45 -translate-y-[6px]' : ''}`} />
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="marketing-menu"
            {...menuReveal}
            exit={{ opacity: 0, y: -4 }}
            className="fixed inset-0 h-dvh md:hidden bg-cream border-cream border-t-[calc(64px+env(safe-area-inset-top))] overflow-y-auto overscroll-contain px-6 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]"
          >
            <div className="flex flex-col gap-1">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href || `/#${l.id}`}
                  onClick={(e) => { handleNavClick(e, l); setMobileOpen(false) }}
                  className="py-2.5 text-warm-charcoal hover:text-black"
                >
                  {l.label}
                </a>
              ))}
              <div className="flex items-center gap-2 pt-3 mt-2 border-t border-oat-50">
                {signedIn ? dashboardLink :
                  <Button href={(DASHBOARD_URL + "/login/")} size="sm" className="ml-auto">
                    Start free
                  </Button>
                }
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
