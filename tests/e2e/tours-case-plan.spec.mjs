// Guided tours v2 · «افتح حالة وسوّ خطة علاج» (case-plan) end to end, from Help: the doctor (AR + EN), the admin (AR)
// and the front desk (open-case-only: opens the case and sees the plan, AR). Doctor / admin add a service to the
// in-session patient's plan and send it, for real on the demo data; resets after. Screenshots go to $TOUR_SHOTS.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'case-plan'
const shot = (page, info, locale, name) => (process.env.TOUR_SHOTS ? page.screenshot({ path: `${process.env.TOUR_SHOTS}/${TOUR}-${locale}-${info.project.name}-${name}.png` }) : null)
async function startFromHelp(page, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${TOUR}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

const RUNS = [
  { locale: 'ar', role: 'doctor', shots: true },
  { locale: 'en', role: 'doctor', shots: true },
  { locale: 'ar', role: 'admin' },
]

for (const { locale, role, shots } of RUNS) {
  test(`${TOUR} (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'case')
    await expect(page).toHaveURL(/\/bookings\/check-ins/)
    await waiting(page)
    await snap('1-first')
    await page.locator('[data-tour="board-case"]').click()
    await expect(page).toHaveURL(/\/bookings\/cases\/NB-C-/)

    await atStep(page, TOUR, 'plan')
    const rows = page.locator('[data-tour="plan-table"] tr[data-line]')
    await expect(rows.first()).toBeVisible() // count() doesn't wait: let the plan load first
    const before = await rows.count()
    await next(page)

    await atStep(page, TOUR, 'add')
    await page.locator('[data-tour="plan-add"]').click()

    await atStep(page, TOUR, 'service')
    await waiting(page)
    await snap('2-waiting')
    await page.locator('[data-tour="addservice-list"] [role="radio"]').last().click()

    await atStep(page, TOUR, 'addLine')
    await page.locator('[data-tour="addservice-confirm"]').click()

    await atStep(page, TOUR, 'send')
    await expect(rows).toHaveCount(before + 1)
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, TOUR, 'sendConfirm')
    await snap('3-last')
    await page.locator('[data-tour="sendplan-confirm"]').click()

    await done(page)
    await snap('4-done')
    await expect(page.locator('[data-slot="case-status"]')).toContainText(locale === 'ar' ? 'بانتظار موافقة المريض' : 'Awaiting patient approval')
  })
}

// Front desk (open-case-only): the two steps that don't need full access.
test(`${TOUR} (ar, receptionist: open-case-only)`, async ({ page }) => {
  await startFromHelp(page, 'ar', 'receptionist')
  await atStep(page, TOUR, 'case')
  await expect(card(page)).toContainText('خطوة 1 من 2')
  await page.locator('[data-tour="board-case"]').click()
  await atStep(page, TOUR, 'plan')
  await next(page)
  await done(page)
})
