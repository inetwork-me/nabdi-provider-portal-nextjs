// Guided tours v2: «ردّ على تقييم» (reply-review) end to end: opens «بانتظار الرد», picks a quick reply and posts it for
// real. Admin in AR + EN; the doctor (own reviews, none awaiting in the seed) walks the explained path in EN.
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

const shot = (page, info, name) => (process.env.TOURS_SHOTS ? page.screenshot({ path: `${process.env.TOURS_SHOTS}/reply-review-${name}-${info.project.name}.png` }) : null)

for (const locale of ['ar', 'en']) {
  test(`reply-review (${locale}, admin)`, async ({ page }, info) => {
    test.setTimeout(90000)
    await startTour(page, locale, 'admin', 'reply-review')

    await atStep(page, 'reply-review', 'awaiting')
    await waiting(page)
    await noNext(page)
    await shot(page, info, `${locale}-1-first`)
    await page.locator('[data-tour="tab-awaiting"]:visible').first().click()
    await expect(page).toHaveURL(/tab=awaiting/)

    await atStep(page, 'reply-review', 'review')
    const cards = page.locator('[role="article"]')
    await expect(cards.first()).toBeVisible()
    const before = await cards.count()
    await next(page)

    // A quick reply fills the box; the real «انشر الرد» then finishes the tour.
    await atStep(page, 'reply-review', 'write')
    await shot(page, info, `${locale}-2-waiting`)
    await page.locator('[data-tour="review-composer"] button').first().click()
    await expect(page.locator('[data-tour="review-composer"] textarea')).not.toHaveValue('')
    await next(page)

    await atStep(page, 'reply-review', 'send')
    await shot(page, info, `${locale}-3-last`)
    await page.locator('[data-tour="review-send"]').click()
    await done(page)
    await expect(cards).toHaveCount(before - 1)
    await shot(page, info, `${locale}-4-done`)
  })
}

test('reply-review (en, doctor: nothing awaiting, explained)', async ({ page }) => {
  test.setTimeout(90000)
  await startTour(page, 'en', 'doctor', 'reply-review')
  await atStep(page, 'reply-review', 'awaiting')
  await page.locator('[data-tour="tab-awaiting"]:visible').first().click()
  for (const k of ['review', 'write', 'send']) {
    await atStep(page, 'reply-review', k)
    await next(page)
  }
  await done(page)
})
