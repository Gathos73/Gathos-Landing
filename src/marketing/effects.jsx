import { AnalyticsView } from '../shared/analytics-view'
import { useEffect } from 'react'
import { useLocation } from './router.jsx'
import { API_URL } from '../lib/urls.js'
import { RetireServiceWorker } from '../shared/retire-service-worker'

export default function MarketingEffects({ userId, profile }) {
  const { search, pathname } = useLocation()
  useEffect(() => {
    const code = new URLSearchParams(search).get('ref')?.trim().toUpperCase()
    if (!code || !/^[A-Z0-9_-]{2,80}$/.test(code)) return
    void fetch(`${API_URL}/api/affiliate/click?ref=${encodeURIComponent(code)}`, { credentials: 'include', keepalive: true }).catch(() => {})
  }, [search])
  useEffect(() => {
    const gaId = process.env.NEXT_PUBLIC_GA_ID
    if (pathname.startsWith('/preview/') || !/^(G-|UA-|GT-)[A-Z0-9]+$/.test(gaId || '') || document.cookie.includes('ga-optout=1')) return
    if (!document.getElementById('gathos-analytics')) {
      const script = document.createElement('script')
      script.id = 'gathos-analytics'; script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`
      document.head.appendChild(script)
      window.dataLayer = window.dataLayer || []
      window.gtag = function () { window.dataLayer.push(arguments) }
      window.gtag('js', new Date())
      window.gtag('config', gaId, { anonymize_ip: true })
    }
  }, [pathname])
  return <><RetireServiceWorker /><AnalyticsView path={pathname} userId={userId} profile={profile}/></>
}
