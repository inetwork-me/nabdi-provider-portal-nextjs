// Guided tours v2 · e2e helpers (docs/TOURS.md). Run against the dev server: npx playwright test tests/e2e/tours-* --workers=1
import { expect } from '@playwright/test'

export const BASE = process.env.PP_BASE ?? 'http://localhost:3400'
/** The site prefix of the static build (`/nabdi-provider-portal-nextjs` on GitHub Pages), '' on the dev server. */
export const PREFIX = process.env.PP_PREFIX ?? ''
// The static build serves folders: /ar/help/ (trailing slash).
export const url = (locale, path, as) => `${BASE}${PREFIX}/${locale}${path === '/' ? '' : path}${PREFIX ? '/' : ''}${as ? `?as=${as}` : ''}`

/** Reset the demo data (dev server only; on the static build every test context starts from the seed in a fresh IndexedDB). */
export async function resetData(request) {
  if (PREFIX) return
  const res = await request.post(`${BASE}/api/dev/reset`, { headers: { 'x-dev-reset': '1' } })
  expect(res.ok()).toBeTruthy()
}

export const card = (page) => page.locator('[data-tour-card]')
/** Wait for the card on step `key` of `tour` (data-tour-step="<tour>:<step>"), not as the pill. */
export async function atStep(page, tour, key) {
  await expect(card(page)).toHaveAttribute('data-tour-step', `${tour}:${key}`, { timeout: 20000 })
}
/** The card's primary «التالي» / Next (or «خلّصت» / Finish). */
export async function next(page) {
  await card(page).locator('button').filter({ hasText: /^(التالي|خلّصت|Next|Finish)$/ }).click()
}
/** The ring is on the step target and the card says it's waiting. */
export async function waiting(page) {
  await expect(page.locator('[data-tour-ring]')).toBeVisible()
  await expect(page.locator('[data-tour-waiting]')).toBeVisible()
}
export async function done(page) {
  await expect(card(page)).toHaveAttribute('data-tour-card', 'done', { timeout: 20000 })
}
