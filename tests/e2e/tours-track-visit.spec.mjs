// Guided tours v2: «تابع الزيارة لحظة بلحظة» (track-visit) end to end: opens the first visit from the list by clicking
// it and sends the tracking link for real. Admin in AR + EN, the coordinator in EN, the field practitioner (own visits) in AR.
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

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/track-visit-${name}-${info.project.name}.png` }) : null)

for (const [locale, role] of [['ar', 'admin'], ['en', 'admin'], ['en', 'coordinator'], ['ar', 'field']]) {
  test(`track-visit (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const tag = `${locale}-${role}`
    await startTour(page, locale, role, 'track-visit')

    await atStep(page, 'track-visit', 'visits')
    await expect(page).toHaveURL(/\/home-care\/visits\/?(\?|$)/)
    await shot(page, info, `${tag}-1-first`)
    await next(page)

    // Opening the visit (a click on the row) moves the tour on.
    await atStep(page, 'track-visit', 'open')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${tag}-2-waiting`)
    await page.locator('[data-tour="visit-row"]:visible').first().click()
    await expect(page).toHaveURL(/\/home-care\/visits\/NB-HV-/)

    await atStep(page, 'track-visit', 'timeline')
    await next(page)

    await atStep(page, 'track-visit', 'send')
    await waiting(page)
    await shot(page, info, `${tag}-3-last`)
    await page.locator('[data-tour="visit-sendlink"] button:not([role])').click()
    await done(page)
    await expect(page.locator('[data-sonner-toast]').filter({ hasText: /انرسل رابط التتبع|Tracking link sent/ })).toBeVisible()
    await shot(page, info, `${tag}-4-done`)
  })
}
