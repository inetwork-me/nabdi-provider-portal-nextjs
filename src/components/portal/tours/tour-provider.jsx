'use client'

// Guided-tour engine (Wave 7, WAVE7_PLUMBING D10–D12, map Q22–Q25). DS only: no tour library (the user decided).
// Mounted once in the app layout around the shell, fed by activeTourFor(s) so a running tour resumes after a reload.
//   start(key)  → help/tour-start → { tour, href, steps } → opens the first step's route.
//   Each step   → navigates to the step's route (only when it isn't on screen), waits for [data-tour="<id>"] (first
//                 visible wins; `data-tour-fallback~="<id>"` elements stand in), scrolls it into view, rings it and
//                 opens the popover next to it. No anchor after ANCHOR_WAIT_MS → the popover is centred; an optional
//                 step (a dialog the user didn't open) is skipped instead. A step whose route token had no live row
//                 (route null) shows centred with «ما فيه شي هنا الحين…».
//   Next / Back → help/tour-step { tour, step } (progress per user); «خلصت» → help/tour-end done; «سكّر الجولة» / Esc
//                 → help/tour-end closed. Tours never press a control and never write anything but their progress.
//   Resume      → a tour saved on the server (reload, new tab) wakes only when the user is on its step's route, or presses
//                 «كمّل» in Help (start). It never navigates on load, so the Dashboard is never hijacked. Leaving the
//                 step's page puts it back to sleep.
//   Esc         → the first Esc closes the tour only (a page dialog under the step stays open); the next Esc is the
//                 dialog's. Caught on window in the capture phase, ahead of Radix's document listener.
//   Progress    → counted over the steps that show: an optional step that was skipped (dialog never opened) and one
//                 still ahead whose anchor isn't on the page don't count.
//   Asleep      → no observer, interval or timer runs: only a route change (pathname / search) can wake the tour. Anchor
//                 watching starts when the step's page is on screen and is torn down on sleep, step change and unmount.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useModuleAction } from '@/hooks/use-module-action'
import { notify } from '@/components/nabdi/notify'
import { ANCHOR_WAIT_MS, OPTIONAL_WAIT_MS, ROUTE_WAIT_MS, findAnchor, isEffectivelyLast, routeMatches, stepAfter } from './tour-engine'
import { TourPopover } from './tour-popover'

const TourContext = React.createContext(null)
/** { start(key), pending, active: { tour, step, total } | null } — null outside the provider. */
export const useTour = () => React.useContext(TourContext)

const styleOf = (el) => window.getComputedStyle(el)
const here = () => window.location.search

// Page dialogs / sheets / drawers that trap focus (Radix FocusScope). The popover is re-mounted when one opens under a
// step, so its own focus scope stacks above the dialog's (pausing that trap) and focus moves onto «التالي»: keyboard
// users can reach the tour with a dialog open. Each dialog element gets a small id (layer) for the popover key.
const MODAL = ['dialog-content', 'alert-dialog-content', 'sheet-content', 'drawer-content'].map((s) => `[data-slot="${s}"][data-state="open"]`).join(', ')
const layerIds = new WeakMap()
let nextLayer = 1
function topLayer() {
  const all = document.querySelectorAll(MODAL)
  const el = all[all.length - 1]
  if (!el) return 0
  if (!layerIds.has(el)) layerIds.set(el, nextLayer++)
  return layerIds.get(el)
}

function inView(el) {
  const r = el.getBoundingClientRect()
  return r.top >= 56 && r.bottom <= window.innerHeight - 16 && r.left >= 0 && r.right <= window.innerWidth
}

