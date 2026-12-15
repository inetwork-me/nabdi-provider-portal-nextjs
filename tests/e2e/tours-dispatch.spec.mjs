// Guided tours v2: «وزّع زيارات اليوم» (dispatch) end to end. Picks a practitioner for the waiting visit in the Assign
// dialog (real write on the demo data), then the explained steps. Admin in AR + EN, the coordinator in EN.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

async function startTour(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}
const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/dispatch-${name}-${info.project.name}.png` }) : null)

for (const [locale, role] of [['ar', 'admin'], ['en', 'admin'], ['en', 'coordinator']]) {
  test(`dispatch (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const tag = `${locale}-${role}`
    await startTour(page, locale, role, 'dispatch')

    await atStep(page, 'dispatch', 'awaiting')
    await expect(page).toHaveURL(/\/home-care\/?(\?|$)/)
    const rows = page.locator('[data-tour="dispatch-awaiting"] li')
    await expect(rows.first()).toBeVisible()
    const before = await rows.count()
    await shot(page, info, `${tag}-1-first`)
    await next(page)

    // Waits for the real «اختر ممارس»: no Next on the card.
    await atStep(page, 'dispatch', 'assign')
    await waiting(page)
    await expect(card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ })).toHaveCount(0)
    await shot(page, info, `${tag}-2-waiting`)
    await page.locator('[data-tour="dispatch-assign"] button').nth(1).click()

    // The dialog's «وزّعها»: the nearest is preselected.
    await atStep(page, 'dispatch', 'confirm')
    await expect(page.locator('[data-tour="assign-confirm"]')).toBeEnabled()
    await page.locator('[data-tour="assign-confirm"]').click()

    await atStep(page, 'dispatch', 'assigned')
    await expect(rows).toHaveCount(before - 1)
    await next(page)
    await atStep(page, 'dispatch', 'auto')
    await next(page)
    await atStep(page, 'dispatch', 'team')
    await shot(page, info, `${tag}-3-last`)
    await next(page)
    await done(page)
    await shot(page, info, `${tag}-4-done`)
  })
}
