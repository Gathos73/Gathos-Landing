import dynamic from 'next/dynamic'
import { SignedInContext } from './session'
import { hasCurrentPlan } from '../dashboard/lib/purchase'
import { readSessionUser } from '../dashboard/lib/session-user-request'
import { CreatorOfferBanner } from '../shared/creator-offer-banner'
import Landing from '../pages/Landing.jsx'
import { ContentProvider } from '../content/store.jsx'
import { metadataFor } from '../content/metadata.js'
import { DASHBOARD_URL } from '../lib/urls.js'
import { dashboardDesktopLoginUrl } from '../lib/desktop-auth.js'
import { loadPage } from './content-loader.mjs'
import MarketingHead from './head.jsx'

const ContentHub = dynamic(() => import('../content/ContentHub.jsx'))
const PreviewPage = dynamic(() => import('../content/PreviewPage.jsx'))
const BlogPost = dynamic(() => import('../pages/BlogPost.jsx'))
const Legal = dynamic(() => import('../pages/Legal.jsx'))
const NotFound = dynamic(() => import('../pages/NotFound.jsx'))
const ComparePage = dynamic(() => import('../seo/compare/ComparePage.jsx'))
const SkillPage = dynamic(() => import('../seo/skills/SkillPage.jsx'))
const AgentPage = dynamic(() => import('../seo/agents/AgentPage.jsx'))
const AlternativesPage = dynamic(() => import('../seo/alternatives/AlternativesPage.jsx'))
const IndustryPage = dynamic(() => import('../seo/industry/IndustryPage.jsx'))
const VoicePage = dynamic(() => import('../seo/voice/VoicePage.jsx'))
const Tools = dynamic(() => import('../seo/hub/HubPage.jsx'))
const SavingsCalculator = dynamic(() => import('../seo/tools/SavingsCalculator.jsx'))
const PricingTracker = dynamic(() => import('../seo/tools/PricingTracker.jsx'))
const DataDeletion = dynamic(() => import('../pages/DataDeletion.jsx'))
const DataDeletionStatus = dynamic(() => import('../pages/DataDeletion.jsx').then(module => module.DataDeletionStatus))

const detailPages = { blog: BlogPost, compare: ComparePage, skills: SkillPage, for: AgentPage, alternatives: AlternativesPage, industry: IndustryPage, voice: VoicePage }
const kinds = { blog: 'blog', compare: 'compare', skills: 'skill', for: 'agent', alternatives: 'alternatives', industry: 'industry', voice: 'voice' }

export default function MarketingPage({ path, seed, status, meta, showOffer, signedIn }) {
  const pathname = new URL(path, 'https://gathos.com').pathname
  const parts = pathname.split('/').filter(Boolean)
  let content = <NotFound />
  if (status !== 404) {
    if (pathname === '/') content = <Landing />
    else if (pathname === '/legal') content = <Legal />
    else if (parts[0] === 'preview') content = <PreviewPage />
    else if (kinds[parts[0]] && parts.length === 1) content = <ContentHub kind={kinds[parts[0]]} />
    else if (detailPages[parts[0]] && parts.length === 2) {
      const Page = detailPages[parts[0]]
      content = <Page />
    } else if (pathname === '/tools') content = <Tools kind="tools" />
    else if (pathname === '/tools/savings-calculator') content = <SavingsCalculator />
    else if (pathname === '/tools/ai-pricing-tracker') content = <PricingTracker />
    else if (pathname === '/data-deletion') content = <DataDeletion />
    else if (pathname === '/data-deletion/status') content = <DataDeletionStatus />
  }
  return <>
    <MarketingHead meta={meta} item={seed.item} />
    {showOffer && status === 200 && <CreatorOfferBanner />}
    <SignedInContext.Provider value={signedIn}>
      <ContentProvider value={seed}>{content}</ContentProvider>
    </SignedInContext.Provider>
  </>
}

export async function getServerSideProps({ resolvedUrl, req, res }) {
  const url = new URL(resolvedUrl, 'https://gathos.com')
  const path = url.pathname + url.search
  if (url.pathname === '/desktop-login') {
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    return { redirect: { destination: dashboardDesktopLoginUrl(url.search, DASHBOARD_URL), statusCode: 307 } }
  }
  if (/^\/(login|signup|business\/checkout)(\/|$)/.test(url.pathname)) {
    if (url.pathname.startsWith('/signup')) url.searchParams.set('signup', '1')
    return { redirect: { destination: `${DASHBOARD_URL}/login${url.search}`, permanent: true } }
  }
  const { seed, status } = await loadPage(path)
  if (seed.redirect) return { redirect: { destination: seed.redirect, permanent: true } }
  const preview = url.pathname.startsWith('/preview/')
  const meta = metadataFor(path, seed, status)
  if (process.env.VERCEL_ENV === 'preview') meta.robots = 'noindex, nofollow'
  res.statusCode = status
  const section = url.pathname.split('/')[1]
  let showOffer = status === 200 && (url.pathname === '/' || Boolean(kinds[section]) || section === 'tools')
  const name = `${process.env.COOKIE_PREFIX || ''}gathos_session`
  const token = req.cookies[name]
  let signedIn = false
  let analyticsUserId = null
  let analyticsProfile = null
  res.appendHeader('Vary', 'Cookie')
  if (token) {
    try {
      const user = await readSessionUser(name, token)
      signedIn = Boolean(user)
      analyticsUserId = user?.userId ?? null
      analyticsProfile = user ? { name: user.name, email: user.email } : null
      showOffer = showOffer && !hasCurrentPlan(user, 'creator')
    } catch {
      showOffer = false
    }
  }
  res.setHeader('Cache-Control', token || preview || status !== 200 ? 'private, no-store' : 'public, max-age=0, s-maxage=60, must-revalidate')
  res.setHeader('Referrer-Policy', preview ? 'no-referrer' : 'strict-origin-when-cross-origin')
  if (preview || status !== 200 || process.env.VERCEL_ENV === 'preview') res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  if (status === 503) res.setHeader('Retry-After', '60')
  // Ensure optional backend fields remain valid Next.js page props.
  return { props: JSON.parse(JSON.stringify({ path, seed, status, meta, showOffer, signedIn, analyticsUserId, analyticsProfile })) }
}
