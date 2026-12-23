// v1.3 Cancel with options, end to end (brief §14.5 a–f). Resets the demo data before and after each test.
// Run: npx playwright test tests/e2e/v13-cancel-options.spec.mjs --workers=1 --project=desktop
import fs from 'node:fs'
import path from 'node:path'
import { test, expect } from '@playwright/test'
import { BASE, resetData, url } from './tour-helpers.mjs'

test.setTimeout(180000)
test.beforeEach(async ({ request }) => resetData(request))
test.afterEach(async ({ request }) => resetData(request))

// The live store copies a collection from the seed on its first read; until then the seed is the state.
const db = (c) => {
  const live = path.join(process.cwd(), 'data', 'db', `${c}.json`)
  return JSON.parse(fs.readFileSync(fs.existsSync(live) ? live : path.join(process.cwd(), 'data', 'seed', `${c}.json`), 'utf8'))
}
const booking = (id) => db('bookings').find((b) => b.id === id)
const visit = (id) => db('visits').find((v) => v.id === id)
const dialog = (page) => page.getByRole('dialog').last()
// The refund rows written after `ids` (the set of refund ids before the action), with their payment's booking / visit.
const newRefunds = (ids) => {
  const pays = new Map(db('payments').map((p) => [p.id, p]))
  return db('refunds').filter((r) => !ids.has(r.id)).map((r) => ({ ...r, ref: pays.get(r.paymentId)?.bookingId ?? pays.get(r.paymentId)?.visitId ?? null }))
}
const refundIds = () => new Set(db('refunds').map((r) => r.id))
const act = (page, p, body) => page.request.post(`${BASE}/api/actions/${p}`, { data: body })

test('(a) suggest 2 times on NB-B-4813 → held slots refused to others → patient picks → moved', async ({ page }) => {
  await page.goto(url('ar', '/bookings/NB-B-4813', 'receptionist'), { waitUntil: 'networkidle' })
  await page.locator('[data-tour="booking-cancel"]:visible').first().click()
  const d = dialog(page)
  await expect(d.locator('[data-tour="offer-choice-suggest"]')).toBeVisible()
  const free = d.locator('[data-tour="offer-times"] [data-slot="time-slot"][data-state="available"]')
  await free.first().click()
  await expect(d.locator('[data-tour="offer-times"] [data-slot="time-slot"][data-state="selected"], [data-tour="offer-times"] [aria-pressed="true"], [data-tour="offer-times"] [aria-checked="true"]').first()).toBeVisible()
  await free.first().click()
  await d.locator('[data-tour="offer-destination-wallet"]').click()
  await d.locator('[data-tour="offer-send"]').click()
  await expect(page.getByText(/أرسلنا الاقتراح ل/).first()).toBeVisible()
  await expect(page.locator('[data-tour="offer-countdown"]:visible').first()).toBeVisible()

  const b = booking('NB-B-4813')
  expect(b.status).toBe('awaiting-patient')
  expect(b.timeOffer.times).toHaveLength(2)
  expect(b.timeOffer.refundDestination).toBe('wallet')
  // Someone else books the first held time with the same doctor → refused.
  const other = db('patients').find((p) => p.id !== b.patientId && /^p-/.test(p.id))
  const held = b.timeOffer.times[0]
  const startsAt = held.startsAt
  const res = await act(page, 'bookings/create', { patientId: other.id, serviceId: b.serviceId, doctorId: b.doctorId, startsAt, channel: 'walkin' })
  expect(res.status()).toBe(409)

  // «جرّب رد المريض» → time 1 → the booking moves there.
  await page.locator('[data-tour="offer-demo-pick-0"]:visible').first().click()
  await expect.poll(() => booking('NB-B-4813').status).toBe('rescheduled')
  expect(booking('NB-B-4813').startsAt).toBe(startsAt)
})

test('(b) Rayan declines → cancelled, wallet refund + credit note', async ({ page }) => {
  await page.goto(url('ar', '/bookings/NB-B-4810', 'admin'), { waitUntil: 'networkidle' })
  const ids = refundIds()
  const notes = db('creditNotes').length
  await page.locator('[data-tour="offer-demo-decline"]:visible').first().click()
  await expect(page.getByText(/رفض الأوقات المقترحة/).first()).toBeVisible()
  expect(booking('NB-B-4810').status).toBe('cancelled')
  const rf = newRefunds(ids)
  expect(rf).toHaveLength(1)
  expect(rf[0]).toMatchObject({ ref: 'NB-B-4810', destination: 'wallet', status: 'done' })
  expect(db('creditNotes').length).toBe(notes + 1)
})

