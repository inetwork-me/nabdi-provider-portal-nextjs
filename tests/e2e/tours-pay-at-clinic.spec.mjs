// Guided tours v2 · «الدفع في العيادة» (pay-at-clinic) end to end, from Help: the front desk (AR + EN), the admin and
// the accountant (AR). From the case to its pay page, then records a cash payment: the case turns paid; resets after.
// Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'pay-at-clinic'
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
  { locale: 'ar', role: 'receptionist', shots: true },
  { locale: 'en', role: 'receptionist', shots: true },
  { locale: 'ar', role: 'accountant' },
]

for (const { locale, role, shots } of RUNS) {
  test(`${TOUR} (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'pay')
    await expect(page).toHaveURL(/\/bookings\/cases\/NB-C-[^/]+\/?(\?|$)/)
    await waiting(page)
    await snap('1-first')
    await page.locator('[data-tour="case-pay"]').click()
    await expect(page).toHaveURL(/\/pay/)

    await atStep(page, TOUR, 'code')
    await expect(page.locator('[data-tour="pay-code"]')).toBeVisible()
    await next(page)

    await atStep(page, TOUR, 'cash')
    await waiting(page)
    await snap('2-waiting')
    await page.locator('[data-tour="pay-cash"]').click()

    await atStep(page, TOUR, 'record')
    await snap('3-last')
    await page.locator('[data-tour="cash-confirm"]').click()

    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'مدفوعة' : 'Paid')
    await snap('4-done')
    await expect(page).toHaveURL(/\/bookings\/cases\/NB-C-[^/]+\/?(\?|$)/)
    await expect(page.locator('[data-slot="case-status"]')).toContainText(locale === 'ar' ? 'مدفوعة' : 'Paid')
  })
}
