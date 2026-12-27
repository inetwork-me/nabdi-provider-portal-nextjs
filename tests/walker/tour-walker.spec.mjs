// V1.4 tour walker (ported from the Main Portal V1.6 walker, itself from Nabdi Supply's): each tour, in a fresh browser
// (fresh demo data), started from Help › «جولات تعريفية» / «كل الجولات» as one of its roles (?as=), walked like a user:
// press the highlighted control, type a valid value or pick an option in fields, press Next on read-only and explained
// steps. A tour passes when it reaches its done card without stalling. The trail (step:how) is printed for each tour;
// explained steps are listed so a tour that only "explains" its way through is visible. Config: playwright.walker.config.mjs.
import { test, expect } from '@playwright/test'
import { TOURS, MORE_GROUPS, tourRoles } from '../../src/lib/domain/tours.js'
import { targetSelectors } from '../../src/components/portal/tours/logic.js'
import core from './samples/core.mjs'
import bookings from './samples/bookings.mjs'
import schedule from './samples/schedule.mjs'
import services from './samples/services.mjs'
import homeCare from './samples/home-care.mjs'
import finance from './samples/finance.mjs'
import reviews from './samples/reviews.mjs'
import settings from './samples/settings.mjs'
import general from './samples/general.mjs'

const BASE = (process.env.WALK_BASE ?? 'http://localhost:3401/nabdi-provider-portal-nextjs').replace(/\/$/, '')
const LOCALE = process.env.WALK_LOCALE ?? 'ar'
const ONLY = process.env.WALK_ONLY?.split(',').filter(Boolean)
const GROUP = process.env.WALK_GROUP
const ALL_ROLES = process.env.WALK_ROLES === 'all'
const NEXT = /^(التالي|خلّصت|Next|Finish)$/
const DONE = { ar: 'كفو! خلّصت الجولة', en: 'Nice! Tour finished' }
const SAMPLE = { ...core, ...bookings, ...schedule, ...services, ...homeCare, ...finance, ...reviews, ...settings, ...general }
const rnd = () => String(Math.floor(1000 + Math.random() * 8999))
const sel = (target) => targetSelectors(target).join(', ')
/** Like the runner: the first VISIBLE match of the first selector that has one (an open ⋯ row before the ⋯ itself). */
const find = async (page, target) => {
  for (const one of targetSelectors(target)) {
    const l = page.locator(one).locator('visible=true')
    if (await l.count().catch(() => 0)) return l.first()
  }
  return page.locator(sel(target)).locator('visible=true').first()
}
/** The run's planned steps (the role's plan, tokens filled), from the tab's run (sessionStorage pp.tour.run). */
const plannedSteps = (page, key) =>
  page.evaluate((k) => {
    const r = JSON.parse(sessionStorage.getItem('pp.tour.run') ?? 'null')
    return r?.key === k ? (r.steps ?? null) : null
  }, key)
/** Press with a time limit; never hangs on a button that is disabled or already gone. */
const press = (l) => l.click({ timeout: 4000 }).then(() => true, () => false)

const groupOf = Object.fromEntries(Object.entries(MORE_GROUPS).flatMap(([g, list]) => list.map((t) => [t.key, g])))
const picked = TOURS.filter((t) => (!ONLY || ONLY.includes(t.key)) && (!GROUP || (groupOf[t.key] ?? 'core') === GROUP))

