import NextLink from 'next/link'
import { useRouter } from 'next/router'
import { createContext, forwardRef, useContext, useMemo } from 'react'

const LocationContext = createContext(null)
export function MarketingRouter({ path, children }) {
  const location = useMemo(() => {
    const url = new URL(path || '/', 'https://gathos.com')
    const parts = url.pathname.split('/').filter(Boolean)
    return { pathname: url.pathname, search: url.search, hash: url.hash, key: path, params: { slug: parts[1] ? decodeURIComponent(parts[1]) : undefined } }
  }, [path])
  return <LocationContext.Provider value={location}>{children}</LocationContext.Provider>
}
export const Link = forwardRef(function MarketingLink({ to, children, ...props }, ref) {
  const location = useContext(LocationContext)
  // Catalog export bodies also render outside a Next request.
  if (!location) return <a ref={ref} href={to} {...props}>{children}</a>
  return <NextLink ref={ref} href={to} prefetch={false} {...props}>{children}</NextLink>
})
export function useLocation() { return useContext(LocationContext) }
export function useParams() { return useLocation().params }
export function useSearchParams() {
  const location = useLocation()
  const router = useRouter()
  const query = useMemo(() => new URLSearchParams(location.search), [location.search])
  return [query, (next, options = {}) => {
    const value = new URLSearchParams(typeof next === 'function' ? next(query) : next).toString()
    return router[options.replace ? 'replace' : 'push'](`${location.pathname}${value ? `?${value}` : ''}`)
  }]
}
