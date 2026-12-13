'use client'

import { useSyncExternalStore } from 'react'

/** true/false for a CSS media query; false during SSR. */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** md breakpoint (768): overlays and menus switch to Bottom Sheets below it. */
export const useIsDesktop = () => useMediaQuery('(min-width: 768px)')
