/*
 * Guided tours v2 · pure logic. A tour walks someone through one real task on the real screens: it highlights the next
 * control, says what to do, and moves on by itself once they've done it (a click, a filled field, a page change, a
 * dialog opening or closing). Ported from Nabdi Supply v1.2 (src/components/tours/logic.js), adapted to the portal:
 * portal roles and access levels (roles.js, tours.js: the server plans a tour per role at tour-start), progress in
 * users[].prefs.tours (help/tour-start · tour-step · tour-end). No React, no DOM: unit-tested in
 * tests/unit/tours-logic.test.js. Authoring guide: docs/TOURS.md.
 *
 * Registry: src/lib/domain/tours.js + src/lib/domain/tour-flows/<module>.js. Step:
 *   { key, route?, target?, advanceOn, path?, selector?, match?, optional?, needs?, waitFor?, avoid?, placement? }
 *   copy: messages/<loc>/tours/*.json › <tour key>.{title, done?, steps.<step key>.{title, text, missing?}}
 *
 * advanceOn:
 *   'click'  the target (or anything inside it) is clicked
 *   'input'  the target is filled (text: a value matching `match` if given; a select: a value; a checkbox: checked;
 *            a list of boxes: any ticked)
 *   'route'  the page is at `path` (`?k=v` pairs must also be in the URL)
 *   'open'   `selector` shows up on screen (a sheet or dialog opened)
 *   'gone'   the target was pressed and is now gone (a dialog's confirm button after the dialog closed)
 *   'manual' read-only: the user presses Next (Enter or → too)
 */
import { FLOW_BY_KEY } from '@/lib/domain/roles'

export const ADVANCE = ['click', 'input', 'route', 'open', 'gone', 'manual']

/* ------------------------------------------------------------------ targets */

