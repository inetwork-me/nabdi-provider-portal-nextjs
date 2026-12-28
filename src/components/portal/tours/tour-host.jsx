'use client'

// Guided tours v2 · runner + context (docs/TOURS.md). Ported from Nabdi Supply v1.2 (src/components/tours/tour-host.jsx).
// A ring on the next real control (dim around it) and a card that says what to do. The user does it; the tour notices
// (click, filled field, page change, dialog opened / closed) and moves on, across pages and dialogs, until the task is
// done. It takes the user to each step's page, never stops half-way (a step it can't show is explained and Next carries
// on) and saves progress per user (prefs.tours through help/tour-start · tour-step · tour-end).
// DS parts only: the card is a Popover surface (bg-popover, border, shadow-lg, rounded-xl) with IconTile, Badge,
// Progress and Button (Outline for every non-primary button). Arabic: primary rightmost; English: primary last.
//
// Mounted once by the app layout (<TourProvider>), fed by the session (user, role's tour keys) and activeTourFor (a tour
// running on the server). Start one with useTours().start(key) (or useTourStart()). The run lives in sessionStorage
// (survives page changes and reloads in this tab). A tour found only on the server (another tab, a new session) sleeps
// until the user is on its step's page or presses «كمّل» in Help: it never hijacks the Dashboard.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { createPortal } from 'react-dom'
import { DismissableLayer } from 'radix-ui/internal'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { postAction } from '@/lib/client/api'
import { primaryRightmost } from '@/lib/reading-order'
import { ROLES, ROLE_LABELS } from '@/lib/domain/roles'
import { TOURS, tourRoles } from '@/lib/domain/tours'
import { useModuleAction } from '@/hooks/use-module-action'
import { IconTile } from '@/components/portal/icon-tile'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  advanceRun,
  backRun,
  canPressNext,
  clickCompletes,
  dockSide,
  isFilled,
  matchRoute,
  onMissing,
  pillSpot,
  placeCard,
  progressOf,
  restoreRun,
  roleBadges,
  runFromServer,
  showRing as ringShows,
  stepAside,
  targetSelector,
  targetSelectors,
  pressSelectors,
  tourForPage,
  wakeRoute,
} from './logic'

export const RUN_KEY = 'pp.tour.run'

/* ------------------------------------------------------------------ context */

const TourContext = React.createContext(null)

/**
 * Tours for the signed-in user: { ready, available (keys), start(key), resume(key), pending, active, forPage(pathname),
 * suggested (keys), done (keys), card (tourCard for the «كل الجولات» Sheet) }. null
 * outside the app shell (the DS showcase).
 */
export function useTours() {
  return React.useContext(TourContext)
}
/** Wave 7 name, kept for callers: { start(key), pending, active: { tour, step, total } | null }. */
export const useTour = useTours

/** Copy of a tour (tours › <key>). Step copy: title, text, missing (optional: the note when the step is explained). */
export function useTourText(key) {
  const t = useTranslations('tours')
  if (!key) return null
  return {
    title: t(`${key}.title`),
    done: t.has(`${key}.done`) ? t(`${key}.done`) : t('ui.finished.body'),
    step: (k) => ({
      title: t.has(`${key}.steps.${k}.title`) ? t(`${key}.steps.${k}.title`) : t(`${key}.title`),
      text: t.has(`${key}.steps.${k}.text`) ? t(`${key}.steps.${k}.text`) : '',
      missing: t.has(`${key}.steps.${k}.missing`) ? t(`${key}.steps.${k}.missing`) : null,
    }),
  }
}

/** Role badges of a tour ({ role, scope }[] from tourRoles) as labels, with the scope word for partial roles. */
export function useRoleBadges() {
  const locale = useLocale()
  const t = useTranslations('tours.ui')
  return React.useCallback(
    (roles) =>
      roleBadges(roles, {
        labels: Object.fromEntries(ROLES.map((r) => [r, ROLE_LABELS[r]?.[locale] ?? r])),
        scopeWord: (s) => (t.has(`scope.${s}`) ? t(`scope.${s}`) : s),
        everyone: t('everyone'),
        allRoles: ROLES.length,
      }),
    [locale, t],
  )
}

const readRun = () => {
  try {
    return JSON.parse(sessionStorage.getItem(RUN_KEY) ?? 'null')
  } catch {
    return null
  }
}
const saveRun = (r) => {
  try {
    if (r) sessionStorage.setItem(RUN_KEY, JSON.stringify(r))
    else sessionStorage.removeItem(RUN_KEY)
  } catch {}
}

/**
 * value = { userId, available: [tour key] (toursFor(role, hiddenModules) on the server), suggested: [tour key] (the
 * role's suggested tours), done: [tour key] (finished by this user), card: tourCardFor(s) (the «كل الجولات» Sheet) };
 * initial = activeTourFor(s). Without a userId tours stay idle.
 */
