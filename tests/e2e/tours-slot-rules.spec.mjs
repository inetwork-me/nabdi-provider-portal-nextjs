// Guided tours v2: «قواعد المواعيد» (slot-rules) end to end, as the admin, from Help «كل الجولات».
// Changes the branch slot length and saves, adds a clinic slot length, then resets. TOURS_SHOTS=<folder> saves screenshots.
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

const TOUR = 'slot-rules'
/** Picks the n-th option that isn't the current value of the field's Select (desktop: Radix listbox; 768: bottom sheet list). */
async function pick(page, field, n = 1) {
  await page.locator(`[data-tour="${field}"] button`).first().click()
  await page.locator('[role="option"]:visible:not([data-state="checked"]):not([aria-selected="true"])').nth(n).click()
}

for (const locale of ['ar', 'en']) {
  test(`${TOUR} (${locale})`, async ({ page }, info) => {
    test.setTimeout(120000)
    await start(page, locale, 'admin')

    await atStep(page, TOUR, 'rules')
    await expect(page).toHaveURL(/\/schedule\/rules/)
    await shot(page, info, locale, '1-first')
    await next(page)

    // A prefilled Select: the card offers «التالي» and moves on once the user picks another length.
    await atStep(page, TOUR, 'slot')
    await pick(page, 'rule-slot-length', 0)

    await atStep(page, TOUR, 'save')
    // Mark the form: the save's refresh remounts it (key = rules.updatedAt), and the mark is gone once it has.
    await page.locator('[data-tour="rule-card"]').evaluate((el) => { el.dataset.e2eOld = '1' })
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, TOUR, 'clinic')
    // The save refreshes and remounts the form (key = rules.updatedAt): let it land before opening the dialog.
    await expect(page.getByText(/انحفظت القواعد|Rules saved/).first()).toBeVisible()
    await expect(page.locator('[data-tour="rule-card"][data-e2e-old]')).toHaveCount(0)
    // One «عدّل» per clinic with its own length.
    const edits = page.locator('[data-tour="rule-card"] button[data-slot="button"][aria-label]:not([data-tour])')
    const before = await edits.count()
    await waiting(page)
    await shot(page, info, locale, '2-waiting')
    await page.locator('[data-tour="rule-slot-add"]').click()

    await atStep(page, TOUR, 'pick')
    await pick(page, 'slot-clinic', 0)

    await atStep(page, TOUR, 'length')
    await pick(page, 'slot-length', 0)

    await atStep(page, TOUR, 'clinicSave')
    await page.locator('[data-tour="slot-save"]').click()

    await atStep(page, TOUR, 'overrides')
    await expect(edits).toHaveCount(before + 1)
    await shot(page, info, locale, '3-last')
    await next(page)
    await done(page)
    await shot(page, info, locale, '4-done')
  })
}
