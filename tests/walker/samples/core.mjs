// Walker values + hints for the core tours. Format:
//   '<data-tour id or raw selector>': 'text' | ({ locale, rnd }) => 'text'   → what to type in that field (default: its
//                                                                              current value, else '10')
//   '$step:<tour key>:<step key>': async ({ page, target, locale, rnd }) => {}  → do the step yourself (the walker's
//                                                                              generic press / fill can't), then return
// Hints run on every loop turn while their step is current, so each one looks at the page first and does only the
// next missing bit (open → pick → close → Next).

const NEXT = /^(التالي|خلّصت|Next|Finish)$/
const vis = (l) => l.locator('visible=true')
/** A real press; when something sits over the control (a toast, the card's shadow), the element's own click(). */
const press = (l) =>
  l.click({ timeout: 4000 }).then(
    () => true,
    () => l.evaluate((el) => (el.click(), true), null, { timeout: 3000 }).catch(() => false),
  )
const card = (page) => page.locator('[data-tour-card]:visible').first()
/** The tour card's Next, when it can be pressed. */
const pressNext = async (page) => {
  const next = card(page).getByRole('button', { name: NEXT })
  if ((await next.count()) && (await next.last().isEnabled())) await press(next.last())
}
/** An open Radix layer (menu, popover, select list) that the user closes before going on. */
const openPopup = (page) => vis(page.locator('[data-radix-popper-content-wrapper] [role=menu], [data-radix-popper-content-wrapper] [role=listbox]'))
/** A mark on the target's element, so a hint knows what it already did on this step. */
const mark = (target, name) => target.evaluate((el, n) => { el.dataset[n] = '1' }, name).catch(() => {})
const marked = (target, name) => target.evaluate((el, n) => el.dataset[n] === '1', name).catch(() => false)

/** Radio lists laid out in a grid: the centre of the list is the gap between cards, so press the first free card. */
const pickRadio = (list) => async ({ page }) => {
  const r = vis(page.locator(`[data-tour="${list}"] [role=radio]:not([disabled]):not([data-disabled])`))
  if (await r.count()) await press(r.first())
}

/** DS Multi-select (Popover ≥ 768, Drawer below): open it, tick the first option, close it; Next if the step stays. */
const pickMulti = async ({ page, target }) => {
  if (!target || !(await target.count())) return
  const layer = '[data-radix-popper-content-wrapper], [data-vaul-drawer]'
  const options = vis(page.locator(layer).locator('[cmdk-item]'))
  if (await options.count()) {
    const ticked = vis(page.locator(layer).locator('[cmdk-item]:has([data-state=checked])'))
    if (!(await ticked.count())) await press(options.first())
    await mark(target, 'walkerPicked')
    // The Drawer applies with its footer button; the Popover closes on Escape.
    const apply = vis(page.locator('[data-vaul-drawer] [data-slot$=footer] [data-slot=button]:not([data-variant=outline])'))
    if (await apply.count()) await press(apply.first())
    else await page.keyboard.press('Escape')
    return
  }
  if (await marked(target, 'walkerPicked')) return void (await pressNext(page))
  await press(target.locator('[role=combobox]').first())
}

/** Hijri Date Field(s) inside the target: open the first empty one and pick a free day a few days ahead. */
const pickDate = async ({ page, target, rnd }) => {
  const cal = vis(page.locator('[data-radix-popper-content-wrapper] [data-slot=calendar], [data-vaul-drawer] [data-slot=calendar]'))
  if (await cal.count()) {
    const iso = await cal.first().evaluate((el, skip) => {
      const today = el.querySelector('[aria-current=date]')?.dataset.iso ?? ''
      const free = [...el.querySelectorAll('[data-iso]:not([aria-disabled])')].map((b) => b.dataset.iso).filter((d) => d > today)
      return free[Math.min(skip, free.length - 1)] ?? null
    }, 2 + (Number(rnd()) % 8))
    if (!iso) {
      // Nothing free on this page of the calendar: its «next month» arrow (the last header button).
      await press(cal.first().locator('button:not([data-iso])').last())
      return
    }
    await press(cal.first().locator(`[data-iso="${iso}"]`))
    // Below 768 the sheet has its own confirm button.
    const ok = vis(page.locator('[data-vaul-drawer] [data-slot$=footer] [data-slot=button]:not([data-variant=outline])'))
    if (await ok.count()) await press(ok.first())
    return
  }
  if (!target || !(await target.count())) return
  const empty = vis(target.locator('[data-slot=date-field][data-placeholder]'))
  if (await empty.count()) await press(empty.first())
  else await pressNext(page)
}

