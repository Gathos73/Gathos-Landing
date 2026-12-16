import { useRouter } from 'next/router'
import { MarketingRouter } from '../src/marketing/router.jsx'
import MarketingEffects from '../src/marketing/effects.jsx'
import '../src/index.css'
import '../src/discovery/discovery.css'
import '../src/components/plan-description.css'
import '../src/shared/page-scrollbars.css'

export default function App({ Component, pageProps }) {
  const router = useRouter()
  return <MarketingRouter path={pageProps.path || router.asPath}>
    <MarketingEffects userId={pageProps.analyticsUserId} profile={pageProps.analyticsProfile ?? undefined} />
    <Component {...pageProps} />
  </MarketingRouter>
}