for (const tour of picked) {
  const roles = tourRoles(tour.key).map((r) => r.role)
  for (const role of ALL_ROLES ? roles : roles.slice(0, 1)) {
    test(`${tour.key} as ${role} (${LOCALE})`, async ({ page }) => {
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e)))
      const card = page.locator('[data-tour-card]:visible')
      // Next's dev overlay (the «Issues» badge) sits over the card's corner on the dev server: not part of the app.
      await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'nextjs-portal{display:none!important}'; document.head.append(s) }))
      await page.goto(`${BASE}/${LOCALE}/help/?as=${role}`, { waitUntil: 'networkidle' })
      const help = page.locator('[data-tour="help-tours"]')
      const direct = help.locator(`[data-tour-row="${tour.key}"] button`)
      if (await direct.count()) await direct.first().click()
      else {
        await help.locator('button[aria-haspopup="dialog"]').last().click()
        await page.locator(`[role=dialog] [data-tour-row="${tour.key}"] button`).first().click()
      }
      await expect(card).toBeVisible({ timeout: 20000 })
      const trail = []
      const explained = []
      let last = null
      let same = 0
      const until = Date.now() + 150000
      for (let n = 0; n < 90; n++) {
        if (Date.now() > until) { trail.push(`TIMEOUT@${last}`); break }
        await page.waitForTimeout(700)
        // Between pages the card is gone for a moment (the dev server compiles a page on its first visit: seconds).
        if (!(await card.count()) && !(await card.first().waitFor({ timeout: 25000 }).then(() => true, () => false))) {
          trail.push('NO-CARD')
          break
        }
        const state = await card.first().getAttribute('data-tour-card')
        if (state === 'done') { trail.push('DONE'); break }
        const at = (await card.first().getAttribute('data-tour-step')) ?? ''
        const key = at.split(':')[1]
        same = at === last ? same + 1 : 0
        last = at
        if (same > 12) { trail.push(`STUCK@${key}`); break }
        // pill = the runner stepped aside for an open layer (a picker, a menu). A user still presses the step's control
        // when it's on screen; otherwise wait for the layer to close.
        const pill = state === 'pill'
        const plan = (await plannedSteps(page, tour.key)) ?? tour.steps
        const step = plan.find((s) => s.key === key)
        const next = card.first().getByRole('button', { name: NEXT })
        const isExplained = (await card.first().locator('[data-tour-explain]').count()) > 0
        const hint = SAMPLE[`$step:${tour.key}:${key}`]
        if (hint && !isExplained) {
          if (same === 0) trail.push(`${key}:hint`)
          await hint({ page, target: step?.target ? await find(page, step.target) : null, locale: LOCALE, rnd })
          continue
        }
        if (!step || ((step.advanceOn === 'manual' || isExplained) && !pill)) {
          if (same === 0) trail.push(`${key}:${isExplained ? 'explained' : 'next'}`)
          if (isExplained && same === 0) explained.push(key)
          if (await next.count()) await press(next.last())
          continue
        }
        if (step.advanceOn === 'manual' || isExplained) { if (same === 0) trail.push(`${key}:wait`); continue }
        if (!step.target) { if (await next.count()) await press(next.last()); continue }
        const t = await find(page, step.target)
        // Not on screen yet / waiting behind a layer: still logged once, so no step goes missing from the trail.
        if (!(await t.count())) { if (same === 0) trail.push(`${key}:wait`); continue }
        if (pill && step.advanceOn !== 'click' && step.advanceOn !== 'gone') { if (same === 0) trail.push(`${key}:wait`); continue }
        if (same === 0) trail.push(`${key}:${step.advanceOn}`)
        if (step.advanceOn === 'open' && step.selector && (await page.locator(step.selector).locator('visible=true').count())) continue
        // open on a whole dialog / form: the user fills it and presses its continue button.
        // (A row or card that opens a page or a dialog is pressed like a button.)
        if (step.advanceOn === 'open' && (await t.evaluate((el) => el.matches('form, [role=dialog], [role=alertdialog]') || (!!el.closest('[role=dialog], [role=alertdialog]') && !el.matches('button, a, [role=button], [role=radio], [data-slot=time-slot]'))))) {
          // Its confirm, else its primary (default variant) button: never Cancel (in Arabic the primary comes first).
          for (const q of ['button[type=submit]', '[data-slot$=footer] [data-slot=button]:not([data-variant=outline])']) {
            const go = t.locator(q).locator('visible=true').last()
            if (await go.count()) { await press(go); break }
          }
          continue
        }
        if (step.advanceOn === 'input') {
          const field = (await t.evaluate((el) => el.matches('input, textarea'))) ? t : t.locator('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea').first()
          if ((await field.count()) && !(await field.isDisabled())) {
            const cur = await field.inputValue()
            const want = SAMPLE[step.target]
            const val = typeof want === 'function' ? want({ locale: LOCALE, rnd, url: page.url() }) : (want ?? (cur || '10'))
            await field.fill('')
            await field.pressSequentially(String(val), { delay: 10 })
            await page.waitForTimeout(250)
            // A typed field moves on with Next (lists and boxes move on by themselves).
            const still = (await card.first().getAttribute('data-tour-step')) === at
            if (still && (await next.count()) && (await next.last().isEnabled())) await press(next.last())
            continue
          }
          const box = t.locator('[role=radio]:not([data-state=checked]), [role=checkbox]:not([data-state=checked]), [role=switch]').locator('visible=true')
          const self = await t.evaluate((el) => ['radio', 'checkbox', 'switch'].includes(el.getAttribute('role')))
          if (self || (await box.count())) {
            await press(self ? t : box.first())
            await page.waitForTimeout(300)
            const still = (await card.first().getAttribute('data-tour-step')) === at
            if (still && (await next.count()) && (await next.last().isEnabled())) await press(next.last())
            continue
          }
          const opener = t.locator('[role=combobox], button').first()
          await press((await opener.count()) ? opener : t)
          await page.waitForTimeout(400)
          // Only the open list's options (a list still closing keeps its old ones).
          const option = page.locator('[role=listbox]:visible [role=option]:not([aria-disabled=true]):not([data-disabled]):not([disabled]), [role=menu]:visible [role=menuitemradio]:not([data-disabled])')
          if (await option.count()) {
            await press(option.nth((await option.count()) > 1 ? 1 : 0))
            await page.waitForTimeout(300)
            const still = (await card.first().getAttribute('data-tour-step')) === at
            if (still && (await next.count()) && (await next.last().isEnabled())) await press(next.last())
          }
          continue
        }
        // A real press; when something sits over it (a toast, the card's shadow), the element's own click().
        const how = (await press(t)) ? 'press' : await t.evaluate((el) => (el.click(), 'dom'), null, { timeout: 3000 }).catch(() => 'miss')
        if (how !== 'press' && same === 0) trail.push(`(${how})`)
      }
      console.log(`${tour.key} as ${role} :: ${trail.join(' → ')}${explained.length ? `  [explained: ${explained.join(', ')}]` : ''}`)
      expect(trail.at(-1), trail.join(' → ')).toBe('DONE')
      // A DONE with nothing walked means the run never really started (e.g. a stale run in the tab).
      expect(trail.length, 'no step walked').toBeGreaterThan(1)
      await expect(card.first()).toContainText(DONE[LOCALE])
      expect(errors, errors.join('\n')).toEqual([])
    })
  }
}
