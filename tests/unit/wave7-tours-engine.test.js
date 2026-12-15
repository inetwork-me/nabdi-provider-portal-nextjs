// Wave 7 builder B: the tour engine's pure helpers (src/components/portal/tours/tour-engine.js), the registry anchors
// of tours 0–16 against the code, and the tour copy (every step of tours 0–16 has an AR + EN title and body).
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  anchorSelectors, findAnchor, firstVisible, isEffectivelyLast, isVisibleElement, placeFor, progressValue, roleBadges, routeMatches, stepAfter,
} from '@/components/portal/tours/tour-engine'
import { TOURS, tourRoles } from '@/lib/domain/tours'

const root = path.resolve(import.meta.dirname, '../..')
const box = (w, h, extra = {}) => ({ isConnected: true, getClientRects: () => (w && h ? [1] : []), getBoundingClientRect: () => ({ width: w, height: h }), ...extra })

describe('routeMatches', () => {
  it('compares the path and only the params the target names', () => {
    expect(routeMatches('/bookings', '/bookings')).toBe(true)
    expect(routeMatches('/bookings/', '/bookings')).toBe(true)
    expect(routeMatches('/bookings', '/bookings/list')).toBe(false)
    expect(routeMatches('/schedule/staff?week=2026-12-13', '/schedule/staff', '?week=2026-12-13&x=1')).toBe(true)
    expect(routeMatches('/schedule/staff?week=2026-12-13', '/schedule/staff', '')).toBe(false)
    expect(routeMatches('/reviews?tab=awaiting', '/reviews', '?tab=all')).toBe(false)
    expect(routeMatches(null, '/anything')).toBe(true)
    expect(routeMatches('/', '/')).toBe(true)
  })
})

describe('anchors', () => {
  it('visible = connected, has boxes, non-zero size, not hidden', () => {
    expect(isVisibleElement(box(10, 10))).toBe(true)
    expect(isVisibleElement(box(0, 10))).toBe(false)
    expect(isVisibleElement(box(10, 10, { isConnected: false }))).toBe(false)
    expect(isVisibleElement(box(10, 10), () => ({ visibility: 'hidden' }))).toBe(false)
    expect(isVisibleElement(null)).toBe(false)
  })
  it('first visible wins; fallback elements only when no exact match is visible', () => {
    const hidden = box(0, 0)
    const shown = box(5, 5)
    expect(firstVisible([hidden, shown], (e) => isVisibleElement(e))).toBe(shown)
    expect(anchorSelectors('pay-newcode')).toEqual(['[data-tour="pay-newcode"]', '[data-tour-fallback~="pay-newcode"]'])
    const fallback = box(8, 8)
    const doc = { querySelectorAll: (sel) => (sel.startsWith('[data-tour=') ? [hidden] : [fallback]) }
    expect(findAnchor(doc, 'pay-newcode')).toBe(fallback)
    const doc2 = { querySelectorAll: (sel) => (sel.startsWith('[data-tour=') ? [shown] : [fallback]) }
    expect(findAnchor(doc2, 'pay-newcode')).toBe(shown)
    expect(findAnchor(doc2, null)).toBe(null)
  })
  it('v1.1 #9: a hidden page-secondary / page-export / greeting-secondary falls back to the visible ⋯ (page-more)', () => {
    const hidden = box(0, 0)
    const more = box(36, 36)
    const greetMore = box(36, 36)
    const doc = { querySelectorAll: (sel) => (sel === '[data-tour="page-more"]' ? [more] : sel === '[data-tour="greeting-more"]' ? [greetMore] : sel.startsWith('[data-tour=') ? [hidden] : []) }
    expect(findAnchor(doc, 'page-secondary')).toBe(more)
    expect(findAnchor(doc, 'page-export')).toBe(more)
    expect(findAnchor(doc, 'greeting-secondary')).toBe(greetMore)
    expect(findAnchor(doc, 'page-primary')).toBe(null) // only the hidden-in-⋯ anchors fall back
    const shown = box(80, 36)
    const doc2 = { querySelectorAll: (sel) => (sel === '[data-tour="page-secondary"]' ? [shown] : sel === '[data-tour="page-more"]' ? [more] : []) }
    expect(findAnchor(doc2, 'page-secondary')).toBe(shown) // the button itself wins when visible (≥ 1024)
  })
})