export function TourProvider({ initial = null, children }) {
  const t = useTranslations('tours.ui')
  const router = useRouter()
  const pathname = usePathname()
  const { run: post } = useModuleAction('help')
  const [tour, setTour] = React.useState(initial) // { tour, step, steps: [{ n, anchor, route, optional }], href }
  const [starting, setStarting] = React.useState(false)
  // A resumed tour sleeps until its route is on screen (see Resume above); a tour started here is awake.
  const [awake, setAwake] = React.useState(!initial)
  const shownRef = React.useRef(new Set()) // step indexes the user actually saw (progress over visible steps)
  // Anchor state of ONE step (stepKey): stale states of an earlier step read as "searching".
  const [found, setFound] = React.useState({ stepKey: null, el: null, status: 'searching', last: false })
  const pathRef = React.useRef(pathname)
  const dirRef = React.useRef(1)
  const returnFocus = React.useRef(null)

  const key = tour?.tour ?? null
  const index = tour?.step ?? 0
  const steps = React.useMemo(() => tour?.steps ?? [], [tour])
  const step = tour ? steps[index] ?? null : null
  const stepKey = tour ? `${key}:${index}` : null
  // Asleep: wake only when the route (pathname + search) lands on the step's own page. Derived from the route, so a
  // sleeping tour needs no watcher at all (a step with no route waits for «كمّل»).
  const search = useSearchParams()?.toString() ?? ''
  const live = Boolean(tour && step && (awake || (step.route != null && routeMatches(step.route, pathname, search))))

  React.useEffect(() => {
    pathRef.current = pathname
  }, [pathname])

  const navigateTo = React.useCallback(
    (route) => {
      if (route && !routeMatches(route, pathRef.current, here())) router.push(route)
    },
    [router],
  )

  const finish = React.useCallback(
    (outcome) => {
      if (!key) return
      post('tour-end', { tour: key, outcome }, { refresh: false, silent: true }).catch(() => {})
      setTour(null)
      // v1.1 #11 (C 2042:18014 / EN 2045:17728): the done toast is drawn with the info icon.
      if (outcome === 'done') notify.info(t('finished.title'), { description: t('finished.body') })
      const back = returnFocus.current
      returnFocus.current = null
      // A page dialog still open under the step keeps focus (its trap resumes): land inside it, not behind it.
      const all = document.querySelectorAll(MODAL)
      const dialog = all[all.length - 1]
      if (dialog) dialog.focus?.({ preventScroll: true })
      else if (back?.isConnected) back.focus?.({ preventScroll: true })
    },
    [key, post, t],
  )

  const go = React.useCallback(
    (dir) => {
      if (!tour) return
      dirRef.current = dir
      const j = stepAfter(tour.steps, tour.step, dir)
      if (j === 'end') return finish('done')
      if (j === 'start') return undefined
      setTour({ ...tour, step: j })
      navigateTo(tour.steps[j]?.route)
      post('tour-step', { tour: tour.tour, step: j }, { refresh: false, silent: true }).catch((e) => {
        // Ended in another tab / reset: stop here too.
        if (e?.code === 'notRunning') setTour(null)
      })
      return undefined
    },
    [tour, finish, navigateTo, post],
  )

  const start = React.useCallback(
    async (tourKey) => {
      setStarting(true)
      try {
        const res = await post('tour-start', { tour: tourKey }, { refresh: false })
        if (!res) return null
        if (!returnFocus.current && typeof document !== 'undefined') returnFocus.current = document.activeElement
        dirRef.current = 1
        shownRef.current = new Set()
        setAwake(true)
        setTour({ tour: res.tour, step: 0, steps: res.steps, href: res.href })
        navigateTo(res.steps?.[0]?.route ?? res.href)
        return res
      } finally {
        setStarting(false)
      }
    },
    [post, navigateTo],
  )

  // Find the step's anchor: on every DOM change (dialogs opening, Suspense content landing) and on a slow interval
  // (layout shifts without mutations). State is only set from these callbacks. Runs only while the tour is live (awake,
  // or its step's route is on screen); asleep, nothing is observed.
  React.useEffect(() => {
    if (!live) return undefined
    const began = Date.now()
    let routeAt = null
    let seen = false
    let scrolled = false
    let raf = 0
    let timer = 0
    let observer = null
    const present = (id) => Boolean(findAnchor(document, id, styleOf))
    const tick = () => {
      raf = 0
      const onRoute = routeMatches(step.route, pathRef.current, here())
      // Woken by the route (resumed from the server): keep it awake until the user leaves the step's page.
      if (!awake) setAwake(true)
      if (routeAt != null && step.route != null && !routeMatches(step.route.split('?')[0], pathRef.current)) {
        // The user left the step's page. Onto the next step's page (they pressed the row the step points at): move on.
        // Anywhere else (sidebar, a link): sleep, don't follow them around.
        const next = steps[index + 1]
        if (next?.route && routeMatches(next.route.split('?')[0], pathRef.current)) {
          routeAt = null
          go(1)
          return
        }
        setAwake(false)
        setFound((f) => (f.stepKey === null ? f : { stepKey: null, el: null, status: 'searching', last: false }))
        return
      }
      if (onRoute && routeAt == null) routeAt = Date.now()
      // Only on the step's own route: the page being left can carry the same id (page-primary on a list and on its
      // detail), and pointing at it would show the step on the wrong page.
      const el = step.route == null || !step.anchor || !onRoute ? null : findAnchor(document, step.anchor, styleOf)
      const last = isEffectivelyLast(steps, index, present)
      // Progress over the steps that show (optional ones count once seen, or when their anchor is up ahead).
      const pos = steps.slice(0, index).filter((s, j) => !s.optional || shownRef.current.has(j)).length + 1
      const total = pos + steps.slice(index + 1).filter((s) => !s.optional || (s.anchor && present(s.anchor))).length
      const layer = topLayer()
      const same = (f, e, status) =>
        f.stepKey === stepKey && f.el === e && f.status === status && f.last === last && f.pos === pos && f.total === total && f.layer === layer
      if (el) {
        seen = true
        if (!scrolled) {
          scrolled = true
          if (!inView(el)) {
            const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
            el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
          }
        }
        shownRef.current.add(index)
        setFound((f) => (same(f, el, 'found') ? f : { stepKey, el, status: 'found', last, pos, total, layer }))
        return
      }
      // A text step (anchor null) or a token with no live row (route null): centred right away.
      const textOnly = step.route == null || !step.anchor
      const waited = routeAt == null ? Date.now() - began >= ROUTE_WAIT_MS : Date.now() - routeAt >= (step.optional ? OPTIONAL_WAIT_MS : ANCHOR_WAIT_MS)
      if (!textOnly && !waited) return
      if (step.optional && !seen && !textOnly) {
        // The dialog this step points at isn't open: skip it in the direction the user was going.
        clearInterval(timer)
        observer.disconnect()
        go(dirRef.current)
        return
      }
      shownRef.current.add(index)
      setFound((f) => (same(f, null, 'missing') ? f : { stepKey, el: null, status: 'missing', last, pos, total, layer }))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    observer = new MutationObserver(schedule)
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-state', 'hidden', 'class', 'style'] })
    timer = setInterval(tick, 300)
    const first = setTimeout(tick, 0)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      if (raf) cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [live, step, steps, index, stepKey, go, awake])

  // Esc (Q24, final pass): the first Esc closes the tour only. Radix dialogs listen on document in the capture phase;
  // window's capture phase runs first, so the dialog under the step stays open and the next Esc is its own.
  const showing = Boolean(live && found.stepKey === stepKey && found.status !== 'searching')
  React.useEffect(() => {
    if (!showing) return undefined
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      e.stopImmediatePropagation()
      finish('closed')
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [showing, finish])

  const current = live && found.stepKey === stepKey ? found : null
  const value = React.useMemo(
    () => ({ start, pending: starting, active: tour ? { tour: tour.tour, step: tour.step, total: tour.steps.length } : null }),
    [start, starting, tour],
  )

  return (
    <TourContext.Provider value={value}>
      {children}
      {tour && step && current && current.status !== 'searching' && (
        <TourPopover
          // A dialog opening under the step re-mounts the popover (focus scope above the dialog's, focus on «التالي»).
          key={current.layer ? `${stepKey}:d${current.layer}` : stepKey}
          tourKey={key}
          index={current.pos - 1}
          total={current.total}
          step={step}
          anchor={current.el}
          noRow={step.route == null}
          last={current.last}
          onNext={() => (current.last ? finish('done') : go(1))}
          onBack={index > 0 ? () => go(-1) : undefined}
          onClose={() => finish('closed')}
        />
      )}
    </TourContext.Provider>
  )
}
