// Guided tours v2 · «سجّل حضور مريض» (check-in) end to end, from Help: the front desk (AR + EN) and the admin (AR).
// Checks in the first expected patient (the booking code is prefilled on the demo) and sees them in Waiting; resets.
// Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'check-in'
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
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'checkin')
    await expect(page).toHaveURL(/\/bookings\/check-ins/)
    await waiting(page)
    await snap('1-first')
    const first = page.locator('[data-tour="board-expected"] [data-slot="check-in-card"]').first()
    const id = await first.getAttribute('data-id')
    await page.locator('[data-tour="board-checkin"]').click()

    // The code is prefilled on the demo: the step waits for «سجّل الحضور».
    await atStep(page, TOUR, 'confirm')
    await expect(page.locator('[data-tour="checkin-code"] input').first()).not.toHaveValue('')
    await waiting(page)
    await snap('2-waiting')
    await page.locator('[data-tour="checkin-confirm"]').click()

    await atStep(page, TOUR, 'waiting')
    await expect(page.locator(`[data-tour="board-waiting"] [data-id="${id}"]`)).toBeVisible()
    await expect(page.locator(`[data-tour="board-expected"] [data-id="${id}"]`)).toHaveCount(0)
    await snap('3-last')
    await next(page)
    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'سجّلت حضور المريض' : 'You checked the patient in')
    await snap('4-done')
  })
}