describe('step flow', () => {
  const steps = [{ anchor: 'a' }, { anchor: 'b' }, { anchor: 'c', optional: true }, { anchor: 'd', optional: true }]
  it('last = last index, or only absent optional steps after it', () => {
    expect(isEffectivelyLast(steps, 3, () => false)).toBe(true)
    expect(isEffectivelyLast(steps, 1, () => false)).toBe(true)
    expect(isEffectivelyLast(steps, 1, (id) => id === 'd')).toBe(false)
    expect(isEffectivelyLast(steps, 0, () => false)).toBe(false)
  })
  it('stepAfter / progress', () => {
    expect(stepAfter(steps, 0, 1)).toBe(1)
    expect(stepAfter(steps, 3, 1)).toBe('end')
    expect(stepAfter(steps, 0, -1)).toBe('start')
    expect(progressValue(0, 4)).toBe(25)
    expect(progressValue(3, 4)).toBe(100)
    expect(progressValue(0, 0)).toBe(0)
  })
  it('placement: below for short anchors, beside for tall ones with room, inside otherwise', () => {
    const view = { width: 1440, height: 900 }
    expect(placeFor({ left: 100, top: 100, width: 200, height: 40 }, view)).toEqual({ mode: 'below' })
    expect(placeFor({ left: 1184, top: 80, width: 256, height: 740 }, view)).toEqual({ mode: 'beside', side: 'left' })
    expect(placeFor({ left: 0, top: 80, width: 256, height: 740 }, view)).toEqual({ mode: 'beside', side: 'right' })
    expect(placeFor({ left: 20, top: 80, width: 1400, height: 700 }, view)).toEqual({ mode: 'inside' })
    // inside a page dialog: beside when there is room, else below
    expect(placeFor({ left: 560, top: 320, width: 380, height: 280 }, view, { preferBeside: true })).toEqual({ mode: 'beside', side: 'left' })
    expect(placeFor({ left: 200, top: 320, width: 380, height: 280 }, { width: 768, height: 1024 }, { preferBeside: true })).toEqual({ mode: 'below' })
  })
})

describe('role badges (Q19)', () => {
  const opts = { labels: { admin: 'Admin', doctor: 'Doctor' }, scopeWord: (s) => `[${s}]`, everyone: 'Everyone', allRoles: 6 }
  it('firstDay → one «everyone» badge; partial roles carry their scope word', () => {
    expect(roleBadges(tourRoles('firstDay'), opts)).toEqual([{ key: 'all', label: 'Everyone' }])
    expect(roleBadges([{ role: 'admin', scope: null }, { role: 'doctor', scope: 'own' }], opts)).toEqual([
      { key: 'admin', label: 'Admin' },
      { key: 'doctor', label: 'Doctor · [own]' },
    ])
    expect(roleBadges([], opts)).toEqual([])
  })
})

describe('tours 0–16: anchors exist in the code, copy is complete', () => {
  const mine = TOURS.filter((t) => t.id <= 16)
  const src = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? src(path.join(dir, e.name)) : /\.jsx?$/.test(e.name) ? [fs.readFileSync(path.join(dir, e.name), 'utf8')] : []))
  const code = src(path.join(root, 'src/components')).join('\n')
  // page-top tabs / actions and nav items are generated (`tab-${value}`, `${tour}-primary`, `nav-${module}`): checked by their generator instead.
  const generated = (id) => /^(tab|nav)-/.test(id) || /^page-(primary|secondary|export)$/.test(id)
  it('every anchor id is written somewhere (data-tour or a tour prop)', () => {
    const missing = []
    for (const t of mine) for (const s of t.steps) if (s.anchor && !generated(s.anchor) && !code.includes(`'${s.anchor}'`) && !code.includes(`"${s.anchor}"`)) missing.push(`${t.key}:${s.anchor}`)
    expect(missing).toEqual([])
  })
  it('AR + EN title and body for every step', () => {
    for (const l of ['ar', 'en']) {
      const msgs = JSON.parse(fs.readFileSync(path.join(root, `messages/${l}/tours/clinic.json`), 'utf8'))
      for (const k of ['next', 'back', 'close', 'done', 'stepOf', 'nothingHere', 'everyone', 'rolesLabel']) expect(msgs.ui[k], `${l} ui.${k}`).toBeTruthy()
      for (const s of ['open-case-only', 'request-only', 'own', 'home-services']) expect(msgs.ui.scope[s], `${l} scope ${s}`).toBeTruthy()
      for (const t of mine) {
        expect(msgs[t.key]?.title, `${l} ${t.key}.title`).toBeTruthy()
        for (const s of t.steps) {
          expect(msgs[t.key].steps?.[s.n]?.title, `${l} ${t.key}.${s.n}.title`).toBeTruthy()
          expect(msgs[t.key].steps?.[s.n]?.body, `${l} ${t.key}.${s.n}.body`).toBeTruthy()
        }
      }
      // Saudi tone: never «تم».
      if (l === 'ar') expect(JSON.stringify(msgs)).not.toMatch(/(^|[\s"«])تم([\s.،»"]|$)/)
    }
  })
})