export function TourProvider({ value, initial = null, children }) {
  const { userId = null, available = [], suggested: suggestedIn = [], done: doneIn = [], card = null } = value ?? {}
  const availableKey = available.join(',')
  const keys = React.useMemo(() => (availableKey ? availableKey.split(',') : []), [availableKey])
  const suggestedKey = suggestedIn.join(',')
  const suggested = React.useMemo(() => (suggestedKey ? suggestedKey.split(',') : []), [suggestedKey])
  // Done = the server's list + tours finished in this tab since (tour-end saves without a refresh).
  const [finished, setFinished] = React.useState([])
  const doneKey = [...new Set([...doneIn, ...finished])].join(',')
  const done = React.useMemo(() => (doneKey ? doneKey.split(',') : []), [doneKey])
  const { run: post, pending } = useModuleAction('help')
  const router = useRouter()
  const [run, setRunState] = React.useState(null)
  const cur = React.useRef(null)
  // Progress posts go one after the other (a fast click + Next must not land out of order); a failed save only costs
  // the resume point, the run goes on.
  const queue = React.useRef(Promise.resolve())
  const save = React.useCallback((name, body) => {
    queue.current = queue.current.then(() => postAction(`/api/actions/help/${name}`, body)).catch(() => {})
  }, [])

  const apply = React.useCallback((r) => {
    cur.current = r
    saveRun(r)
    setRunState(r)
  }, [])

  // Mount (and the dev «sign in as» switch): this tab's run when the server still runs the same tour (or it just
  // finished: the done card stays), else the server's run, asleep. Later server re-renders (router.refresh after an
  // action, a branch switch) never reset a run in progress.
  const boot = React.useRef({ initial, keys })
  React.useLayoutEffect(() => {
    boot.current = { initial, keys }
  })
  React.useEffect(() => {
    if (!userId) return
    const { initial: server, keys: mine } = boot.current
    const saved = restoreRun(readRun(), mine)
    // A run is matched by the id the server gave it at tour-start (the demo clock can give two runs the same time).
    const same = saved && saved.userId === userId && (saved.status === 'done' ? !server || server.tour === saved.key : server && server.tour === saved.key && !!server.runId && server.runId === saved.runId)
    const r = same ? { ...saved, asleep: false } : runFromServer(server, userId)
    cur.current = r
    saveRun(r)
    setRunState(r)
  }, [userId])

  const set = React.useCallback(
    (r) => {
      const was = cur.current
      if (!was || was.key !== r.key) return
      if (r.status === 'done' && was.status !== 'done') {
        save('tour-end', { tour: r.key, outcome: 'done' })
        setFinished((f) => (f.includes(r.key) ? f : [...f, r.key]))
      }
      else if (r.status === 'active' && r.i !== was.i) save('tour-step', { tour: r.key, step: r.i })
      // at = the page the current step was last shown on («كمّل» goes back there); a stale run object keeps it.
      apply({ ...r, at: r.at?.i === r.i ? r.at : was.at, userId })
    },
    [apply, save, userId],
  )
  const end = React.useCallback(
    (how) => {
      const was = cur.current
      if (how === 'exit' && was && was.status === 'active') save('tour-end', { tour: was.key, outcome: 'closed' })
      apply(null)
    },
    [apply, save],
  )

  const start = React.useCallback(
    async (key) => {
      const res = await post('tour-start', { tour: key }, { refresh: false })
      if (!res) return null
      const r = { key: res.tour, i: 0, status: 'active', steps: res.steps, startedAt: res.startedAt ?? '', runId: res.runId ?? '', userId, explain: null, quick: false, partial: false, asleep: false }
      apply(r)
      // The runner takes the user to the first step's page; with no page at all (a token without a row) open the start.
      if (!res.steps?.[0]?.route && res.href) router.push(res.href)
      return res
    },
    [post, apply, router, userId],
  )
  const wake = React.useCallback(() => {
    const was = cur.current
    if (was?.asleep) apply({ ...was, asleep: false })
  }, [apply])
  const noteAt = React.useCallback(
    (i, path) => {
      const was = cur.current
      if (was && was.status === 'active' && was.i === i && was.at?.path !== path) apply({ ...was, at: { i, path } })
    },
    [apply],
  )
  // «كمّل» on a running tour: carry on from its step (awake, on the page it was shown on), never from step 1.
  const resume = React.useCallback(
    (key) => {
      const was = cur.current
      if (!was || was.key !== key || was.status !== 'active') return start(key)
      const route = was.at?.i === was.i ? was.at.path : wakeRoute(was.steps, was.i)
      apply({ ...was, asleep: false })
      if (route) router.push(route)
      return Promise.resolve({ tour: key })
    },
    [apply, router, start],
  )

  const api = React.useMemo(
    () => ({
      ready: !!userId,
      available: keys,
      start,
      resume,
      pending,
      active: run && run.status === 'active' ? { tour: run.key, step: run.i, total: run.steps.length } : null,
      forPage: (pathname) => tourForPage(TOURS, keys, pathname),
      suggested,
      done,
      card,
    }),
    [userId, keys, start, resume, pending, run, suggested, done, card],
  )

  return (
    <TourContext.Provider value={api}>
      {children}
      {userId && run && <TourGate run={run} set={set} end={end} wake={wake} start={start} noteAt={noteAt} />}
    </TourContext.Provider>
  )
}

