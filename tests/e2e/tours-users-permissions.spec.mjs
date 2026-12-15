// Guided tours v2: «ادعُ مستخدم وحدد صلاحياته» (users-permissions) end to end from Help, as the admin.
// Invites a new user (demo data) and opens the permissions matrix, then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/users-permissions-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

for (const locale of ['ar', 'en']) {
  test(`users-permissions as admin (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    const name = locale === 'ar' ? 'ريم القحطاني' : 'Reem Alqahtani'
    await startFromHelp(page, locale, 'admin', 'users-permissions')

    await atStep(page, 'users-permissions', 'users')
    await snap(page, info, `${locale}-admin-1-first`)
    await next(page)

    await atStep(page, 'users-permissions', 'invite')
    await waiting(page)
    await snap(page, info, `${locale}-admin-2-waiting`)
    await page.locator('[data-tour="page-primary"]:visible').first().click()

    await atStep(page, 'users-permissions', 'name')
    await page.locator('[data-tour="invite-name"] input').fill(name)
    await next(page)

    await atStep(page, 'users-permissions', 'mobile')
    await page.locator('[data-tour="invite-mobile"] input').fill('551234567')
    await next(page)

    await atStep(page, 'users-permissions', 'email')
    await page.locator('[data-tour="invite-email"] input').fill(`reem.${locale}@example.com`)
    await next(page)

    await atStep(page, 'users-permissions', 'role')
    await page.locator('[data-tour="invite-role"] button').first().click()
    await page.getByRole('option').first().click()

    await atStep(page, 'users-permissions', 'branches')
    await page.locator('[data-tour="invite-branches"] [role="checkbox"]').first().click()
    await next(page)

    await atStep(page, 'users-permissions', 'send')
    await waiting(page)
    await page.locator('[data-tour="invite-submit"]').click()

    await atStep(page, 'users-permissions', 'permissions')
    await expect(page.getByText(name).first()).toBeVisible()
    await page.locator('[data-tour="page-secondary"]:visible').first().click()
    await expect(page).toHaveURL(/\/settings\/users\/permissions/)

    await atStep(page, 'users-permissions', 'matrix')
    await snap(page, info, `${locale}-admin-3-last`)
    await next(page)

    await done(page)
    await snap(page, info, `${locale}-admin-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
