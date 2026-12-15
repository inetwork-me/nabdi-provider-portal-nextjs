// Guided tours v2: «الإجازات والعطل» (leave-holidays) end to end, from Help «كل الجولات»: as the admin (approves the
// first waiting request, adds a leave, ends on the holidays) and as a doctor (asks for their own leave). Resets the data.
// TOURS_SHOTS=<folder> saves screenshots.
import { test, expect } from '@playwright/test'
import { atStep, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

async function start(page, locale, role) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${TOUR}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const shot = (page, info, locale, name) =>
  process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/${TOUR}-${locale}-${info.project.name}-${name}.png` }) : null

const TOUR = 'leave-holidays'
const DAY = '2026-12-24'
/** Picks option `n` of the field's Select (desktop: Radix listbox; 768: bottom sheet list). */
async function pick(page, field, n = 0) {
  await page.locator(`[data-tour="${field}"] button`).first().click()
  await page.locator('[role="option"]:visible').nth(n).click()
}
/** The From date of the range: opens the Hijri picker, taps the day (768: then «أكّد التاريخ»). */
async function pickDay(page, iso) {
  await page.locator('[data-tour="date-range"] [data-slot="date-field"]').first().click()
  await page.locator(`[data-iso="${iso}"]:visible`).first().click()
  const confirm = page.getByRole('button', { name: /^(أكّد التاريخ|Confirm date)$/ })
  if (await confirm.isVisible()) await confirm.click()
}

for (const locale of ['ar', 'en']) {
  test(`${TOUR} as admin (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await start(page, locale, 'admin')

    await atStep(page, TOUR, 'leave')
    await expect(page).toHaveURL(/\/schedule\/leave/)
    await shot(page, info, locale, 'admin-1-first')
    await next(page)

    await atStep(page, TOUR, 'approve')
    await waiting(page)
    await shot(page, info, locale, 'admin-2-waiting')
    await page.locator('[data-tour="leave-approve"]:visible').first().click()

    // Affected bookings (radio choices) only when the leave hits bookings; otherwise the step is skipped.
    await expect(page.locator('[data-tour-card]')).toHaveAttribute('data-tour-step', /leave-holidays:(handling|approveConfirm)/, { timeout: 20000 })
    if ((await page.locator('[data-tour-card]').getAttribute('data-tour-step')) === `${TOUR}:handling`) await next(page)

    await atStep(page, TOUR, 'approveConfirm')
    await page.locator('[data-tour="leave-approve-confirm"]').click()

    await atStep(page, TOUR, 'add')
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, TOUR, 'staff')
    await pick(page, 'leave-staff', 0)

    await atStep(page, TOUR, 'type')
    await next(page)

    await atStep(page, TOUR, 'dates')
    await pickDay(page, DAY)

    await atStep(page, TOUR, 'save')
    await page.locator('[data-tour="leave-save"]').click()

    await atStep(page, TOUR, 'list')
    // Admin + affected bookings: Review leave opens for the new one. Close it; the leave stays waiting.
    if (await page.locator('[data-tour="leave-approve-confirm"]').isVisible()) await page.keyboard.press('Escape')
    await next(page)

    await atStep(page, TOUR, 'holidays')
    await shot(page, info, locale, 'admin-3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, 'admin-4-done')
  })

  test(`${TOUR} as doctor (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await start(page, locale, 'doctor')

    await atStep(page, TOUR, 'leave')
    await expect(page).toHaveURL(/\/schedule\/leave/)
    const rows = page.locator('[data-tour="leave-table"] tbody tr')
    const before = await rows.count()
    await shot(page, info, locale, 'doctor-1-first')
    await next(page)

    await atStep(page, TOUR, 'add')
    await waiting(page)
    await shot(page, info, locale, 'doctor-2-waiting')
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, TOUR, 'type')
    await pick(page, 'leave-type', 2)

    await atStep(page, TOUR, 'dates')
    await pickDay(page, DAY)

    await atStep(page, TOUR, 'save')
    await page.locator('[data-tour="leave-save"]').click()

    await atStep(page, TOUR, 'list')
    await shot(page, info, locale, 'doctor-3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, 'doctor-4-done')
    if (info.project.name === 'desktop') await expect(rows).toHaveCount(before + 1)
  })
}
