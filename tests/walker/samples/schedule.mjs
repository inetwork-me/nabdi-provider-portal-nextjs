// Walker values + hints for the schedule tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return

const NEXT = /^(التالي|Next)$/
const stepOf = (card) => card.getAttribute('data-tour-step')

/**
 * A Date Field pair (date-range) or a single Date Field: open the first empty field and pick a free future day (a
 * different one per run), then press Next if the step is still on screen. The generic walker can't work the calendar.
 */
export async function pickDate({ page, target, rnd }) {
  const card = page.locator('[data-tour-card]:visible').first()
  const at = await stepOf(card)
  const field = target?.locator('[data-slot="date-field"]').first()
  if (field && (await field.count()) && (await field.getAttribute('data-placeholder')) !== null) {
    await field.click()
    await page.waitForTimeout(500)
    const today = new Date().toISOString().slice(0, 10)
    const isos = await page.locator('[data-iso]:not([aria-disabled="true"])').locator('visible=true').evaluateAll((els, t) => els.map((e) => e.dataset.iso).filter((x) => x > t), today)
    if (isos.length) {
      await page.locator(`[data-iso="${isos[Number(rnd()) % isos.length]}"]`).locator('visible=true').first().click()
      // Bottom Sheet below 768: the pick waits for its confirm button.
      const confirm = page.locator('[data-vaul-drawer] [data-slot=drawer-footer] button:not([data-variant=outline])').locator('visible=true')
      if (await confirm.count()) await confirm.first().click()
    } else await page.keyboard.press('Escape')
    await page.waitForTimeout(400)
  }
  if ((await stepOf(card)) === at) {
    const next = card.getByRole('button', { name: NEXT })
    if ((await next.count()) && (await next.last().isEnabled())) await next.last().click().catch(() => {})
  }
}

/**
 * Add shift from the page top: the walker's staff pick may already work that day (overlap: Save disabled) or work at
 * another branch then (warning). A user picks someone else: try the next staff member until Save is free and clean.
 */
async function freeShift({ page }) {
  const save = page.locator('[data-tour="shift-save"]').locator('visible=true').first()
  if (!(await save.count())) return
  const clean = async () => !(await save.isDisabled()) && !(await page.locator('[data-tour="shift-form"] [data-slot="alert"]').locator('visible=true').count())
  for (let i = 0; i < 10 && !(await clean()); i++) {
    await page.locator('[data-tour="shift-staff"] [role=combobox], [data-tour="shift-staff"] [aria-haspopup=dialog]').first().click()
    await page.waitForTimeout(400)
    const opts = page.locator('[role=listbox]:visible [role=option]')
    const n = await opts.count()
    if (!n) break
    await opts.nth((i + 2) % n).click()
    await page.waitForTimeout(1200) // the live dry run (250 ms debounce + the check)
  }
  await save.click({ timeout: 3000 }).catch(() => {})
  await page.waitForTimeout(800)
}

export default {
  'hours-capacity': '3',
  'rule-late-fee': '30',
  'rule-policy': ({ locale }) => (locale === 'ar' ? 'تقدر تلغي مجانًا قبل موعدك بوقت كافي.' : 'You can cancel for free with enough notice.'),
  'decline-reason': ({ locale }) => (locale === 'ar' ? 'الفترة مزحومة بالمواعيد، اختر أيام ثانية' : 'Busy period, please pick other dates'),
  'holiday-name': ({ locale, rnd }) => (locale === 'ar' ? `عطلة تجريبية ${rnd()}` : `Demo holiday ${rnd()}`),
  '$step:public-holidays:dates': pickDate,
  '$step:add-shift-form:save': freeShift,
}
