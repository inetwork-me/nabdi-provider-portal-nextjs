// Guided tours v2 (docs/TOURS.md): the runner's pure logic (src/components/portal/tours/logic.js, ported from Nabdi
// Supply v1.2) and checks over every registered tour (src/lib/domain/tours.js + tour-flows/*): keys, roles, first
// route, unique step keys, advanceOn has what it needs, AR + EN copy, no formal «تم», every data-tour id exists in src.
// Replaces the Wave 7 engine test (wave7-tours-engine.test.js).
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  advanceRun, backRun, canPressNext, clickCompletes, dockSide, isFilled, matchPage, matchRoute, onMissing, pagesOf, pillSpot, placeCard,
  progressOf, restoreRun, roleBadges, runFromServer, showRing, stepAside, targetSelector, targetSelectors, tourForPage, tourProblems, wakeRoute,
} from '@/components/portal/tours/logic'
import { FLOW_BY_KEY, ROLES } from '@/lib/domain/roles'
import { MORE_GROUPS, TOURS, TOUR_BY_KEY, TOUR_MODULES, stepsFor, tourRoles, toursFor } from '@/lib/domain/tours'

const root = path.resolve(import.meta.dirname, '../..')

const STEPS = [
  { key: 'open', route: '/bookings', target: 'tab-requests', advanceOn: 'click' },
  { key: 'name', target: 'booking-patient', advanceOn: 'input' },
  { key: 'send', target: 'booking-confirm', advanceOn: 'click' },
  { key: 'sent', advanceOn: 'manual' },
]
const RUN = (over = {}) => ({ key: 'new-booking', i: 0, status: 'active', steps: STEPS, startedAt: 'x', userId: 'u', ...over })

describe('targets and routes', () => {
  it('maps ids to data-tour selectors and keeps raw selectors', () => {
    expect(targetSelector('request-accept')).toBe('[data-tour="request-accept"]')
    expect(targetSelector('[data-slot=sheet] button')).toBe('[data-slot=sheet] button')
    expect(targetSelector('#main')).toBe('#main')
  })
  it('stand-ins: fallback elements, then the ⋯ that holds a hidden page action (v1.1 #9)', () => {
    expect(targetSelectors('page-secondary')).toEqual(['[data-tour="page-secondary"]', '[data-tour-fallback~="page-secondary"]', '[data-tour="page-more"]'])
    expect(targetSelectors('nav')).toEqual(['[data-tour="nav"]', '[data-tour-fallback~="nav"]'])
    expect(targetSelectors('.x y')).toEqual(['.x y'])
    expect(targetSelectors(null)).toEqual([])
  })
  it('matches routes with query pairs', () => {
    expect(matchRoute('/bookings/', '', '/bookings')).toBe(true)
    expect(matchRoute('/schedule/staff', '?week=2026-12-13&x=1', '/schedule/staff?week=2026-12-13')).toBe(true)
    expect(matchRoute('/schedule/staff', '', '/schedule/staff?week=2026-12-13')).toBe(false)
    expect(matchRoute('/bookings/list', '', '/bookings')).toBe(false)
    expect(matchRoute('/', '', '/')).toBe(true)
    expect(matchRoute('/x', '', null)).toBe(false)
  })
  it('matches page patterns (tokens read as :id)', () => {
    expect(matchPage('/bookings/cases/NB-C-2207/pay', '/bookings/cases/:payCase/pay')).toBe(true)
    expect(matchPage('/bookings', '/bookings/:booking')).toBe(false)
    expect(matchPage('/settings/users', '/settings/*')).toBe(true)
    expect(matchPage('/schedule/staff', '/schedule/staff?week=:conflictWeek')).toBe(true)
  })
})

