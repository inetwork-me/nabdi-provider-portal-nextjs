// Walker values + hints for the home-care tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return

const NEXT = /^(التالي|خلّصت|Next|Finish)$/
const card = (page) => page.locator('[data-tour-card]:visible').first()
/** Press the card's Next when the step is still on screen (a typed field moves on with Next). */
async function next(page, at) {
  if (at !== undefined && (await card(page).getAttribute('data-tour-step').catch(() => null)) !== at) return
  const b = card(page).getByRole('button', { name: NEXT })
  if (await b.count()) await b.last().click({ timeout: 3000 }).catch(() => {})
}
const stepOf = (page) => card(page).getAttribute('data-tour-step').catch(() => null)
/** Type into a field the walker reaches by a hint (shared search boxes: one value per tour, not per selector). */
const typeIn = (value) => async ({ page, target, locale }) => {
  if (!target || !(await target.count())) return
  const at = await stepOf(page)
  const v = typeof value === 'function' ? value(locale) : value
  await target.fill('')
  await target.pressSequentially(v, { delay: 10 })
  await page.waitForTimeout(400)
  await next(page, at)
}
/** A Date Field (shared Date Picker): open it, pick the day (Popover ≥ 768; the Bottom Sheet needs its confirm). */
const pickDate = (iso) => async ({ page, target }) => {
  if (!target || !(await target.count())) return
  const at = await stepOf(page)
  const field = target.locator('[data-slot="date-field"]').first()
  if ((await field.getAttribute('data-state')) !== 'open') await field.click({ timeout: 4000 }).catch(() => {})
  await page.waitForTimeout(400)
  const day = page.locator(`[data-iso="${iso}"]:visible`).first()
  if (await day.count()) await day.click({ timeout: 4000 }).catch(() => {})
  const sheet = page.locator('[data-vaul-drawer] [data-slot="drawer-footer"] button:visible')
  if (await sheet.count()) await sheet.first().click({ timeout: 3000 }).catch(() => {})
  await page.waitForTimeout(300)
  await next(page, at)
}

/** Press the step's control once the page has refreshed after the previous save (the button swaps its label then). */
const afterRefresh = async ({ page, target }) => {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(800)
  if (target && (await target.count())) await target.click({ timeout: 4000 }).catch(() => {})
}

/** Below 1024 the page's second action sits in the ⋯ menu: when its item is off (already cancelled), the menu stays open
 *  over the next step. A user closes it; the walker presses Esc, then Next. */
const closeMenu = async ({ page }) => {
  const at = await stepOf(page)
  if (await page.locator('[role="menu"]:visible').count()) await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  await next(page, at)
}

export default {
  'plan-sessions-count': '12',
  'plan-price': '180',
  'plans-search': ({ locale }) => (locale === 'ar' ? 'ال' : 'a'),
  '$step:visits-search:search': typeIn('NB-HV-48'),
  '$step:practitioners-filter:search': typeIn((l) => (l === 'ar' ? 'منى' : 'Mona')),
  '$step:vehicles-filter:search': typeIn('HC-0'),
  '$step:new-plan:goals': async ({ page, target, locale }) => {
    const at = await stepOf(page)
    const input = target?.locator('input').first()
    if (input && (await input.count())) {
      await input.fill('')
      await input.pressSequentially(locale === 'ar' ? 'المشي بدون عكاز' : 'Walk without a crutch', { delay: 5 })
    }
    await next(page, at)
  },
  // HC-05 back until its seeded date (Thu 17 Dec); any day from today on works.
  // A user presses the swapped button once the page shows it; a press on the old label gets «wrongStatus».
  '$step:visit-cancel:timeline': closeMenu,
  '$step:pause-plan:resume': afterRefresh,
  '$step:pause-practitioner:menu2': afterRefresh,
  '$step:vehicle-service:menu2': afterRefresh,
  '$step:vehicle-service:until': pickDate('2026-12-17'),
  '$step:vehicle-service:until2': pickDate('2026-12-17'),
  // Reorder: the first free stop's handle, moved down with the keyboard (a drag in real use), then Next.
  '$step:vehicle-reorder:move': async ({ page }) => {
    const at = await stepOf(page)
    const handle = page.locator('[data-tour="reorder-list"] li[data-state="free"] button').first()
    if (await handle.count()) {
      await handle.focus()
      await page.keyboard.press('ArrowDown')
      await page.waitForTimeout(800)
    }
    await next(page, at)
  },
}
