// Guided tours v2 · «غيّر الموعد أو ألغه» (reschedule-cancel) end to end, from Help: the front desk (AR + EN) and the
// admin (AR). Opens the first confirmed booking, moves it to a free slot, then cancels it; resets the data after.
// Below 1024 «غيّر الموعد» lives in the ⋯ menu. Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'reschedule-cancel'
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
const RESCHEDULE = { ar: 'غيّر الموعد', en: 'Reschedule' }

for (const { locale, role, shots } of RUNS) {
  test(`${TOUR} (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'open')
    await expect(page).toHaveURL(/\/bookings\/list\?status=confirmed/)
    await waiting(page)
    await snap('1-first')
    await page.locator('[data-tour="booking-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/bookings\/NB-/)

    await atStep(page, TOUR, 'reschedule')
    const secondary = page.locator('[data-tour="page-secondary"]:visible')
    if (await secondary.count()) await secondary.first().click()
    else {
      await page.locator('[data-tour="page-more"]:visible').first().click()
      await page.getByRole('menuitem', { name: RESCHEDULE[locale] }).click()
    }

    await atStep(page, TOUR, 'slot')
    await waiting(page)
    await snap('2-waiting')
    await page.locator('[data-tour="reschedule-slots"] [role="radiogroup"][aria-labelledby] [role="radio"]:not([aria-disabled="true"])').first().click()

    await atStep(page, TOUR, 'save')
    await page.locator('[data-tour="reschedule-save"]').click()

    await atStep(page, TOUR, 'cancel')
    await expect(page.getByText(locale === 'ar' ? 'تغيّر موعده' : /Rescheduled/).first()).toBeVisible()
    await page.locator('[data-tour="booking-cancel"]').click()

    // v1.3: the dialog opens on «اقترح موعد ثاني»; pick «ألغِ الموعد» first.
    await atStep(page, TOUR, 'choose')
    await page.locator('[data-tour="offer-choice-cancel"] [role="radio"]').click()

    await atStep(page, TOUR, 'confirm')
    await snap('3-last')
    await page.locator('[data-tour="cancel-confirm"]').click()

    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'ألغيته' : 'cancelled it')
    await snap('4-done')
    await expect(page.locator('[data-tour="booking-cancel"]')).toHaveCount(0)
  })
}
