// Guided tours v2 · «سجّل إن المريض ما حضر» (no-show) end to end, from Help: the front desk (AR + EN) and the doctor
// (AR). Marks the first patient who is 15+ minutes late as a no-show on the demo data, then resets.
// Screenshots go to $TOUR_SHOTS when set.
import { test, expect } from '@playwright/test'
import { atStep, card, done, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const TOUR = 'no-show'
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
  { locale: 'ar', role: 'doctor' },
]

for (const { locale, role, shots } of RUNS) {
  test(`${TOUR} (${locale}, ${role})`, async ({ page }, info) => {
    const snap = (name) => (shots ? shot(page, info, locale, name) : null)
    await startFromHelp(page, locale, role)

    await atStep(page, TOUR, 'late')
    await expect(page).toHaveURL(/\/bookings\/check-ins/)
    await waiting(page)
    await snap('1-first')
    const btn = page.locator('[data-tour="board-noshow"]')
    const id = await btn.locator('xpath=ancestor::*[@data-slot="check-in-card"]').getAttribute('data-id')
    await btn.click()

    await atStep(page, TOUR, 'confirm')
    await waiting(page)
    await snap('2-waiting')
    await snap('3-last')
    await page.locator('[data-tour="noshow-confirm"]').click()

    await done(page)
    await expect(card(page)).toContainText(locale === 'ar' ? 'لم يحضر' : 'no-show')
    await snap('4-done')
    await expect(page.locator(`[data-tour="board-expected"] [data-id="${id}"]`)).toHaveCount(0)
  })
}
