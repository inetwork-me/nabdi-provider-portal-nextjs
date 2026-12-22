// v1.2 Home care vehicles, end to end as the admin (brief §12 step 5):
//  1. flag the IV kit on HC-04 (Kit check dialog) → NB-HV-4826 shows «ناقصها: عدة المحلول» on Visits → coverage popover
//     → «غيّر المركبة» → HC-01 → «انقلها» → «مغطّاة»;
//  2. reorder HC-01's route (keyboard) → the dialog and the toast name only the patient whose arrival time changes.
// Resets the demo data before and after. Run: npx playwright test tests/e2e/v12-vehicles.spec.mjs --workers=1
import { test, expect } from '@playwright/test'
import { resetData, url } from './tour-helpers.mjs'

test.setTimeout(180000)
test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

const dialog = (page) => page.getByRole('dialog').last()

test('flag the IV kit → 4826 missing → change vehicle to HC-01 → covered', async ({ page }) => {
  await page.goto(url('ar', '/home-care/vehicles/HC-04', 'admin'), { waitUntil: 'networkidle' })
  // The seed's 7:05 check already flags the IV kit, so the dialog opens flagged: complete the kit first («الشنطة كاملة»).
  await page.locator('[data-tour="page-primary"]:visible').first().click()
  let d = dialog(page)
  await expect(d.locator('[data-tour="kit-check-list"]')).toBeVisible()
  let iv = d.getByRole('checkbox', { name: /عدة المحلول الوريدي/ })
  if (!(await iv.isChecked())) await iv.click()
  await d.getByRole('button', { name: 'رجوع' }).click()
  await d.getByRole('button', { name: 'الشنطة كاملة' }).click()
  await expect(page.getByText('انحفظ فحص العدة').first()).toBeVisible()
  await expect(d).toBeHidden()

  // Now flag it: «فيه شي ناقص» → untick the IV kit → note → «بلّغ عن النقص».
  await page.locator('[data-tour="page-primary"]:visible').first().click()
  d = dialog(page)
  await d.locator('[data-tour="kit-check-flag"]').click()
  iv = d.getByRole('checkbox', { name: /عدة المحلول الوريدي/ })
  if (await iv.isChecked()) await iv.click()
  await expect(iv).not.toBeChecked()
  await d.locator('[data-tour="kit-check-note"]').fill('المحاليل والكانيولا خلصت أمس')
  await expect(d).toContainText('عبير القرني')
  await d.locator('[data-tour="kit-check-submit"]').click()
  await expect(page.getByText('وصلنا بلاغ النقص').first()).toBeVisible()

  await page.goto(url('ar', '/home-care/visits', 'admin'), { waitUntil: 'networkidle' })
  const cell = page.locator('[data-tour="visit-coverage"][data-visit="NB-HV-4826"]:visible').first()
  await expect(cell).toHaveAttribute('data-state', 'missing')
  await expect(cell).toContainText('ناقصها: عدة المحلول')
  await cell.click()
  await expect(page.locator('[data-tour="coverage-popover"]:visible').first()).toContainText('HC-01')
  await page.locator('[data-tour="coverage-change-vehicle"]:visible').first().click()
  const cv = dialog(page)
  const first = cv.locator('[data-tour="change-vehicle-option"]').first()
  // The first can-cover option (the Radio) is HC-01, preselected; its row reads «فيها عدة المحلول … توصل 2:25 م».
  await expect(cv.getByRole('radio', { name: /HC-01/ })).toBeChecked()
  await expect(cv).toContainText('2:25')
  await first.click()
  await cv.locator('[data-tour="change-vehicle-submit"]').click()
  await expect(page.getByText('نقلنا الزيارة إلى HC-01').first()).toBeVisible()
  await expect(page.locator('[data-tour="visit-coverage"][data-visit="NB-HV-4826"]:visible').first()).toHaveAttribute('data-state', 'covered')
})

test('reorder HC-01: only the patient whose arrival time changes is told', async ({ page }) => {
  await page.goto(url('ar', '/home-care/vehicles/HC-01', 'admin'), { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'رتّب الجولة' }).first().click()
  const d = dialog(page)
  // Nouf (4:00 PM) goes before Faisal Al-Harbi (12:30 PM): Nouf still arrives ~3:55 PM, Faisal moves after her.
  const nouf = d.getByRole('button', { name: /حرّك نوف العتيبي/ })
  await nouf.focus()
  await page.keyboard.press('ArrowUp')
  await expect(d).toContainText('فيصل الحربي')
  const info = d.getByRole('status').or(d.locator('[data-slot="alert"]')).last()
  await expect(info).toContainText('فيصل') // the Info names first names («… برسالة نصية وواتساب: فيصل.»)
  await expect(info).not.toContainText('نوف')
  await d.getByRole('button', { name: 'احفظ الترتيب' }).click()
  await expect(page.getByText('انحفظ ترتيب الجولة').first()).toBeVisible()
  await expect(page.getByText(/بلّغنا فيصل/).first()).toBeVisible()
})
