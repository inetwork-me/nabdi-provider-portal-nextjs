// Guided tours v2 · v1.3 «اقترح موعد ثاني» end to end, from Help: tour 36 offer-time-booking (NB-B-4813) and tour 37
// offer-time-visit (NB-HV-4862), AR + EN. Resets the data before and after. Screenshots go to $TOUR_SHOTS when set.
// Run: npx playwright test tests/e2e/tours-offer-time.spec.mjs --workers=1
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const shot = (page, info, tour, locale, name) => (process.env.TOUR_SHOTS ? page.screenshot({ path: `${process.env.TOUR_SHOTS}/${tour}-${locale}-${info.project.name}-${name}.png` }) : null)
async function startFromHelp(page, tour, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${tour}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const free = '[data-tour="offer-times"] [data-slot="time-slot"][data-state="available"]'

for (const { locale, role } of [{ locale: 'ar', role: 'receptionist' }, { locale: 'en', role: 'admin' }]) {
  test(`offer-time-booking (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(120000)
    const T = 'offer-time-booking'
    const snap = (n) => shot(page, info, T, locale, n)
    await startFromHelp(page, T, locale, role)
    await atStep(page, T, 'open')
    await waiting(page)
    await page.locator('[data-tour="booking-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/NB-B-4813/)
    await atStep(page, T, 'cancel')
    await page.locator('[data-tour="booking-cancel"]:visible').first().click()
    await atStep(page, T, 'suggest')
    await snap('1-dialog')
    await next(page)
    await atStep(page, T, 'time1')
    await page.locator(free).first().click()
    await atStep(page, T, 'time2')
    await page.locator(free).first().click()
    await atStep(page, T, 'note')
    await next(page)
    await atStep(page, T, 'destination')
    await page.locator('[data-tour="offer-destination-wallet"]:visible').first().click()
    await atStep(page, T, 'send')
    await snap('2-send')
    await page.locator('[data-tour="offer-send"]:visible').first().click()
    await atStep(page, T, 'waiting')
    await snap('3-waiting')
    await next(page)
    await atStep(page, T, 'held')
    await next(page)
    await atStep(page, T, 'reply')
    await page.locator('[data-tour="offer-demo-pick-0"]:visible').first().click()
    await atStep(page, T, 'moved')
    await expect(page.locator('[data-tour="booking-status"]:visible').first()).toContainText(locale === 'ar' ? 'تغيّر موعده' : /Rescheduled/i)
    await next(page)
    await done(page)
    await snap('4-done')
  })
}

for (const { locale, role } of [{ locale: 'ar', role: 'coordinator' }, { locale: 'en', role: 'admin' }, { locale: 'ar', role: 'admin' }, { locale: 'en', role: 'coordinator' }]) {
  test(`offer-time-visit (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(120000)
    const T = 'offer-time-visit'
    const snap = (n) => shot(page, info, T, locale, n)
    await startFromHelp(page, T, locale, role)
    await atStep(page, T, 'menu')
    await waiting(page)
    await page.locator('[aria-haspopup][aria-label$="NB-HV-4862"]:visible').first().click()
    await atStep(page, T, 'cancel')
    await page.locator('[data-tour="hv-cancel-item"]:visible').first().click()
    await atStep(page, T, 'suggest')
    await snap('1-dialog')
    await next(page)
    await atStep(page, T, 'options')
    await next(page)
    await atStep(page, T, 'send')
    await page.locator('[data-tour="visit-offer-send"]:visible').first().click()
    await atStep(page, T, 'open')
    await page.locator('[data-tour="visit-row"]:visible').first().click()
    await atStep(page, T, 'held')
    await snap('2-waiting')
    await next(page)
    await atStep(page, T, 'withdraw')
    await page.locator('[data-tour="visit-offer-withdraw"]:visible').first().click()
    await atStep(page, T, 'confirm')
    await page.locator('[data-tour="visit-offer-withdraw-confirm"]:visible').first().click()
    await atStep(page, T, 'back')
    await next(page)
    await done(page)
    await snap('3-done')
  })
}