const RAW = /^[[.#]|\s/
/** Is the target a raw CSS selector (starts with [ . # or has a space) rather than a data-tour id? */
export const isRawTarget = (target) => RAW.test(target)
/** The CSS selector for a step's target: a `data-tour` id, or a raw selector. */
export const targetSelector = (target) => (isRawTarget(target) ? target : `[data-tour="${target}"]`)

/**
 * Wave 7 / v1.1 #9 #11: page actions hidden below 1024 live in the ⋯ «المزيد» menu (PageActions `<prefix>-more`). A step
 * on one of them points at the ⋯ when the button itself isn't visible.
 */
export const MORE_STANDINS = { 'page-secondary': ['page-more'], 'page-export': ['page-more'], 'greeting-secondary': ['greeting-more', 'page-more'] }
/**
 * Selectors to try for a target, in order: the target itself, elements that stand in for it (`data-tour-fallback~=id`),
 * then the ⋯ menu that holds a hidden page action. The runner takes the first VISIBLE match of the first selector that has one.
 */
export function targetSelectors(target) {
  if (!target) return []
  if (isRawTarget(target)) return [target]
  return [`[data-tour="${target}"]`, `[data-tour-fallback~="${target}"]`, ...(MORE_STANDINS[target] ?? []).map((m) => `[data-tour="${m}"]`)]
}

/**
 * Selectors whose press DOES the step: the target and its stand-ins, not the ⋯ menu that holds it. Pressing ⋯ only
 * opens the menu; the folded row there carries the slot id (page-top MoreMenu) and is the press that counts (V1.4).
 */
export function pressSelectors(target) {
  if (!target) return []
  if (isRawTarget(target)) return [target]
  return [`[data-tour="${target}"]`, `[data-tour-fallback~="${target}"]`]
}

/* ------------------------------------------------------------------ routes */

const norm = (p) => (p && p.length > 1 ? p.replace(/\/+$/, '') : p || '/')

/** Does the current page match a step route? `path` may carry `?k=v` pairs that must all be present. */
export function matchRoute(pathname, search, path) {
  if (!path) return false
  const [want, query] = path.split('?')
  if (norm(pathname) !== norm(want)) return false
  if (!query) return true
  const have = new URLSearchParams(search)
  return [...new URLSearchParams(query)].every(([k, v]) => have.get(k) === v)
}

/** A page pattern ('/bookings', '/settings/*', '/bookings/:id') matches a pathname (no locale). */
export function matchPage(pathname, pattern) {
  const p = norm(pathname).split('/')
  const w = norm(pattern.split('?')[0]).split('/')
  if (w[w.length - 1] === '*') return p.length >= w.length - 1 && w.slice(0, -1).every((s, i) => s === p[i] || s.startsWith(':'))
  return p.length === w.length && w.every((s, i) => s === p[i] || (s.startsWith(':') && !!p[i]))
}

/** The quick-tour page patterns of a tour: its `pages`, else its first step's route (tokens read as `:id` patterns). */
export const pagesOf = (tour) => tour?.pages ?? (tour?.steps?.[0]?.route ? [tour.steps[0].route.split('?')[0]] : [])

/* ------------------------------------------------------------------ filled */

/** Is an input step's target filled? f = {kind:'text',value} | {kind:'select',placeholder,value} | {kind:'check',checked} | {kind:'none'} */
export function isFilled(f, match) {
  if (f.kind === 'text') {
    const v = f.value.trim()
    if (!v) return false
    if (!match) return true
    try {
      return new RegExp(match, 'i').test(v)
    } catch {
      return true
    }
  }
  if (f.kind === 'select') return !f.placeholder
  if (f.kind === 'check') return f.checked
  return false
}

/** Can the user press Next on this step? Manual steps always; input steps once filled (or when optional). */
export function canPressNext(step, filled) {
  if (step.advanceOn === 'manual') return true
  if (step.advanceOn === 'input') return filled || !!step.optional
  return false
}

/**
 * A click on the *next* step's target while this step could be passed (a read-only step, a filled or optional field)
 * finishes this one too. If the next step is a click step the click finishes it as well (2); otherwise the tour moves
 * onto it (1). Returns how many steps the click completes from `i` (0 = not ours).
 */
export function clickCompletes(steps, i, hits, filled) {
  const cur = steps[i]
  if (!cur) return 0
  if (cur.advanceOn === 'click' && cur.target && hits(cur.target)) return 1
  const nxt = steps[i + 1]
  if (!nxt?.target || !hits(nxt.target) || !canPressNext(cur, filled)) return 0
  return nxt.advanceOn === 'click' ? 2 : 1
}

/* ------------------------------------------------------------------ access (the server decides; the client gets the keys) */

/**
 * «جولة سريعة»: the first tour this user can run (`available` = keys from the server: toursFor(role, hiddenModules))
 * for this page. Exact `pages` first ('/bookings/:id' must not win '/bookings/list' from the tour that names it), then
 * patterns, in registry order. null when no tour matches.
 */
export function tourForPage(all, available, pathname) {
  const ok = all.filter((t) => available.includes(t.key))
  const exact = (p) => !p.includes(':') && !p.endsWith('*')
  return ok.find((t) => pagesOf(t).some((p) => exact(p) && matchPage(pathname, p))) ?? ok.find((t) => pagesOf(t).some((p) => matchPage(pathname, p))) ?? null
}

/* ------------------------------------------------------------------ runs */

/**
 * A run = { key, i, status: 'active'|'done', steps (the server's plan for this user: tokens resolved), startedAt,
 *   userId, explain?, quick?, partial?, asleep? }.
 * explain = the index of a step being explained (its data wasn't there); quick = the next steps wait less; partial = at
 * least one step was only explained (the done card says so); asleep = resumed from the server (another tab, a new
 * session): it shows only once the user is on the step's page. A tour never stops half-way.
 */
export function restoreRun(saved, available) {
  if (!saved || typeof saved !== 'object' || typeof saved.key !== 'string' || !Array.isArray(saved.steps) || !saved.steps.length) return null
  if (!available.includes(saved.key)) return null
  const i = Math.max(0, Math.min(saved.steps.length - 1, Math.floor(Number(saved.i) || 0)))
  const explain = typeof saved.explain === 'number' ? saved.explain : null
  return {
    key: saved.key,
    i,
    status: saved.status === 'done' ? 'done' : 'active',
    steps: saved.steps,
    startedAt: saved.startedAt ?? '',
    runId: saved.runId ?? '',
    at: saved.at && typeof saved.at.path === 'string' && saved.at.path.startsWith('/') && !saved.at.path.startsWith('//') ? { i: Number(saved.at.i), path: saved.at.path } : null,
    userId: saved.userId ?? null,
    explain,
    quick: !!saved.quick || explain === i,
    partial: !!saved.partial || explain === i,
    asleep: !!saved.asleep,
  }
}

/** The run of a tour the server says is running (activeTourFor): asleep until the user is on its step's page. */
export const runFromServer = (active, userId) =>
  active?.tour && active.steps?.length
    ? { key: active.tour, i: active.step ?? 0, status: 'active', steps: active.steps, startedAt: active.startedAt ?? '', runId: active.runId ?? '', userId, explain: null, quick: false, partial: false, asleep: true }
    : null

/** The page an asleep run wakes on: the route of step i, or of the nearest earlier step that has one. */
export function wakeRoute(steps, i) {
  for (let j = i; j >= 0; j--) if (steps[j]?.route) return steps[j].route
  return null
}

/** Move on from step `i` by `by` steps: the next step, or done after the last. */
export function advanceRun(run, by = 1) {
  const i = run.i + by
  return i >= run.steps.length ? { ...run, i: run.steps.length - 1, status: 'done' } : { ...run, i, status: 'active' }
}
/** Back one step (never before the first). */
export const backRun = (run) => ({ ...run, i: Math.max(0, run.i - 1), status: 'active' })

/**
 * When a step can't be done (its target isn't there, its button is disabled by the data, or its route token had no
 * row): optional steps are skipped; others are explained (the card says what happens there, Next carries on).
 */
export function onMissing(run) {
  return run.steps[run.i]?.optional ? advanceRun(run) : { ...run, status: 'active', explain: run.i, quick: true, partial: true }
}

/** "Step 3 of 11" + the bar's percent (the bar fills as steps are finished). */
export function progressOf(run) {
  const total = run.steps.length
  const n = Math.min(run.i + 1, total)
  return { n, total, pct: run.status === 'done' ? 100 : Math.round(((n - 1) / total) * 100) }
}

/* ------------------------------------------------------------------ role badges (Q19) */

/**
 * Role badges for a tour: [{ role, scope }] from tourRoles(key) → [{ key, label }] with the scope word appended
 * («الطبيب · الخاص فيه»). Every role, no scope → one «للكل» / "Everyone" badge.
 * labels: { [role]: string }; scopeWord(scope) → string; everyone: string; allRoles: number of roles in the system.
 */
export function roleBadges(roles, { labels, scopeWord, everyone, allRoles }) {
  if (!roles?.length) return []
  if (everyone && roles.length === allRoles && roles.every((r) => !r.scope)) return [{ key: 'all', label: everyone }]
  return roles.map((r) => ({ key: r.role, label: r.scope ? `${labels[r.role] ?? r.role} · ${scopeWord(r.scope)}` : labels[r.role] ?? r.role }))
}

/* ------------------------------------------------------------------ placement */

function overlapArea(a, b) {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
}

/**
 * Where the step card goes (≥768): `placement` first when given ('bottom'|'top'|'start'|'end'), then under the target,
 * above it, beside it (inline-start side first), then the screen corners. It never covers the target; after that it
 * keeps clear of `avoid` (the next step's target, a toast). A target inside a dialog passes the `frame` ({box, header}):
 * the card tries beside it first and keeps off its title row. Clamped to the viewport.
 */
export function placeCard(target, avoid, w, h, vw, vh, rtl, frame = null, placement = null, gap = 12, pad = 6, m = 16) {
  const clampX = (x) => Math.min(Math.max(m, x), vw - w - m)
  const clampY = (y) => Math.min(Math.max(m, y), vh - h - m)
  const mid = clampX(target.left + (target.right - target.left) / 2 - w / 2)
  const startX = rtl ? target.right + gap : target.left - gap - w
  const endX = rtl ? target.left - gap - w : target.right + gap
  const d = frame?.box
  const beside = d
    ? [
        { left: rtl ? d.right + gap : d.left - gap - w, top: clampY(target.top) },
        { left: rtl ? d.left - gap - w : d.right + gap, top: clampY(target.top) },
      ]
    : []
  const underHeader = d && frame?.header ? [{ left: clampX(d.left + (d.right - d.left) / 2 - w / 2), top: frame.header.bottom + gap }] : []
  const named = {
    bottom: { left: mid, top: target.bottom + gap },
    top: { left: mid, top: target.top - gap - h },
    start: { left: startX, top: clampY(target.top) },
    end: { left: endX, top: clampY(target.top) },
  }
  const cands = [
    ...(placement && named[placement] ? [named[placement]] : []),
    ...beside,
    named.bottom,
    named.top,
    ...underHeader,
    named.start,
    named.end,
    { left: rtl ? m : vw - w - m, top: m },
    { left: rtl ? vw - w - m : m, top: m },
    { left: rtl ? m : vw - w - m, top: vh - h - m },
    { left: rtl ? vw - w - m : m, top: vh - h - m },
  ]
  const fits = (c) => c.left >= m - 0.5 && c.left + w <= vw - m + 0.5 && c.top >= m - 0.5 && c.top + h <= vh - m + 0.5
  const grow = (b) => ({ left: b.left - pad, top: b.top - pad, right: b.right + pad, bottom: b.bottom + pad })
  const box = (c) => ({ left: c.left, top: c.top, right: c.left + w, bottom: c.top + h })
  const clip = (b) => ({ left: Math.max(0, b.left), top: Math.max(0, b.top), right: Math.min(vw, b.right), bottom: Math.min(vh, b.bottom) })
  const others = avoid.map((b) => clip(grow(b))).filter((b) => b.right > b.left && b.bottom > b.top)
  const head = d && frame?.header ? clip(grow({ left: d.left, top: frame.header.top, right: d.right, bottom: frame.header.bottom })) : null
  const cost = (c) =>
    overlapArea(box(c), grow(target)) * 1000 + (head ? overlapArea(box(c), head) * 100 : 0) + others.reduce((s, b) => s + overlapArea(box(c), b), 0)
  const ok = cands.filter(fits)
  const pool = ok.length ? ok : cands
  const free = pool.find((c) => cost(c) === 0)
  const best = free ?? [...pool].sort((a, b) => cost(a) - cost(b))[0]
  return { left: clampX(best.left), top: clampY(best.top) }
}

/**
 * Below 768 the card docks to the bottom of the screen, or the top when the bottom would cover the target or something
 * to keep clear. A target too tall for either keeps its start in view: bottom.
 */
export function dockSide(target, avoid, h, vh, m = 12) {
  const bottom = { left: -1e6, right: 1e6, top: vh - h - m - 12, bottom: vh }
  const top = { left: -1e6, right: 1e6, top: 0, bottom: h + m + 12 }
  const hit = (zone, b) => !!b && overlapArea(zone, b) > 0
  if (target && hit(bottom, target) && hit(top, target)) return 'bottom'
  if (target && hit(bottom, target)) return 'top'
  if (avoid.some((b) => hit(bottom, b)) && !hit(top, target) && !avoid.some((b) => hit(top, b))) return 'top'
  return 'bottom'
}

/* ------------------------------------------------------------------ stepping aside */

/**
 * layers = [{ box, holdsTarget }]: open sheets, dialogs, select lists, menus, date pickers. The tour steps aside (no ring,
 * no dim, a small pill) while any of them doesn't hold the step's target: the ring and dim are painted above everything
 * and would cut through the overlay. A step whose target is inside the overlay is highlighted as usual.
 */
export const stepAside = (layers) => layers.some((l) => !l.holdsTarget)

/** The ring (and dim) shows only for an active step with a target on screen, not stepping aside and not covered. */
export const showRing = (active, hasRect, aside, covered) => active && hasRect && !aside && !covered

/** Where the pill goes while stepping aside: the first corner clear of every overlay (≥768), top/bottom below 768. */
export function pillSpot(avoid, w, h, vw, vh, rtl, narrow, m = 12) {
  const end = rtl ? m : vw - w - m
  const start = rtl ? vw - w - m : m
  const mid = Math.max(m, (vw - w) / 2)
  const cands = narrow
    ? [
        { left: mid, top: m },
        { left: mid, top: vh - h - m },
      ]
    : [
        { left: end, top: vh - h - m },
        { left: end, top: m },
        { left: start, top: vh - h - m },
        { left: start, top: m },
      ]
  const cost = (c) => avoid.reduce((s, b) => s + overlapArea({ left: c.left, top: c.top, right: c.left + w, bottom: c.top + h }, b), 0)
  return cands.find((c) => cost(c) === 0) ?? [...cands].sort((a, b) => cost(a) - cost(b))[0]
}

/* ------------------------------------------------------------------ registry checks (tests) */

/** Problems with a tour definition (empty = fine). Used by the unit test over the whole registry. */
export function tourProblems(t) {
  const out = []
  if (!t.key) out.push('key missing')
  // Core tours (ids < 100) are their flow; V1.4 every-flow tours name the flow they belong to (`flow`, or null = everyone).
  if (t.id < 100 && t.key !== 'firstDay' && !FLOW_BY_KEY[t.key]) out.push(`key must be a flow key: ${t.key}`)
  if (t.id >= 100 && t.flow != null && !FLOW_BY_KEY[t.flow]) out.push(`flow must be a flow key: ${t.flow}`)
  if (!t.module) out.push('module missing')
  if (!t.steps?.length) out.push('no steps')
  else if (!t.steps[0].route) out.push('first step needs a route')
  const keys = new Set()
  for (const s of t.steps ?? []) {
    if (!s.key) out.push('step key missing')
    if (keys.has(s.key)) out.push(`duplicate step ${s.key}`)
    keys.add(s.key)
    if (!ADVANCE.includes(s.advanceOn)) out.push(`step ${s.key}: bad advanceOn ${s.advanceOn}`)
    if (['click', 'input', 'gone'].includes(s.advanceOn) && !s.target) out.push(`step ${s.key}: needs a target`)
    if (s.advanceOn === 'route' && !s.path) out.push(`step ${s.key}: route needs path`)
    if (s.advanceOn === 'open' && !s.selector) out.push(`step ${s.key}: open needs selector`)
    if (s.needs && s.needs !== 'full' && !FLOW_BY_KEY[s.needs]) out.push(`step ${s.key}: needs must be 'full' or a flow key`)
    if (s.placement && !['bottom', 'top', 'start', 'end'].includes(s.placement)) out.push(`step ${s.key}: bad placement`)
  }
  return out
}
