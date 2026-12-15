// Guided tours v2: «خطط الرعاية» (care-plans) end to end: opens the first plan by clicking it and adds a real session.
// Admin in AR + EN; the coordinator and the doctor in EN.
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

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/care-plans-${name}-${info.project.name}.png` }) : null)

for (const [locale, role] of [['ar', 'admin'], ['en', 'admin'], ['en', 'coordinator'], ['en', 'doctor']]) {
  test(`care-plans (${locale}, ${role})`, async ({ page }, info) => {
    test.setTimeout(90000)
    const tag = `${locale}-${role}`
    await startTour(page, locale, role, 'care-plans')

    await atStep(page, 'care-plans', 'plans')
    await expect(page).toHaveURL(/\/home-care\/plans\/?(\?|$)/)
    await shot(page, info, `${tag}-1-first`)
    await next(page)

    await atStep(page, 'care-plans', 'open')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${tag}-2-waiting`)
    await page.locator('[data-tour="plan-card"] a').first().click()
    await expect(page).toHaveURL(/\/home-care\/plans\/[^/?]+/)

    await atStep(page, 'care-plans', 'sessions')
    const sessions = page.locator('[data-tour="plan-sessions"] ol > li')
    const before = await sessions.count()
    await next(page)

    await atStep(page, 'care-plans', 'add')
    await page.locator('[data-tour="plan-add-session"]').click()
    await atStep(page, 'care-plans', 'save')
    await page.locator('[data-tour="session-save"]').click()

    await atStep(page, 'care-plans', 'pause')
    await expect(sessions).toHaveCount(before + 1)
    await shot(page, info, `${tag}-3-last`)
    await next(page)
    await done(page)
    await shot(page, info, `${tag}-4-done`)
  })
}