/** A route step on the settings side nav: its link at ≥ 1024, the «القسم» Select below. */
const settingsSection = (key, labels) => async ({ page, locale }) => {
  const link = vis(page.locator(`[data-tour="settings-nav"] a[href$="/settings/${key}"]`))
  if (await link.count()) return void (await press(link.first()))
  const option = vis(page.locator('[role=listbox] [role=option]')).filter({ hasText: labels[locale] ?? labels.ar })
  if (await option.count()) return void (await press(option.first()))
  const box = vis(page.locator('[data-tour="settings-nav"] [role=combobox]'))
  if (await box.count()) await press(box.first())
}

/** A valid Saudi IBAN (bank 80, random account), mod-97 check digits computed like lib/domain/iban.js. */
const iban = () => {
  const bban = `80${String(Date.now()).slice(-9).padStart(9, '0')}${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`
  let rem = 0
  for (const ch of `${bban}SA00`) for (const d of /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch) rem = (rem * 10 + Number(d)) % 97
  return `SA${String(98 - rem).padStart(2, '0')}${bban}`
}

/** A one-page PDF for upload fields. */
const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
)

/** Tick the first free box in a list of checkboxes when none is ticked; then Next (or `then`). */
const tickOne = (box, then) => async ({ page }) => {
  const list = page.locator(`[data-tour="${box}"]`)
  const on = await list.locator('[role=checkbox][data-state=checked], input[type=checkbox]:checked').count()
  if (!on) {
    const free = vis(list.locator('[role=checkbox]:not([disabled]):not([data-disabled])'))
    if (await free.count()) return void (await press(free.first()))
  }
  if (then) await then(page)
  else await pressNext(page)
}
const mobile = ({ rnd }) => `05${rnd()}${rnd()}`
const PLATE = 'أبحدرسصطعقكلمنهوى'

