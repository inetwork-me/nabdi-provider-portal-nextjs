// Guided tours v2: «حالة زيارتك» (visit-status), read-only, field practitioner only: opens their first visit from the
// list and reads where its status shows (status changes live in the field app). AR + EN.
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
const noNext = (page) => expect(card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ })).toHaveCount(0)

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/visit-status-${name}-${info.project.name}.png` }) : null)

for (const locale of ['ar', 'en']) {
  test(`visit-status (${locale}, field)`, async ({ page }, info) => {
    test.setTimeout(90000)
    await startTour(page, locale, 'field', 'visit-status')

    await atStep(page, 'visit-status', 'visits')
    await expect(page).toHaveURL(/\/home-care\/visits\/?(\?|$)/)
    await shot(page, info, `${locale}-1-first`)
    await next(page)

    await atStep(page, 'visit-status', 'open')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${locale}-2-waiting`)
    await page.locator('[data-tour="visit-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/home-care\/visits\/NB-HV-/)

    await atStep(page, 'visit-status', 'timeline')
    await next(page)
    await atStep(page, 'visit-status', 'link')
    await next(page)
    await atStep(page, 'visit-status', 'code')
    await shot(page, info, `${locale}-3-last`)
    await next(page)
    await done(page)
    await shot(page, info, `${locale}-4-done`)
  })
}
