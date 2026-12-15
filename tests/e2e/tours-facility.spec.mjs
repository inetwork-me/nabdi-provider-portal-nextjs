// Guided tours v2: «بيانات المنشأة والفروع والعيادات» (facility) end to end from Help, as the admin.
// Saves an edited About text, hides the first clinic from Nabdi and shows it again (demo data), then resets the data.
import { test, expect } from '@playwright/test'
import { atStep, card, done, next, resetData, url, waiting } from './tour-helpers.mjs'

test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const SHOTS = process.env.PP_SHOTS
const snap = (page, info, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/facility-${info.project.name}-${name}.png` }) : null)

async function startFromHelp(page, locale, role, key) {
  await page.goto(url(locale, '/help', role), { waitUntil: 'networkidle' })
  const row = page.locator(`[data-tour-row="${key}"] button`).last()
  await expect(async () => {
    if (!(await row.isVisible())) await page.getByRole('button', { name: /^(All tours|كل الجولات)/ }).click()
    await expect(row).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 30000 })
  await row.click()
}

const SECTION = {
  ar: { branches: 'الفروع', clinics: 'العيادات والتخصصات' },
  en: { branches: 'Branches', clinics: 'Clinics & specialties' },
}
/** The settings side nav: links ≥ 1024, a «القسم» Select below. */
async function goSection(page, locale, key) {
  const nav = page.locator('[data-tour="settings-nav"]')
  const link = nav.getByRole('link', { name: SECTION[locale][key], exact: true })
  // Links ≥ 1024, a Select below: wait for whichever this width shows.
  await expect(link.or(nav.getByRole('combobox')).first()).toBeVisible()
  if (await link.isVisible()) return link.click()
  await nav.getByRole('combobox').click()
  await page.getByRole('option', { name: SECTION[locale][key], exact: true }).click()
}

for (const locale of ['ar', 'en']) {
  test(`facility as admin (${locale})`, async ({ page }, info) => {
    test.setTimeout(150000)
    await startFromHelp(page, locale, 'admin', 'facility')

    await atStep(page, 'facility', 'preview')
    await snap(page, info, `${locale}-admin-1-first`)
    await next(page)

    await atStep(page, 'facility', 'about')
    const about = page.locator('[data-tour="facility-about"] textarea')
    await about.fill(`${await about.inputValue()} ${locale === 'ar' ? 'نستقبلكم من 8 الصبح.' : 'Open from 8 am.'}`)
    await snap(page, info, `${locale}-admin-2-waiting`)
    // A click on the next step's target (Save) passes the filled field and is that step too.
    await page.locator('[data-tour="facility-save"]').click()

    await atStep(page, 'facility', 'branches')
    // Saved: the Save button is disabled again (nothing left to save).
    await expect(page.locator('[data-tour="facility-save"]')).toBeDisabled()
    await goSection(page, locale, 'branches')
    await expect(page).toHaveURL(/\/settings\/branches/)

    await atStep(page, 'facility', 'branchMenu')
    await next(page)

    await atStep(page, 'facility', 'clinics')
    await goSection(page, locale, 'clinics')
    await expect(page).toHaveURL(/\/settings\/clinics/)

    await atStep(page, 'facility', 'hide')
    await waiting(page)
    const sw = page.locator('[data-tour="clinic-visible"]:visible [role="switch"]').first()
    const before = await sw.getAttribute('aria-checked')
    await sw.click()

    await atStep(page, 'facility', 'show')
    await expect(sw).not.toHaveAttribute('aria-checked', before)
    await snap(page, info, `${locale}-admin-3-last`)
    await sw.click()

    await done(page)
    await expect(sw).toHaveAttribute('aria-checked', before)
    await snap(page, info, `${locale}-admin-4-done`)
    await expect(card(page)).toContainText(locale === 'ar' ? 'كفو! خلّصت الجولة' : 'Nice! Tour finished')
  })
}
