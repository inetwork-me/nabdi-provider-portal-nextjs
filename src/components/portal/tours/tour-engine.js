// Pure helpers of the guided-tour engine (Wave 7, WAVE7_PLUMBING D11/D12, map Q23–Q25). No React, no DOM globals:
// the provider passes `document` / element lists in, so vitest (node) can test them.

/** How long the engine waits for a step's anchor once the step's route is on screen (ms). */
export const ANCHOR_WAIT_MS = 2500
/** An optional step (a dialog the user didn't open) is skipped when its anchor isn't there after this (ms). */
export const OPTIONAL_WAIT_MS = 900
/** A route change that never lands (slow compile, blocked page): stop waiting and centre the popover (ms). */
export const ROUTE_WAIT_MS = 8000

const trimSlash = (p) => (p && p.length > 1 ? p.replace(/\/+$/, '') : p || '/')

/**
 * Is `target` (a step route such as '/schedule/staff?week=2026-12-13') already on screen?
 * pathname: without the locale ('/schedule/staff'); search: '?week=…' or ''. Every query param the target names must
 * match; extra params on screen are fine.
 */
export function routeMatches(target, pathname, search = '') {
  if (!target) return true
  const [path, query = ''] = String(target).split('?')
  if (trimSlash(path) !== trimSlash(pathname)) return false
  if (!query) return true
  const want = new URLSearchParams(query)
  const have = new URLSearchParams(search)
  for (const [k, v] of want) if (have.get(k) !== v) return false
  return true
}

/** The route of step `i`: its own, or null (a token with no live row → the step shows centred with a note). */
export const stepRoute = (steps, i) => steps?.[i]?.route ?? null

/**
 * First visible element among `nodes` (several matches: page-primary in the full row and the round compact button,
 * a list rendered twice for desktop / mobile — D11). `isVisible(el)` decides.
 */
export function firstVisible(nodes, isVisible) {
  for (const el of nodes ?? []) if (isVisible(el)) return el
  return null
}

/** A rendered, non-hidden box (works for any element with getClientRects / getBoundingClientRect). */
export function isVisibleElement(el, getStyle) {
  if (!el || el.isConnected === false) return false
  if (!el.getClientRects || el.getClientRects().length === 0) return false
  const r = el.getBoundingClientRect()
  if (r.width <= 0 || r.height <= 0) return false
  const st = getStyle?.(el)
  if (st && (st.visibility === 'hidden' || st.display === 'none')) return false
  return true
}

/** CSS selectors for an anchor id: the anchor itself, then elements that stand in for it (`data-tour-fallback`). */
export const anchorSelectors = (id) => (id ? [`[data-tour="${id}"]`, `[data-tour-fallback~="${id}"]`] : [])

/**
 * v1.1 #9 / #11: page actions hidden below 1024 live in the ⋯ «المزيد» menu (PageActions `<prefix>-more`). A step on one
 * of them points at the ⋯ when the button itself isn't visible, before the engine falls back to a centred popover.
 */
export const MORE_STANDINS = { 'page-secondary': ['page-more'], 'page-export': ['page-more'], 'greeting-secondary': ['greeting-more', 'page-more'] }

/**
 * Find step anchor `id` in `root` (a Document / Element): the first visible exact match, else a visible fallback, else
 * (hidden page actions at 768) the visible ⋯ that holds it (MORE_STANDINS).
 */
export function findAnchor(root, id, getStyle) {
  if (!root || !id) return null
  const vis = (el) => isVisibleElement(el, getStyle)
  for (const sel of anchorSelectors(id)) {
    const el = firstVisible(root.querySelectorAll(sel), vis)
    if (el) return el
  }
  for (const more of MORE_STANDINS[id] ?? []) {
    const el = firstVisible(root.querySelectorAll(`[data-tour="${more}"]`), vis)
    if (el) return el
  }
  return null
}

/**
 * Is step `i` the last one the user will see? True on the last index, and also when every later step is optional and
 * none of their anchors is on the page now (e.g. «اعتذر» never opened the decline dialog): then «خلصت» ends the tour.
 * present(anchorId) → boolean.
 */
export function isEffectivelyLast(steps, i, present) {
  if (!steps?.length) return true
  for (let j = i + 1; j < steps.length; j++) {
    const s = steps[j]
    if (!s.optional) return false
    if (s.anchor && present(s.anchor)) return false
  }
  return true
}

/** Where moving `dir` (+1 / -1) from `i` lands: an index, 'end' (past the last step) or 'start' (before the first). */
export function stepAfter(steps, i, dir) {
  const j = i + dir
  if (j >= (steps?.length ?? 0)) return 'end'
  if (j < 0) return 'start'
  return j
}

/** Progress value 0–100 for step index `i` of `total`. */
export const progressValue = (i, total) => (total > 0 ? Math.round(((i + 1) / total) * 100) : 0)

/**
 * Role badges for a tour (Q19): [{ role, scope }] from tourRoles(key) → [{ key, label }] with the scope word appended
 * («الطبيب · تقييماته» style). Every role, no scope → one «للكل» / "Everyone" badge.
 * labels: { [role]: string }; scopeWord(scope) → string; everyone: string; allRoles: number of roles in the system.
 */
export function roleBadges(roles, { labels, scopeWord, everyone, allRoles }) {
  if (!roles?.length) return []
  if (everyone && roles.length === allRoles && roles.every((r) => !r.scope)) return [{ key: 'all', label: everyone }]
  return roles.map((r) => ({ key: r.role, label: r.scope ? `${labels[r.role] ?? r.role} · ${scopeWord(r.scope)}` : labels[r.role] ?? r.role }))
}

/** Popover width + gap the engine needs beside an anchor (w-80 + sideOffset + collision padding). */
const BESIDE_ROOM = 320 + 12 + 16

/**
 * Placement for an anchor box `r` in a `view` { width, height }: { mode: 'below' } for anchors up to 45 % of the
 * viewport height; { mode: 'beside', side: 'left' | 'right' } for taller ones with room on a side (the roomier one);
 * else { mode: 'inside' } (the popover sits inside the block, under its visible top edge).
 * preferBeside (an anchor inside a page dialog): beside whenever there is room, so the dialog's own buttons stay free.
 */
export function placeFor(r, view, { preferBeside = false } = {}) {
  const leftRoom = r.left
  const rightRoom = view.width - (r.left + r.width)
  const roomy = Math.max(leftRoom, rightRoom) >= BESIDE_ROOM
  const beside = { mode: 'beside', side: leftRoom >= rightRoom ? 'left' : 'right' }
  if (preferBeside && roomy) return beside
  if (r.height <= view.height * 0.45) return { mode: 'below' }
  return roomy ? beside : { mode: 'inside' }
}