/** An asleep run shows only once the user is on its step's page (path only; the query may differ). */
function TourGate({ run, set, end, wake, start, noteAt }) {
  const pathname = usePathname()
  const route = run.asleep ? wakeRoute(run.steps, run.i) : null
  const onPage = !run.asleep || (route != null && matchRoute(pathname, '', route.split('?')[0]))
  React.useEffect(() => {
    if (run.asleep && onPage) wake()
  }, [run.asleep, onPage, wake])
  if (run.asleep) return null
  return <TourRunner key={`${run.key}:${run.runId || run.startedAt}`} run={run} set={set} end={end} start={start} noteAt={noteAt} />
}

/* ------------------------------------------------------------------ DOM helpers */

const visible = (el) => {
  if (!el || !(el instanceof HTMLElement)) return false
  const r = el.getBoundingClientRect()
  // Next keeps left routes alive in a hidden <Activity> (display: none): their copies have no box and never match.
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}
const findSel = (selector) => {
  try {
    return [...document.querySelectorAll(selector)].find(visible) ?? null
  } catch {
    return null
  }
}
/** The step's target on screen: the first visible match of the target, its stand-ins, then the ⋯ that holds it. */
const findTarget = (target) => {
  for (const sel of targetSelectors(target)) {
    const el = findSel(sel)
    if (el) return el
  }
  return null
}
/** The nearest earlier step whose target is on screen now (the button that opened a dialog), or null. */
function lastShown(steps, i) {
  for (let j = i - 1; j >= 0; j--) if (steps[j].target && findTarget(steps[j].target)) return j
  return null
}
const FIELD = 'input:not([type=hidden]), textarea, button[role=combobox], button[aria-haspopup=dialog], [role=checkbox], [role=switch]'
/** What an input step's target holds: the field itself or the first field inside it. */
const isChecked = (b) => (b instanceof HTMLInputElement ? b.checked : b.getAttribute('aria-checked') === 'true' || b.dataset.state === 'checked')
function fieldOf(el) {
  // A list of boxes (branches, services…): filled once any box is ticked, not only the first (2026-12-28).
  if (!el.matches(FIELD)) {
    const boxes = el.querySelectorAll('input[type=checkbox], [role=checkbox]')
    if (boxes.length > 1) return { kind: 'check', checked: [...boxes].some(isChecked) }
  }
  const f = el.matches(FIELD) ? el : el.querySelector(FIELD)
  if (!f) return { kind: 'none' }
  if (f instanceof HTMLInputElement && (f.type === 'checkbox' || f.type === 'radio')) return { kind: 'check', checked: f.checked }
  if (f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement) return { kind: 'text', value: f.value }
  const role = f.getAttribute('role')
  if (role === 'checkbox' || role === 'switch') return { kind: 'check', checked: f.getAttribute('aria-checked') === 'true' || f.dataset.state === 'checked' }
  if (f.hasAttribute('data-placeholder')) return { kind: 'select', placeholder: true }
  const value = (f.textContent ?? '').trim()
  return { kind: 'select', placeholder: !value, value }
}
const OFF = ':disabled, [aria-disabled="true"]'
/** A disabled control, or a wrapper (data-tour on a box round the button) whose every button is disabled. */
function isOff(el) {
  if (el.matches(OFF)) return true
  if (el.matches('button, a, input, select, textarea')) return false
  const btns = [...el.querySelectorAll('button')]
  return btns.length > 0 && btns.every((b) => b.matches(OFF))
}
const sameRect = (a, b) => !!a && !!b && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height
/** Overlays the tour must never paint over: sheets, dialogs (Radix + vaul), and anything in a Radix popper. */
const LAYERS = '[role=dialog], [role=alertdialog], [data-vaul-drawer], [data-radix-popper-content-wrapper]'
/** A save that didn't go through shows why: a field error or an invalid field in the dialog (or form) of `el`. */
function saveFailed(el) {
  const box = el.closest('[role=dialog], [role=alertdialog], form') ?? el.parentElement
  return !!box?.querySelector('[data-slot="field-error"], [aria-invalid="true"]')
}
const boxOf = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })
function openLayers(target) {
  // A layer playing its close animation (data-state=closed) no longer counts.
  const closing = (n) => n.getAttribute('data-state') === 'closed' || !!n.querySelector(':scope > [data-state=closed]')
  // A tooltip is not a layer to step aside for: after a dialog closes, focus returns to an icon button and its tooltip
  // opened, folding the card to a pill with no Next until the user moved focus (V1.4, as in the Main Portal).
  const tip = (n) => !!n.querySelector('[data-slot="tooltip-content"]')
  const all = [...document.querySelectorAll(LAYERS)].filter((n) => visible(n) && !n.closest('[data-tour-host]') && !closing(n) && !tip(n))
  const outer = all.filter((n) => !all.some((o) => o !== n && o.contains(n)))
  return outer.map((n) => ({ box: boxOf(n.getBoundingClientRect()), holdsTarget: !!target && n.contains(target) }))
}
/** Something other than the target is on top of its middle: no ring over it. */
function coveredAt(el) {
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > window.innerHeight) return false
  const x = Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1)
  const y = Math.min(Math.max(r.top + r.height / 2, 1), window.innerHeight - 1)
  const hit = document.elementsFromPoint(x, y).find((n) => !n.closest('[data-tour-host]'))
  return !!hit && !el.contains(hit) && !hit.contains(el)
}
const DIALOGS = '[role=dialog], [role=alertdialog], [data-vaul-drawer]'
const HEADERS = '[data-slot=dialog-header], [data-slot=sheet-header], [data-slot=alert-dialog-header], [data-slot=drawer-header]'
const TITLES = '[data-slot=dialog-title], [data-slot=sheet-title], [data-slot=alert-dialog-title], [data-slot=drawer-title]'
function dialogFrame(el) {
  const d = el?.parentElement?.closest(DIALOGS)
  if (!d || d.closest('[data-tour-host]')) return null
  const head = d.querySelector(HEADERS) ?? d.querySelector(TITLES)
  const header = head && visible(head) && !head.contains(el) ? boxOf(head.getBoundingClientRect()) : null
  return { box: boxOf(d.getBoundingClientRect()), header }
}
const toastBoxes = () => [...document.querySelectorAll('[data-sonner-toast]')].filter(visible).map((n) => boxOf(n.getBoundingClientRect()))
/** Opens a list on pointerdown (Radix Select, menus, popovers): the click that follows never lands on it. */
const POPUP_TRIGGER = '[role=combobox], [aria-haspopup]'
// Events that show the user worked a field themselves (an input step's value change counts only after one).
const TOUCH_EVENTS = ['pointerdown', 'keydown', 'input', 'change', 'click']
// Controls that use the arrow keys themselves: the tour leaves them alone.
const ARROW_WIDGETS = '[role=radiogroup], [role=listbox], [role=menu], [role=tablist], [role=slider], [role=grid]'
const offSideways = (r) => r.left < 0 || r.right > window.innerWidth
/** The nearest box that scrolls sideways (a wide table's wrapper), or null. */
function sideScroller(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const o = getComputedStyle(p).overflowX
    if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth) return p
  }
  return null
}
/** A row wider than its scroller: ring only its visible part. */
function clipTo(r, box) {
  const b = box.getBoundingClientRect()
  const left = Math.max(r.left, b.left)
  const right = Math.min(r.right, b.right)
  return { left, right, top: r.top, bottom: r.bottom, width: Math.max(0, right - left), height: r.height, x: left, y: r.top }
}

