'use client'

// Page → header breadcrumb bridge (compact page top: the last crumb is the page title, WAVE1_MAP §2).
// The (app) layout renders the header once; each page declares its crumbs with <PageCrumbs items={...} />.
// items = the FULL trail incl. Home: [{ label: 'الرئيسية', href: '/' }, { label: 'الحجوزات', href: '/bookings' }, { label: 'الطلبات الجديدة' }].
// A page that renders no <PageCrumbs> gets the header's route fallback (Home › module from nav-config).
import * as React from 'react'

const CrumbsContext = React.createContext({ crumbs: null, setCrumbs: () => {} })

export function CrumbsProvider({ children }) {
  const [crumbs, setCrumbs] = React.useState(null)
  const value = React.useMemo(() => ({ crumbs, setCrumbs }), [crumbs])
  return <CrumbsContext.Provider value={value}>{children}</CrumbsContext.Provider>
}

/** The crumbs the current page declared (null = use the route fallback). */
export function usePageCrumbs() {
  return React.useContext(CrumbsContext).crumbs
}

/** Declare this page's crumbs. Renders nothing; clears them when the page unmounts. */
export function PageCrumbs({ items }) {
  const { setCrumbs } = React.useContext(CrumbsContext)
  const key = JSON.stringify(items ?? null)
  React.useEffect(() => {
    // Each declaration is its own array; on unmount clear only if the header still shows OURS, so a loading
    // fallback unmounting after the page has set its crumbs cannot wipe them.
    const mine = JSON.parse(key)
    setCrumbs(mine)
    return () => setCrumbs((current) => (current === mine ? null : current))
  }, [key, setCrumbs])
  return null
}