export default {
  // users-permissions: the email step wants an address (match '@'); mobiles are Saudi «05…» (10 digits).
  'invite-email': ({ rnd }) => `walker${rnd()}@example.sa`,
  'invite-mobile': mobile,
  'prac-mobile': mobile,
  // practitioners: SCFHS number «12-RN-45821» (step match ^\d{2}-[A-Z]{2}-\d{5}$).
  // vehicle-add: Saudi plate letters (lib/domain/plate.js) and up to 4 digits.
  'vehicle-plate-letters': () => Array.from({ length: 3 }, () => PLATE[Math.floor(Math.random() * PLATE.length)]).join(' '),
  'vehicle-plate-number': ({ rnd }) => rnd(),
  'prac-scfhs': ({ rnd }) => `${String(rnd()).slice(0, 2)}-RN-${String(rnd()).slice(0, 4)}${Number(rnd()) % 10}`,
  // contract-bank: a real-format IBAN (the dialog checks mod-97 and the bank code) and a holder name.
  'bank-iban': () => iban(),
  'bank-holder': ({ locale }) => (locale === 'ar' ? 'مستشفى طيبة' : 'Taibah Hospital'),

  // firstDay: «branch» opens the branch menu (the card folds to a pill). A user closes it before going on.
  '$step:firstDay:status': async ({ page }) => {
    if (await openPopup(page).count()) return void (await page.keyboard.press('Escape'))
    await pressNext(page)
  },
  '$step:firstDay:bell': async ({ page, target }) => {
    if (await openPopup(page).count()) return void (await page.keyboard.press('Escape'))
    if (target && (await target.count())) await press(target)
  },

  // firstDay: «account» opens the user menu; its «المساعدة» item goes to Help, like the nav's.
  '$step:firstDay:help': async ({ page, target, locale }) => {
    const item = vis(page.locator('[role=menu] [role=menuitem]')).filter({ hasText: locale === 'en' ? /^Help$/ : /^المساعدة$/ })
    if (await item.count()) return void (await press(item.first()))
    if (await openPopup(page).count()) return void (await page.keyboard.press('Escape'))
    if (target && (await target.count())) await press(target)
  },

  // new-booking: the patient / service / doctor lists are two-column grids.
  '$step:new-booking:patient': pickRadio('booking-patient-list'),
  '$step:new-booking:service': pickRadio('booking-service-list'),
  '$step:new-booking:doctor': pickRadio('booking-doctor-list'),
  // Any free slot (not the first: two runs at once would race for the same one).
  '$step:new-booking:slot': async ({ page, rnd }) => {
    const free = vis(page.locator('[data-tour="booking-time"] [data-slot="time-slot"]:not([aria-disabled="true"])'))
    const n = await free.count()
    if (n) await press(free.nth(Number(rnd()) % n))
  },

  // reschedule-cancel: «Cancel with options» opens on «اقترح موعد ثاني»; tick «ألغِ الموعد» (its radio, not the row's
  // description), then confirm.
  '$step:reschedule-cancel:choose': async ({ page }) => {
    const r = vis(page.locator('[data-tour="offer-choice-cancel"] [role=radio]'))
    if (await r.count()) await press(r.first())
  },
  '$step:reschedule-cancel:confirm': async ({ page, target }) => {
    const r = vis(page.locator('[data-tour="offer-choice-cancel"] [role=radio]:not([data-state=checked])'))
    if (await r.count()) return void (await press(r.first()))
    if (target && (await target.count()) && (await target.isEnabled())) await press(target)
  },

  // Date ranges (DS Date Field → Hijri Date Picker).
  '$step:working-days:dates': pickDate,
  '$step:leave-holidays:dates': pickDate,

  // Multi-selects.
  '$step:edit-service:branches': pickMulti,
  '$step:practitioners:areas': pickMulti,
  '$step:vehicle-add:services': pickMulti,
  '$step:vehicle-add:insurance': pickDate,

  // users-permissions: «الفروع» is read-only in the tour (manual) but the invite needs one ticked.
  '$step:users-permissions:branches': tickOne('invite-branches'),
  // practitioners: the dialog also needs a service ticked (prac-services), a field the tour never points at.
  '$step:practitioners:save': tickOne('prac-services', async (page) => {
    const save = vis(page.locator('[data-tour="prac-save"]'))
    if ((await save.count()) && (await save.first().isEnabled())) await press(save.first())
  }),

  // edit-service: the new price must differ from the current one (the field opens on it): +5 %, still under review's 15 %.
  '$step:edit-service:newPrice': async ({ page }) => {
    const input = page.locator('[data-tour="price-field"] input').first()
    if (!(await input.count())) return
    const num = (v) => Number(String(v).replace(/[^\d.]/g, ''))
    // The price the dialog opened on, kept on the field so a later turn doesn't add 5 % again.
    const was = await input.evaluate((el) => el.dataset.walkerWas ?? (el.dataset.walkerWas = el.value))
    const want = Math.round((num(was) || 100) * 1.05)
    if (num(await input.inputValue()) !== want) {
      await input.fill('')
      await input.pressSequentially(String(want), { delay: 10 })
      return
    }
    await pressNext(page)
  },
  // edit-service: the ⋯ menu opens; the user picks «عدّل السعر».
  '$step:edit-service:menu': async ({ page, target }) => {
    const item = vis(page.locator('[role=menu] [role=menuitem], [data-vaul-drawer] button')).filter({ hasText: /عدّل السعر|Edit price/i })
    if (await item.count()) return void (await press(item.first()))
    if (target && (await target.count())) await press(target)
  },

  // Settings side nav route steps.
  '$step:contract-bank:bank': settingsSection('bank', { ar: 'الحساب البنكي والتحصيل', en: 'Bank & collection' }),
  '$step:facility:branches': settingsSection('branches', { ar: 'الفروع', en: 'Branches' }),
  '$step:facility:clinics': settingsSection('clinics', { ar: 'العيادات والتخصصات', en: 'Clinics & specialties' }),

  // contract-bank: the change needs the bank's letter (a file) before the code; then the demo code shown under the field.
  '$step:contract-bank:letter': async ({ page, target }) => {
    if (target && !(await marked(target, 'walkerFile'))) {
      const file = page.locator('[data-tour="bank-letter"] input[type=file]')
      if (await file.count()) {
        await file.first().setInputFiles({ name: 'bank-letter.pdf', mimeType: 'application/pdf', buffer: PDF })
        await mark(target, 'walkerFile')
        return
      }
    }
    await pressNext(page)
  },
  '$step:contract-bank:otp': async ({ page }) => {
    const box = page.locator('[data-tour="bank-otp"]')
    const code = await box.evaluate((el) => [...el.querySelectorAll('bdi')].map((b) => b.textContent.trim()).find((x) => /^\d{6}$/.test(x)) ?? null).catch(() => null)
    if (!code) return
    const input = box.locator('input').first()
    if ((await input.inputValue()) !== code) {
      await input.fill('')
      await input.pressSequentially(code, { delay: 10 })
      return
    }
    await pressNext(page)
  },
}
