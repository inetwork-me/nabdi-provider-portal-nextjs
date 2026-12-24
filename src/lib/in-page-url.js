// Tab switches that only change the query (`/providers?tab=waiting` on /ar/providers/) don't need the server: the
// static export has no RSC payload for records made in the browser (the `_` placeholder pages → a 404 and a full reload
// on every tab click), and a tab left open across a deploy can't fetch the new build's payload until a hard refresh.
// Next keeps useSearchParams / usePathname in step with window.history.pushState (shallow routing), so a same-page
// tab change pushes the URL itself. Pure, unit-tested.

/**
 * href: an app href without the locale or base path ('/providers/PR-0142?tab=reviews').
 * pathname: the browser's location.pathname ('/nabdi-new-portal-nextjs/ar/providers/PR-0142/').
 * → the URL to push ('/nabdi-new-portal-nextjs/ar/providers/PR-0142/?tab=reviews'), or null when href leaves the page.
 */
export function inPageUrl(href, pathname) {
  if (typeof href !== 'string' || typeof pathname !== 'string' || !href.startsWith('/')) return null
  const [rawPath, rawQuery = ''] = href.split('#')[0].split('?')
  const trim = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : p)
  const m = pathname.match(/^(.*?)\/(ar|en)(\/.*)?$/)
  if (!m) return null
  const current = trim(m[3] || '/')
  if (trim(rawPath) !== current) return null
  return `${pathname}${rawQuery ? `?${rawQuery}` : ''}`
}