describe('advancing', () => {
  it('fills', () => {
    expect(isFilled({ kind: 'text', value: '  ' })).toBe(false)
    expect(isFilled({ kind: 'text', value: '12' }, '^\\d+$')).toBe(true)
    expect(isFilled({ kind: 'text', value: 'ab' }, '^\\d+$')).toBe(false)
    expect(isFilled({ kind: 'select', placeholder: true })).toBe(false)
    expect(isFilled({ kind: 'check', checked: true })).toBe(true)
    expect(isFilled({ kind: 'none' })).toBe(false)
  })
  it('next is allowed on manual, filled or optional input steps', () => {
    expect(canPressNext({ advanceOn: 'manual' }, false)).toBe(true)
    expect(canPressNext({ advanceOn: 'input' }, false)).toBe(false)
    expect(canPressNext({ advanceOn: 'input', optional: true }, false)).toBe(true)
    expect(canPressNext({ advanceOn: 'click' }, true)).toBe(false)
  })
  it('a click on the next target after a filled field completes both', () => {
    const hits = (x) => x === 'booking-confirm'
    expect(clickCompletes(STEPS, 1, hits, true)).toBe(2)
    expect(clickCompletes(STEPS, 1, hits, false)).toBe(0)
    expect(clickCompletes(STEPS, 0, (x) => x === 'tab-requests', false)).toBe(1)
  })
  it('runs: advance, back, done, explained, progress', () => {
    let r = RUN()
    expect(progressOf(r)).toEqual({ n: 1, total: 4, pct: 0 })
    r = advanceRun(r, 2)
    expect(r.i).toBe(2)
    expect(backRun(r).i).toBe(1)
    expect(backRun({ ...r, i: 0 }).i).toBe(0)
    r = advanceRun(r, 5)
    expect(r.status).toBe('done')
    expect(progressOf(r).pct).toBe(100)
    // Not there: the step is explained and the tour goes on (never a dead end).
    const ex = onMissing({ ...r, i: 1, status: 'active' })
    expect(ex).toMatchObject({ i: 1, status: 'active', explain: 1, quick: true, partial: true })
    const on = advanceRun(ex)
    expect(on).toMatchObject({ i: 2, status: 'active', partial: true })
    expect(advanceRun({ ...ex, i: 3 })).toMatchObject({ status: 'done', partial: true })
    const opt = RUN({ steps: [{ key: 'a', route: '/x', target: 'a', advanceOn: 'click', optional: true }, { key: 'b', advanceOn: 'manual' }] })
    expect(onMissing(opt).i).toBe(1)
  })
})

