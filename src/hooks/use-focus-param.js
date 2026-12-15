'use client'

import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { focusTarget } from '@/lib/focus-param'

/**
 * Reads a deep-link focus param (Wave 6 Q38) and scrolls its item into view once.
 *   const focusId = useFocusParam('request', requests.map((r) => r.id))
 *   <Card data-focus-id={r.id} className={cn(focusId === r.id && FOCUS_RING)} />
 * → the id when it names an item on the page, else null. The item carries `data-focus-id`; the scroll runs once per id
 * (a router.refresh() that keeps the id does not scroll again).
 */
export function useFocusParam(key, ids) {
  const id = focusTarget(useSearchParams().get(key), ids)
  const done = React.useRef(null)
  React.useEffect(() => {
    if (!id || done.current === id) return
    done.current = id
    const el = document.querySelector(`[data-focus-id="${CSS.escape(id)}"]`)
    if (!el) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [id])
  return id
}
