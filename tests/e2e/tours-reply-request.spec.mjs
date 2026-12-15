// Guided tours v2 pilot: «اقبل أو اعتذر عن طلب نبضي» (reply-request) end to end, as the front desk, from Help.
// Accepts the first waiting request and declines the next one on the demo data, then resets it.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

for (const locale of ['ar', 'en']) {
  test(`reply-request (${locale})`, async ({ page }) => {
    await page.goto(url(locale, '/help', 'receptionist'))
    await page.locator('[data-tour-row="reply-request"] button').first().click()

    await atStep(page, 'reply-request', 'requests')
    await expect(page).toHaveURL(/\/bookings\/?(\?|$)/)
    const cards = page.locator('[data-slot="request-card"]')
    await expect(cards.nth(1)).toBeVisible()
    const before = await cards.count()
    await next(page)

    await atStep(page, 'reply-request', 'countdown')
    await next(page)

    // The tour waits for the real «قبول»: no Next on the card.
    await atStep(page, 'reply-request', 'accept')
    await waiting(page)
    await expect(card(page).locator('button').filter({ hasText: /^(التالي|Next)$/ })).toHaveCount(0)
    await page.locator('[data-tour="request-accept"] button').click()

    await atStep(page, 'reply-request', 'decline')
    await expect(page.locator('[data-slot="request-card"]')).toHaveCount(before - 1)
    await page.locator('[data-tour="request-decline"] button').click()

    // The reasons live in the dialog: the card still points at them.
    await atStep(page, 'reply-request', 'reason')
    await expect(page.locator('[data-tour="decline-reasons"]')).toBeVisible()
    await page.locator('[data-tour="decline-reasons"] [role="radio"]').nth(1).click()
    await next(page)

    await atStep(page, 'reply-request', 'confirm')
    await page.locator('[data-tour="decline-confirm"]').click()

    await atStep(page, 'reply-request', 'list')
    await page.locator('[data-tour="tab-list"]').click()
    await expect(page).toHaveURL(/\/bookings\/list/)
    await done(page)
    await page.goto(url(locale, '/bookings'))
    await expect(page.locator('[data-slot="request-card"]')).toHaveCount(before - 2)
  })
}
