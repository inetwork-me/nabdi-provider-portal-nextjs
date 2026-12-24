import { describe, expect, it } from 'vitest'
import { inPageUrl } from '@/lib/in-page-url'

// Same-page tab switches push the URL in the browser (lib/in-page-url.js): placeholder pages and tabs left open across
// a deploy kept their tabs dead until a hard refresh.
const BASE = '/nabdi-new-portal-nextjs'

describe('inPageUrl', () => {
  it('same page, new query → the current pathname (base, locale, trailing slash kept) + the new query', () => {
    expect(inPageUrl('/providers?tab=waiting', `${BASE}/ar/providers/`)).toBe(`${BASE}/ar/providers/?tab=waiting`)
    expect(inPageUrl('/providers/PR-0142?tab=reviews', `${BASE}/en/providers/PR-0142/`)).toBe(`${BASE}/en/providers/PR-0142/?tab=reviews`)
    expect(inPageUrl('/bookings?tab=home-visits', '/ar/bookings')).toBe('/ar/bookings?tab=home-visits')
  })
  it('a placeholder page shows the real id in the URL (RestorePath), so the tab stays on that id', () => {
    expect(inPageUrl('/providers/PR-0142?tab=contract', `${BASE}/ar/providers/PR-0142/`)).toBe(`${BASE}/ar/providers/PR-0142/?tab=contract`)
  })
  it('another page → null (normal router navigation)', () => {
    expect(inPageUrl('/providers/PR-0009?tab=reviews', `${BASE}/ar/providers/`)).toBeNull()
    expect(inPageUrl('/providers?tab=new', `${BASE}/ar/providers/requests/PR-0142/`)).toBeNull()
    expect(inPageUrl('https://example.com/x', `${BASE}/ar/x/`)).toBeNull()
    expect(inPageUrl('/x?tab=a', '/no-locale/x')).toBeNull()
  })
})