/* ------------------------------------------------------------------ runner */

const CARD_W = 340
const GAP = 12
const PAD = 6

function TourRunner({ run, set, end, start, noteAt }) {
  const t = useTranslations('tours.ui')
  const text = useTourText(run.key)
  const badgesOf = useRoleBadges()
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const steps = run.steps
  const step = steps[run.i]
  const [rect, setRect] = React.useState(null)
  // On the way to the step's page: the card waits (hidden, no «التالي») until the page is there.
  const [moving, setMoving] = React.useState(false)
  const [filled, setFilled] = React.useState(false)
  const [aside, setAside] = React.useState(false)
  const [avoid, setAvoid] = React.useState([])
  const [keep, setKeep] = React.useState([])
  const [frame, setFrame] = React.useState(null)
  // The modal (dialog/sheet) holding the target: aria-modal hides the card from assistive tech, so the step is mirrored inside it.
  const [modal, setModal] = React.useState(null)
  const [covered, setCovered] = React.useState(false)
  const [cardH, setCardH] = React.useState(220)
  const [cardW, setCardW] = React.useState(CARD_W)
  const [vp, setVp] = React.useState({ w: 1440, h: 900 })
  const cardRef = React.useRef(null)
  const hostRef = React.useRef(null)
  React.useEffect(() => {
    const el = hostRef.current
    if (!el) return
    el.dispatchEvent(new Event('radix-aria-hidden-exclude-mount', { bubbles: true, composed: true }))
    return () => el.dispatchEvent(new Event('radix-aria-hidden-exclude-unmount', { bubbles: true, composed: true }))
  }, [])
  const live = React.useRef({ run, filled, pathname })
  // A press on the NEXT step's `gone` button made from a manual / filled-input step moves the tour on first; the gone
  // step's own listener isn't there yet, so the press is remembered here (step index) and the gone step starts pressed.
  const prePressed = React.useRef(null)
  // The page the runner is taking the user to for this step: until the URL matches, the step must not ring (or count as
  // missing) a control with the same data-tour on the page being left (Help's own page-primary while router.push runs).
  const routing = React.useRef(null)
  React.useLayoutEffect(() => {
    live.current = { run, filled, pathname }
  })
  const routed = React.useRef(null)
  const active = run.status === 'active'

  const go = React.useCallback(
    (by) => {
      // Not before the step's page is there (a press on the old page would skip a step nobody saw).
      if (routing.current && routing.current.i === live.current.run.i) return
      set(advanceRun(live.current.run, by))
    },
    [set],
  )
  // Next on an explained step: a step that would have changed the page opens that page, then the tour moves on.
  const nextExplained = React.useCallback(() => {
    const s = live.current.run.steps[live.current.run.i]
    if (s?.advanceOn === 'route' && s.path) router.push(s.path)
    go(1)
  }, [go, router])

  React.useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight })
    on()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  // A step whose route or path names a row that isn't there (a :token with no live data): explained at once.
  React.useEffect(() => {
    const r = live.current.run
    if (active && step?.noRow && r.explain !== r.i) set(onMissing(r))
  }, [run.i, active, step, set])

  // Take the user to the step's page (once per step).
  React.useEffect(() => {
    if (!active || !step?.route) return
    const id = `${run.i}`
    if (routed.current === id) return
    // Marked even when the user is already there: leaving the page as part of the step (a click that opens another
    // page) must not send them back.
    routed.current = id
    if (!matchRoute(pathname, window.location.search, step.route)) {
      routing.current = { i: run.i, route: step.route, at: Date.now() }
      queueMicrotask(() => setMoving(routing.current?.i === run.i))
      router.push(step.route)
    }
  }, [run.i, active, step?.route, pathname, router])

  // Follow the target: find it, track its box, and watch for the step being done.
  React.useEffect(() => {
    if (!active || !step) return
    const sel = step.target ? targetSelector(step.target) : null
    let started = Date.now()
    // Right after an explained step (its data wasn't there) the next ones don't make the user wait the full time.
    const wait = live.current.run.quick ? Math.min(1500, step.waitFor ?? 6000) : step.waitFor ?? 6000
    let seen = false
    let goneTicks = 0
    let wasOn = false
    let scrolled = false
    let initial = null
    let touched = false
    let last = undefined
    let lastAvoid = ''
    let lastKeep = ''
    let lastFrame = ''
    let sideScroll = 0
    const next = steps[run.i + 1]
    const avoidSel = step.avoid ? targetSelector(step.avoid) : null
    const tick = () => {
      const rt = routing.current
      if (rt && rt.i !== run.i) {
        routing.current = null
        setMoving(false)
      }
      if (rt && rt.i === run.i) {
        if (matchRoute(live.current.pathname, window.location.search, rt.route) || Date.now() - rt.at > 15000) {
          routing.current = null
          setMoving(false)
          started = Date.now() // the wait for the target starts on the new page
        }
        else {
          if (last !== null) {
            last = null
            setRect(null)
          }
          return
        }
      }
      if (step.advanceOn === 'route' && step.path && matchRoute(live.current.pathname, window.location.search, step.path)) return go(1)
      if (step.advanceOn === 'open' && findSel(step.selector)) return go(1)
      const el = step.target ? findTarget(step.target) : null
      const layers = openLayers(el)
      const out = layers.filter((l) => !l.holdsTarget).map((l) => l.box)
      const key = JSON.stringify(out)
      if (key !== lastAvoid) {
        lastAvoid = key
        setAvoid(out)
      }
      setAside(stepAside(layers))
      setCovered(!!el && coveredAt(el))
      const nx = next?.target ? findTarget(next.target) : null
      const av = avoidSel ? findSel(avoidSel) : null
      const kept = [
        ...(nx && nx !== el && !nx.contains(el) && !(el?.contains(nx) ?? false) ? [boxOf(nx.getBoundingClientRect())] : []),
        ...(av && av !== el ? [boxOf(av.getBoundingClientRect())] : []),
        ...toastBoxes(),
      ]
      const kk = JSON.stringify(kept)
      if (kk !== lastKeep) {
        lastKeep = kk
        setKeep(kept)
      }
      const fr = dialogFrame(el)
      const fk = JSON.stringify(fr)
      if (fk !== lastFrame) {
        lastFrame = fk
        setFrame(fr)
      }
      setModal(el?.closest?.('[aria-modal="true"]') ?? null)
      if (!el) {
        if (step.advanceOn === 'gone' && seen && ++goneTicks >= 2) {
          if (pressed) return go(1)
          // Closed some other way (Cancel, Esc): nothing was saved. Back to the step that opened it.
          const back = lastShown(steps, run.i)
          return back === null ? set(onMissing(live.current.run)) : set({ ...live.current.run, i: back, status: 'active' })
        }
        if (last !== null) {
          last = null
          setRect(null)
        }
        // Steps without a target (route/open/manual explanations) never go missing.
        // Not there (no data for it): the step is explained instead, and the tour carries on.
        if (sel && !seen && live.current.run.explain !== live.current.run.i && Date.now() - started > wait) set(onMissing(live.current.run))
        return
      }
      if (!seen) noteAt(run.i, live.current.pathname + window.location.search)
      seen = true
      // A save that didn't close its dialog (an error, a field to fix): the button is usable again, so the press didn't
      // count; closing with Cancel after it is not a save.
      // V1.4: only when the form shows an error. A slow save (the button stays usable while it's on its way) is still
      // the press: dropping it made the tour step back when the dialog closed, so the user saved twice.
      if (pressed && step.advanceOn === 'gone' && Date.now() - pressedAt > 1500 && !isOff(el) && saveFailed(el)) pressed = false
      goneTicks = 0
      // A click step whose button is disabled (role-gated, nothing to act on): optional steps move on, others say so.
      // Only when it has been disabled since the step began: a button that turns disabled after its own click is the
      // step being done, and the click already moves on.
      const off = isOff(el)
      if (!off) wasOn = true
      const blocked = step.advanceOn === 'click' && off && !wasOn
      const cur = live.current.run
      if (blocked && cur.explain !== cur.i && (step.optional || Date.now() - started > wait)) return set(onMissing(cur))
      // The real thing is here: back to doing the step (ring, waiting for the click). A step with no live row stays explained.
      if (!blocked && !step.noRow && (cur.quick || cur.explain === cur.i)) set({ ...cur, quick: false, explain: null })
      if (!scrolled) {
        scrolled = true
        const smooth = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        const tall = window.innerWidth < 768 && el.getBoundingClientRect().height > window.innerHeight * 0.4
        if (tall) {
          const prev = el.style.scrollMarginTop
          el.style.scrollMarginTop = '72px'
          el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: smooth })
          el.style.scrollMarginTop = prev
        } else {
          const r0 = el.getBoundingClientRect()
          // Already in view (below the sticky header): leave the page where it is.
          if (r0.top < 64 || r0.bottom > window.innerHeight - 16) el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: smooth })
        }
      }
      let r = el.getBoundingClientRect()
      const scroller = sideScroller(el)
      if (scroller && r.width > scroller.clientWidth) r = clipTo(r, scroller)
      else if (offSideways(r) && Date.now() - sideScroll > 1000) {
        sideScroll = Date.now()
        el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' })
        r = el.getBoundingClientRect()
      }
      if (!sameRect(r, last ?? null)) {
        last = r
        setRect(r)
      }
      if (step.advanceOn === 'input') {
        const f = fieldOf(el)
        const ok = isFilled(f, step.match)
        setFilled(ok)
        // Picking from a list or ticking a box is a finished action; typed text waits for Enter or Next.
        const sig = JSON.stringify(f)
        if (initial === null) initial = sig
        // Only after the user touched the field: a list that loads with a preset value is not the step done.
        else if (ok && touched && f.kind !== 'text' && sig !== initial) return go(1)
      }
    }
    // A `gone` step is done only when its button was pressed (or its form sent): a closed dialog alone is not a save.
    let pressed = prePressed.current === run.i
    let pressedAt = pressed ? Date.now() : 0
    prePressed.current = null
    const onPress = (e) => {
      if (!sel || !(e.target instanceof Element)) return
      if (e.type === 'submit' ? e.target.querySelector(sel) : e.target.closest(sel)) {
        pressed = true
        pressedAt = Date.now()
      }
    }
    const watch = step.advanceOn === 'gone'
    if (watch) for (const ev of ['click', 'submit']) document.addEventListener(ev, onPress, true)
    const onTouch = (e) => {
      if (sel && e.target instanceof Element && e.target.closest(sel)) touched = true
    }
    const feel = step.advanceOn === 'input'
    if (feel) for (const ev of TOUCH_EVENTS) document.addEventListener(ev, onTouch, true)
    tick()
    const id = window.setInterval(tick, 150)
    return () => {
      window.clearInterval(id)
      if (watch) for (const ev of ['click', 'submit']) document.removeEventListener(ev, onPress, true)
      if (feel) for (const ev of TOUCH_EVENTS) document.removeEventListener(ev, onTouch, true)
    }
  }, [run.i, active, step, steps, go, set, noteAt])

  // Clicks on the target (or the next step's target after a filled field) and keys.
  React.useEffect(() => {
    if (!active) return
    let handled = null
    const onPress = (el, popupOnly) => {
      if (!el || el.closest('[data-tour-host]')) return
      if (popupOnly && !el.closest(POPUP_TRIGGER)) return
      const { run: r, filled: ok } = live.current
      if (handled && handled.i === r.i && Date.now() - handled.at < 800) return
      const hits = (target) => pressSelectors(target).some((sel) => {
        try {
          return !!el.closest(sel)
        } catch {
          return false
        }
      })
      const n = clickCompletes(r.steps, r.i, hits, ok)
      if (!n) return
      const cur = r.steps[r.i]
      const nxt = r.steps[r.i + 1]
      const onCur = cur?.advanceOn === 'click' && cur.target && hits(cur.target)
      if (!onCur && nxt?.advanceOn === 'gone' && nxt.target && hits(nxt.target)) prePressed.current = r.i + 1
      handled = { i: r.i, at: Date.now() }
      // The language switch remounts the [locale] layout (and this runner) within the 80 ms: move on at once, or the
      // step is lost and the user is asked to switch again (V1.4, as in the Main Portal).
      if (el.closest('[data-slot="language-switch"]')) return go(n)
      // Let the app handle the click first (open the dialog, send the action), then move on.
      window.setTimeout(() => go(n), 80)
    }
    const onClick = (e) => onPress(e.target instanceof Element ? e.target : null, false)
    const onDown = (e) => {
      if (e.pointerType !== 'touch') onPress(e.target instanceof Element ? e.target : null, true)
    }
    const onKey = (e) => {
      const { run: r, filled: ok } = live.current
      const s = r.steps[r.i]
      const typing = e.target instanceof Element && e.target.closest('input, textarea, [contenteditable=true], [role=combobox]')
      const forward = e.key === (document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight')
      // Inside a modal the card can't take focus (the modal traps it), so the arrow key moves on from there too.
      const inModal = e.target instanceof Element && e.target.closest('[aria-modal="true"]') && !e.target.closest(ARROW_WIDGETS)
      if (e.key === 'Escape' && !openLayers(null).length && (!typing || e.target.closest('[data-tour-card]'))) end('exit')
      else if ((s?.advanceOn === 'manual' || r.explain === r.i) && !typing && e.target instanceof Element && ((e.key === 'Enter' && (e.target.matches('[data-tour-card]') || e.target === document.body)) || (forward && (e.target.closest('[data-tour-card]') || e.target === document.body || inModal)))) {
        e.preventDefault()
        if (r.explain === r.i) nextExplained()
        else go(1)
      } else if (e.key === 'Enter' && s?.advanceOn === 'input' && r.explain !== r.i && ok && s.target && e.target instanceof Element && e.target.closest(targetSelector(s.target))) {
        // Enter in a field moves the tour on; it must not also send the form before the later steps.
        e.preventDefault()
        window.setTimeout(() => go(1), 80)
      }
    }
    document.addEventListener('click', onClick, true)
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [active, go, end, nextExplained])

  // Escape on the done card closes it.
  React.useEffect(() => {
    if (active) return
    const onKey = (e) => {
      if (e.key === 'Escape') end('close')
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [active, end])

  React.useLayoutEffect(() => {
    if (cardRef.current) {
      setCardH(cardRef.current.offsetHeight)
      setCardW(cardRef.current.offsetWidth)
    }
  }, [run.i, run.status, aside, filled, rect, vp])

  // Focus moves to the card on the first step, and after that only when focus was on the card (Next/Back) or nowhere.
  // A click on the page keeps its focus: taking it would close a menu that is just opening.
  const focusedOnce = React.useRef(false)
  React.useEffect(() => {
    if (aside) return
    const el = cardRef.current
    const a = document.activeElement
    const fromCard = !a || a === document.body || !!a.closest?.('[data-tour-host]')
    if (el && (!focusedOnce.current || fromCard) && !el.contains(a) && !a?.closest?.(LAYERS)) el.focus({ preventScroll: true })
    focusedOnce.current = true
  }, [run.i, run.status, aside])

  const rtl = locale === 'ar'
  const mobile = vp.w < 768
  const { n, total, pct } = progressOf(run)
  const s = text.step(step.key)
  // Explained step: its data isn't there right now, so the card says what happens here and Next carries on.
  const explaining = active && run.explain === run.i
  const waitingForUser = !explaining && step.advanceOn !== 'manual' && !(step.advanceOn === 'input' && filled)
  const pill = aside && active
  const ring = ringShows(active, !!rect, aside, covered)
  const titleId = React.useId()
  const bodyId = React.useId()
  const badges = badgesOf(tourRoles(run.key))
  const stepOf = t('stepOf', { n: String(n), total: String(total) })

  let style = {}
  let place = ''
  if (pill) style = pillSpot(avoid, cardW, cardH, vp.w, vp.h, rtl, mobile)
  else if (!active) place = mobile ? 'inset-x-3 bottom-3' : 'top-1/2 left-1/2 w-95 -translate-x-1/2 -translate-y-1/2'
  else if (mobile) place = dockSide(rect && boxOf(rect), keep, cardH, vp.h) === 'top' ? 'inset-x-3 top-3' : 'inset-x-3 bottom-3'
  else if (!rect) place = 'bottom-6 w-85 end-6'
  else {
    place = 'w-85'
    style = placeCard(boxOf(rect), keep, CARD_W, cardH, vp.w, vp.h, rtl, frame, step.placement ?? null, GAP, PAD)
  }

  const btn = 'max-lg:min-h-11'
  const badgeRow = badges.length > 0 && (
    <ul className="flex flex-wrap gap-1" aria-label={t('rolesLabel')}>
      {badges.map((b) => (
        <li key={b.key}>
          <Badge variant="secondary">{b.label}</Badge>
        </li>
      ))}
    </ul>
  )
  const waitDot = (
    <span className="relative flex size-2 shrink-0" aria-hidden="true">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  )
  const row = (buttons) => <div className="flex flex-wrap items-center justify-end gap-2 pt-1 max-md:*:flex-1">{primaryRightmost(buttons.filter(Boolean), locale)}</div>

  let body
  if (pill) {
    body = (
      <>
        {waitDot}
        <span id={titleId} className="truncate type-caption text-foreground">
          <span className="font-medium tabular-nums">{stepOf}</span>
          <span className="text-muted-foreground"> · {t('waiting')}</span>
        </span>
        <span id={bodyId} className="sr-only">
          {s.title}
        </span>
        <Button variant="outline" size="sm" className={btn} onClick={() => end('exit')}>
          {t('end')}
        </Button>
      </>
    )
  } else if (run.status === 'done') {
    body = (
      <>
        <div className="flex items-start gap-3">
          <IconTile icon="tick-circle" tone="success" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 id={titleId} className="type-title text-foreground">
              {t('doneTitle')}
            </h2>
            <span className="type-caption text-muted-foreground">{text.title}</span>
          </div>
        </div>
        <p id={bodyId} className="type-body-sm text-muted-foreground">
          {text.done}
        </p>
        {run.partial && <p className="type-caption text-muted-foreground">{t('explainedDone')}</p>}
        {row([
          <Button key="close" variant="outline" size="sm" className={btn} onClick={() => end('close')}>
            {t('close')}
          </Button>,
          <Button
            key="again"
            variant="outline"
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              start(run.key)
            }}
          >
            {t('again')}
          </Button>,
          <Button
            key="all"
            size="sm"
            className={btn}
            onClick={() => {
              end('close')
              router.push('/help')
            }}
          >
            {t('allTours')}
          </Button>,
        ])}
      </>
    )
  } else {
    body = (
      <>
        <div className="flex items-center gap-3">
          <IconTile icon="video" size={32} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate type-label-sm text-foreground">{text.title}</span>
            <span className="type-caption text-muted-foreground tabular-nums">{stepOf}</span>
          </div>
        </div>
        <Progress value={pct} aria-label={stepOf} />
        {badgeRow}
        <h2 id={titleId} className="type-title text-foreground">
          {s.title}
        </h2>
        {s.text && (
          <p id={bodyId} className="type-body-sm text-muted-foreground">
            {s.text}
          </p>
        )}
        {explaining && (
          <p className="rounded-lg bg-info-soft px-3 py-2 type-caption text-info-soft-foreground" data-tour-explain="">
            {s.missing ?? (step.noRow ? t('nothingHere') : t('explainNote'))}
          </p>
        )}
        {waitingForUser && (
          <span className="flex items-center gap-2 type-caption text-primary" role="status" aria-live="polite" data-tour-waiting="">
            {waitDot}
            {rect ? t('waiting') : t('looking')}
          </span>
        )}
        {row([
          <Button key="end" variant="outline" size="sm" className={btn} onClick={() => end('exit')}>
            {t('end')}
          </Button>,
          run.i > 0 && (
            <Button key="back" variant="outline" size="sm" className={btn} onClick={() => set(backRun(run))}>
              {t('back')}
            </Button>
          ),
          (explaining || step.advanceOn === 'manual' || step.advanceOn === 'input') && (
            <Button key="next" size="sm" className={btn} disabled={!explaining && !canPressNext(step, filled)} onClick={() => (explaining ? nextExplained() : go(1))}>
              {n === total ? t('finish') : t('next')}
            </Button>
          ),
        ])}
      </>
    )
  }

  const card = (
    <div
      ref={cardRef}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      tabIndex={-1}
      data-tour-card={pill ? 'pill' : run.status}
      data-tour-step={`${run.key}:${step.key}`}
      className={cn(
        'pointer-events-auto absolute border border-border bg-popover text-popover-foreground shadow-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        pill ? 'flex max-w-[calc(100vw-24px)] items-center gap-2 rounded-full py-1.5 ps-3 pe-1.5' : 'flex flex-col gap-3 rounded-xl p-5',
        place,
        moving && 'invisible',
      )}
      style={style}
    >
      {body}
    </div>
  )

  return (
    // Radix modals hide everything else from assistive tech (aria-hidden); `data-radix-aria-hidden-exclude` keeps the
    // tour readable while a dialog is open (hostRef tells an already-open modal that we mounted).
    <div ref={hostRef} className="pointer-events-none fixed inset-0 z-[80] print:hidden" data-tour-host="" data-radix-aria-hidden-exclude="">
      {ring && rect ? (
        <div
          aria-hidden="true"
          data-tour-ring=""
          className="pointer-events-none absolute rounded-xl transition-[left,top,width,height] duration-200 motion-reduce:transition-none"
          style={{
            left: rect.left - PAD,
            top: rect.top - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
            // The ring, then the dim around the cut-out. Never drawn while an overlay is open over the target (stepAside).
            boxShadow: '0 0 0 2px var(--ring), 0 0 0 9999px var(--overlay)',
          }}
        />
      ) : !active ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-overlay" />
      ) : null}
      {/* A dialog under the tour must not close when its card is used (Radix "outside" clicks): the card is a branch of it. */}
      <DismissableLayer.Branch asChild>{card}</DismissableLayer.Branch>
      {modal &&
        active &&
        !pill &&
        createPortal(
          <p role="status" aria-live="polite" className="sr-only" data-tour-mirror="">
            {`${stepOf}: ${s.title}. ${s.text}${step.advanceOn === 'manual' ? ` ${t('keysHint')}` : ''}`}
          </p>,
          modal,
        )}
      <p role="status" aria-live="polite" className="sr-only">
        {/* Inside a modal the mirror above speaks the step: one announcement, not two. */}
        {run.status === 'done' ? t('doneTitle') : modal && active && !pill ? '' : `${stepOf}: ${s.title}`}
      </p>
    </div>
  )
}