test('(c) Saud lets it expire → cancelled, refund to wallet', async ({ page }) => {
  await page.goto(url('ar', '/home-care/visits/NB-HV-4814', 'coordinator'), { waitUntil: 'networkidle' })
  const ids = refundIds()
  await page.locator('[data-tour="offer-demo-expire"]:visible').first().click()
  await expect.poll(() => visit('NB-HV-4814').status).toBe('cancelled')
  expect(visit('NB-HV-4814').timeOffer.status).toBe('expired')
  expect(newRefunds(ids)).toEqual([expect.objectContaining({ ref: 'NB-HV-4814', destination: 'wallet' })])
})

test('(d) withdraw → back as it was, holds released', async ({ page }) => {
  const before = visit('NB-HV-4814') ?? null
  await page.goto(url('ar', '/home-care/visits/NB-HV-4814', 'admin'), { waitUntil: 'networkidle' })
  await page.locator('[data-tour="visit-offer-withdraw"]:visible').first().click()
  await page.locator('[data-tour="visit-offer-withdraw-confirm"]:visible').first().click()
  await expect.poll(() => visit('NB-HV-4814').status).toBe('assigned')
  const v = visit('NB-HV-4814')
  expect(v.timeOffer.status).toBe('withdrawn')
  if (before) expect([v.date, v.time, v.practitionerId]).toEqual([before.date, before.time, before.practitionerId])
  // Rayan's booking too: withdraw → confirmed, the held times free again.
  await page.goto(url('ar', '/bookings/NB-B-4810', 'admin'), { waitUntil: 'networkidle' })
  await page.locator('[data-tour="offer-withdraw"]:visible').first().click()
  await page.locator('[data-tour="offer-withdraw-confirm"]:visible').first().click()
  await expect.poll(() => booking('NB-B-4810').status).toBe('confirmed')
})

test('(e) Ghada and Noura: Suggest disabled (too late)', async ({ page }) => {
  await page.goto(url('ar', '/bookings/NB-B-4564', 'admin'), { waitUntil: 'networkidle' })
  await page.locator('[data-tour="booking-cancel"]:visible').first().click()
  let d = dialog(page)
  await expect(d).toContainText('باقي أقل من ساعتين')
  await expect(d.locator('[data-tour="offer-choice-suggest"] [role="radio"], [data-tour="offer-choice-suggest"] input').first()).toBeDisabled()
  await page.keyboard.press('Escape')

  await page.goto(url('ar', '/home-care/visits/NB-HV-4821', 'admin'), { waitUntil: 'networkidle' })
  // ≥1024 the page top shows «ألغِ الزيارة»; below that it sits in «المزيد».
  const top = page.locator('[data-tour="page-secondary"]:visible')
  if (await top.count()) await top.first().click()
  else {
    await page.getByRole('button', { name: 'المزيد' }).first().click()
    await page.getByRole('menuitem', { name: /ألغِ الزيارة/ }).first().click()
  }
  d = dialog(page)
  await expect(d).toContainText('ما يمديك تقترح')
  await expect(d.locator('[data-tour="visit-offer-choice-suggest"] [role="radio"], [data-tour="visit-offer-choice-suggest"] input').first()).toBeDisabled()
})

test('(f) receptionist can’t offer on a visit; coordinator can’t offer on a booking', async ({ page }) => {
  await page.goto(url('ar', '/bookings', 'receptionist'), { waitUntil: 'networkidle' })
  expect((await act(page, 'home-care/offer-times', { id: 'NB-HV-4862', check: true })).status()).toBe(403)
  await page.goto(url('ar', '/home-care/visits', 'coordinator'), { waitUntil: 'networkidle' })
  expect((await act(page, 'bookings/offer-times', { id: 'NB-B-4813', check: true })).status()).toBe(403)
  await page.goto(url('ar', '/bookings/NB-B-4813', 'coordinator'), { waitUntil: 'networkidle' })
  await expect(page.locator('[data-tour="offer-dialog"]')).toHaveCount(0)
  await page.goto(url('ar', '/bookings/NB-B-4813', 'doctor'), { waitUntil: 'networkidle' })
  // The doctor sees the badge only: the cancel button is absent or disabled (GatedButton).
  const btn = page.locator('[data-tour="booking-cancel"]:visible')
  if (await btn.count()) await expect(btn.first()).toBeDisabled()
})