describe('runs: restore, resume asleep, quick tour', () => {
  it('restores a saved run for a tour the user can still run', () => {
    expect(restoreRun(RUN({ i: 9 }), ['new-booking'])).toMatchObject({ i: 3, status: 'active', asleep: false })
    expect(restoreRun(RUN(), ['firstDay'])).toBe(null)
    expect(restoreRun('junk', ['new-booking'])).toBe(null)
    expect(restoreRun({ key: 'new-booking', i: 0 }, ['new-booking'])).toBe(null) // no plan steps
    expect(restoreRun(RUN({ i: 1, explain: 1 }), ['new-booking'])).toMatchObject({ explain: 1, quick: true, partial: true })
  })
  it('a server run sleeps until the user is on its step page (nearest earlier route)', () => {
    const r = runFromServer({ tour: 'new-booking', step: 2, steps: STEPS, startedAt: 's' }, 'u')
    expect(r).toMatchObject({ key: 'new-booking', i: 2, asleep: true, userId: 'u' })
    expect(wakeRoute(STEPS, 2)).toBe('/bookings')
    expect(wakeRoute([{ key: 'a' }], 0)).toBe(null)
    expect(runFromServer(null, 'u')).toBe(null)
  })
  it('quick tour: exact pages first, then patterns, then the first route; only available tours', () => {
    const all = [
      { key: 'firstDay', pages: ['/'], steps: [{ route: '/' }] },
      { key: 'reply-request', pages: ['/bookings'], steps: [{ route: '/bookings' }] },
      { key: 'new-booking', steps: [{ route: '/bookings' }] },
      { key: 'reschedule-cancel', steps: [{ route: '/bookings/:booking' }] },
      { key: 'check-in', steps: [{ route: '/bookings/check-ins' }] },
    ]
    const keys = all.map((t) => t.key)
    expect(tourForPage(all, keys, '/bookings')?.key).toBe('reply-request')
    expect(tourForPage(all, ['new-booking'], '/bookings')?.key).toBe('new-booking')
    expect(tourForPage(all, keys, '/bookings/check-ins')?.key).toBe('check-in')
    expect(tourForPage(all, keys, '/bookings/NB-B-1')?.key).toBe('reschedule-cancel')
    expect(tourForPage(all, keys, '/finance')).toBe(null)
    expect(pagesOf({ steps: [{ route: '/schedule/staff?week=:conflictWeek' }] })).toEqual(['/schedule/staff'])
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

describe('placement and stepping aside', () => {
  const vw = 1440
  const vh = 900
  it('never covers the target and stays on screen', () => {
    for (const target of [
      { left: 600, top: 400, right: 700, bottom: 440 },
      { left: 1300, top: 820, right: 1420, bottom: 880 },
      { left: 10, top: 10, right: 1430, bottom: 60 },
      { left: 1180, top: 80, right: 1430, bottom: 880 }, // the RTL sidebar nav
    ]) {
      for (const rtl of [false, true]) {
        const c = placeCard(target, [], 340, 220, vw, vh, rtl)
        const box = { left: c.left, top: c.top, right: c.left + 340, bottom: c.top + 220 }
        const overlap = Math.max(0, Math.min(box.right, target.right + 6) - Math.max(box.left, target.left - 6)) * Math.max(0, Math.min(box.bottom, target.bottom + 6) - Math.max(box.top, target.top - 6))
        expect(overlap).toBe(0)
        expect(box.left).toBeGreaterThanOrEqual(16)
        expect(box.right).toBeLessThanOrEqual(vw - 16)
      }
    }
  })
  it('honours a placement hint when it fits', () => {
    const target = { left: 600, top: 400, right: 700, bottom: 440 }
    expect(placeCard(target, [], 340, 220, vw, vh, false, null, 'top').top).toBe(400 - 12 - 220)
  })
  it('docks below 768 away from the target', () => {
    expect(dockSide({ left: 0, top: 700, right: 300, bottom: 740 }, [], 200, 800)).toBe('top')
    expect(dockSide({ left: 0, top: 100, right: 300, bottom: 140 }, [], 200, 800)).toBe('bottom')
  })
  it('steps aside for an overlay that does not hold the target', () => {
    expect(stepAside([{ box: {}, holdsTarget: true }])).toBe(false)
    expect(stepAside([{ box: {}, holdsTarget: false }])).toBe(true)
    expect(showRing(true, true, true, false)).toBe(false)
    expect(showRing(true, true, false, false)).toBe(true)
    const p = pillSpot([{ left: 1000, top: 0, right: 1440, bottom: 900 }], 240, 40, vw, vh, false, false)
    expect(p.left + 240).toBeLessThanOrEqual(1000)
  })
})

/* ------------------------------------------------------------------ the registry */

const msgs = (loc) => {
  const m = {}
  // + the V1.4 copy parts (all-<group>.json, one per tour-flows-all group).
  for (const p of ['bookings', 'schedule', 'home-care', 'money', ...Object.keys(MORE_GROUPS).map((g) => `all-${g}`)]) Object.assign(m, JSON.parse(fs.readFileSync(path.join(root, `messages/${loc}/tours/${p}.json`), 'utf8')))
  return m
}
const MSG = { ar: msgs('ar'), en: msgs('en') }
const SRC = (() => {
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) {
        if (!p.endsWith(path.join('domain', 'tour-flows'))) walk(p)
      } else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(fs.readFileSync(p, 'utf8'))
    }
  }
  walk(path.join(root, 'src'))
  return out.join('\n')
})()
// Generated hooks: page-top tabs (`tab-${value}` from routes.js), nav items (`nav-${module}` from nav-config), PageActions
// (`${prefix}-primary|secondary|export|more`, prefix 'page' / 'greeting'). Checked against their sources instead.
const ROUTES_SRC = fs.readFileSync(path.join(root, 'src/components/portal/pages/routes.js'), 'utf8')
const NAV_SRC = fs.readFileSync(path.join(root, 'src/components/portal/nav-config.js'), 'utf8')
function hookExists(id) {
  if (/^tab-/.test(id)) return ROUTES_SRC.includes(`value: '${id.slice(4)}'`)
  if (/^nav-/.test(id)) return NAV_SRC.includes(`module: '${id.slice(4)}'`)
  if (/^(page|greeting)-(primary|secondary|export|more)$/.test(id)) return true
  return SRC.includes(`"${id}"`) || SRC.includes(`'${id}'`) || SRC.includes(`\`${id}\``)
}

describe('every registered tour', () => {
  it('38 tours, ids 0–37, keys = firstDay + the 37 flow keys (v1.2 vehicle tours; v1.3 offer-time-booking / offer-time-visit)', () => {
    const core = TOURS.filter((t) => t.id < 100) // V1.4 every-flow tours (ids ≥ 100) are checked below
    expect(core).toHaveLength(38)
    expect(core.map((t) => t.id)).toEqual(Array.from({ length: 38 }, (_, i) => i))
    expect(new Set(core.map((t) => t.key)).size).toBe(38)
    expect(core.slice(33).map((t) => [t.key, t.module])).toEqual([['vehicle-add', 'home-care'], ['vehicle-change', 'home-care'], ['vehicle-kit-check', 'home-care'], ['offer-time-booking', 'bookings'], ['offer-time-visit', 'home-care']])
  })
  it('V1.4 every-flow tours: ids ≥ 100 inside their module file range, unique ids and keys, an existing flow', () => {
    const more = TOURS.filter((t) => t.id >= 100)
    expect(new Set(TOURS.map((t) => t.id)).size).toBe(TOURS.length)
    expect(new Set(TOURS.map((t) => t.key)).size).toBe(TOURS.length)
    for (const [group, list] of Object.entries(MORE_GROUPS)) {
      const base = { bookings: 100, schedule: 200, services: 300, 'home-care': 400, finance: 500, reviews: 600, settings: 700, general: 800 }[group]
      for (const t of list) {
        expect(t.id >= base && t.id < base + 100, `${t.key} id ${t.id} in ${group}`).toBe(true)
        // flow null = everyone (like firstDay): only for the general group's app-wide tours.
        if (t.flow === null) expect(group, `${t.key} flow null`).toBe('general')
        else expect(FLOW_BY_KEY[t.flow], `${t.key} flow ${t.flow}`).toBeTruthy()
        expect(TOUR_MODULES, `${t.key} module`).toContain(t.module)
      }
    }
    for (const t of more) expect(t.steps.length, t.key).toBeGreaterThanOrEqual(2)
  })
  it('the UI copy is complete in AR and EN', () => {
    for (const l of ['ar', 'en']) {
      for (const k of ['next', 'back', 'end', 'close', 'finish', 'stepOf', 'waiting', 'looking', 'explainNote', 'explainedDone', 'keysHint', 'again', 'allTours', 'doneTitle', 'nothingHere', 'everyone', 'rolesLabel', 'quickHere', 'quickSection', 'quickShell']) {
        expect(MSG[l].ui[k], `${l} ui.${k}`).toBeTruthy()
      }
      for (const s of ['open-case-only', 'request-only', 'own', 'home-services', 'read']) expect(MSG[l].ui.scope[s], `${l} scope ${s}`).toBeTruthy()
    }
  })
  it('every role can run at least the first-day tour, and every tour has a role that can run it', () => {
    for (const r of ROLES) expect(toursFor(r).map((t) => t.key)).toContain('firstDay')
    for (const t of TOURS) expect(tourRoles(t.key).length, t.key).toBeGreaterThan(0)
  })
  for (const t of TOURS) {
    describe(t.key, () => {
      it('is well formed (first step routed, unique keys, advanceOn has what it needs)', () => {
        // V1.4 tours (id ≥ 100) have their own keys and name their flow in `flow` (tourProblems still asks every key
        // to be a flow key: reported to the engine owner, left as is).
        const v14 = t.id >= 100
        expect(tourProblems(t).filter((p) => !(v14 && p.startsWith('key must be a flow key')))).toEqual([])
        if (v14) expect(t.flow === null || Boolean(FLOW_BY_KEY[t.flow]), `${t.key}.flow`).toBe(true)
        expect(t.minutes).toBeGreaterThan(0)
        expect(TOUR_BY_KEY[t.key]).toBe(t)
      })
      it('every role that can run it gets at least one step', () => {
        for (const r of tourRoles(t.key)) expect(stepsFor(t, r.role).length, r.role).toBeGreaterThan(0)
      })
      it('has AR and EN copy for the tour and every step', () => {
        for (const l of ['ar', 'en']) {
          const m = MSG[l][t.key]
          expect(m?.title, `${l} ${t.key}.title`).toBeTruthy()
          for (const s of t.steps) {
            expect(m.steps?.[s.key]?.title, `${l} ${t.key}.steps.${s.key}.title`).toBeTruthy()
            expect(m.steps?.[s.key]?.text, `${l} ${t.key}.steps.${s.key}.text`).toBeTruthy()
          }
        }
      })
      it('Arabic copy avoids the formal «تم»', () => {
        expect(JSON.stringify(MSG.ar[t.key])).not.toMatch(/(^|[\s"«])تم([\s».،]|$)/)
      })
      it('every data-tour target exists in the source', () => {
        for (const s of t.steps) {
          if (!s.target || /^[[.#]|\s/.test(s.target)) continue
          expect(hookExists(s.target), `data-tour="${s.target}"`).toBe(true)
        }
      })
    })
  }
})
