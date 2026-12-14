'use client'

import * as React from 'react'

/**
 * Demo clock on the client: a Date that starts at the server's `serverNowIso` (nowFor(settings), e.g.
 * '2026-12-13T10:40:00+03:00') and advances with the real time since mount, re-rendering every `stepMs` (1 s).
 * Countdowns («باقي 3:05», «ينتهي بعد 9:42») and count-ups («تنتظر من 25 دقيقة») use it; server rules don't.
 * A new serverNowIso (after router.refresh()) restarts from that value.
 *   const now = useDemoNow(serverNow)   // Date
 */
export function useDemoNow(serverNowIso, { stepMs = 1000 } = {}) {
  // Without a server value the hook starts from the real clock at mount.
  const [mountTime] = React.useState(() => Date.now())
  const base = React.useMemo(() => (serverNowIso ? new Date(serverNowIso).getTime() : mountTime), [serverNowIso, mountTime])
  const [state, setState] = React.useState(() => ({ base, elapsed: 0 }))
  // Reset when the server value changes (derived during render, no effect needed).
  const current = state.base === base ? state : { base, elapsed: 0 }
  if (current !== state) setState(current)

  React.useEffect(() => {
    const mountedAt = Date.now()
    const id = setInterval(() => setState({ base, elapsed: Date.now() - mountedAt }), stepMs)
    return () => clearInterval(id)
  }, [base, stepMs])

  return new Date(base + current.elapsed)
}
