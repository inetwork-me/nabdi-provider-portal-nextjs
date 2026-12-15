// Guided tours v2 · «احجز موعد جديد» (new-booking) end to end, from Help: the front desk (AR + EN) and the admin (AR).
// Walks the 5-step form with the real controls and confirms a booking on the demo data, then resets it.
// Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'new-booking'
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
  { locale: 'ar', role: 'admin' },
]

for (const { locale, role, shots } of RUNS) {
  test(`${TOUR} (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    const primary = page.locator('[data-tour="booking-confirm"]')
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'new')
    await expect(page).toHaveURL(/\/bookings\/?(\?|$)/)
    await waiting(page)
    await snap('1-first')
    // The Bookings page's own «حجز جديد» (the Help page has a page-primary too, while the route is still changing).
    await page.locator('[data-tour="page-primary"][href*="/bookings/new"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/new/)

    await atStep(page, TOUR, 'patient')
    await waiting(page)
    await snap('2-waiting')
    await page.locator('[data-tour="booking-patient-list"] [role="radio"]').first().click()
    await atStep(page, TOUR, 'toService')
    await primary.click()

    await atStep(page, TOUR, 'service')
    await page.locator('[data-tour="booking-service-list"] [role="radio"]').first().click()
    await atStep(page, TOUR, 'toDoctor')
    await primary.click()

    await atStep(page, TOUR, 'doctor')
    await page.locator('[data-tour="booking-doctor-list"] [role="radio"]').first().click()
    await atStep(page, TOUR, 'toTime')
    await primary.click()

    await atStep(page, TOUR, 'slot')
    await page.locator('[data-tour="booking-time"] [role="radiogroup"][aria-labelledby] [role="radio"]:not([aria-disabled="true"])').first().click()
    await atStep(page, TOUR, 'toConfirm')
    await primary.click()

    await atStep(page, TOUR, 'book')
    await waiting(page)
    await primary.click()

    await atStep(page, TOUR, 'booked')
    await expect(page).toHaveURL(/\/bookings\/NB-/)
    await expect(page.locator('[data-tour="booking-status"]')).toContainText(locale === 'ar' ? 'مؤكد' : 'Confirmed')
    await snap('3-last')
    await next(page)
    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'حجزت موعد جديد' : 'You booked a new appointment')
    await snap('4-done')
  })
}
