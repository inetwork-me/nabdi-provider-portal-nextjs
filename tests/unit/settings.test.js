// Wave 6 domain rules: Settings (IBAN, OTP, invites, users, quiet hours, delivery, Q29 payout week), the Q4 permissions
// matrix ≡ roles.js, specialties (Q12), notifications (grouping, visibility) and help search.
import { describe, it, expect, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { validateIban, maskIban, last4Of, formatIban, SAUDI_BANKS } from '@/lib/domain/iban'
import {
  otpState, OTP_MAX_TRIES, inviteExpiry, inviteDaysLeft, userStatus, isLastAdmin, withinBranches, maskUserMobile, normalizeUserMobile,
  inQuiet, quietError, deliveryFor, prefsFor, appliesFromWeek, payoutBankFor, bankCheckDue, branchModulesLabel, keepsAChannel, nabdiSwitch,
  doctorLine, isLocked,
} from '@/lib/domain/settings'
import {
  ROLES, FLOWS, access, baseAccess, setAccessOverrides, overridesFrom, defaultMatrix, PERMISSION_ROWS, hiddenModulesFor,
} from '@/lib/domain/roles'
import { SPECIALTY_COUNT, specialtyOf, searchSpecialties } from '@/lib/domain/specialties'
import { groupByDay, visibleTo, dayGroup, timeLine, hrefOf } from '@/lib/domain/notifications'
import { searchArticles, toursFor } from '@/lib/domain/help'

const seed = (name) => JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'seed', `${name}.json`), 'utf8'))
const NOW = '2026-12-13T10:40:00+03:00'

afterEach(() => setAccessOverrides(null))

describe('IBAN (Q31)', () => {
  it('SA + 22 digits + mod-97, bank from its code', () => {
    expect(validateIban('SA35 1000 0000 1234 5678 9012')).toMatchObject({ ok: true, bankCode: '10' })
    expect(validateIban('sa3510000000123456789012').bank).toEqual(SAUDI_BANKS['10'])
    expect(validateIban('SA44 1000 0000 1234 5678 9012')).toEqual({ ok: false, error: 'ibanInvalid' })
    expect(validateIban('SA35 1000 0000 1234 5678 901')).toEqual({ ok: false, error: 'ibanInvalid' })
    expect(validateIban('GB82 WEST 1234 5698 7654 32')).toEqual({ ok: false, error: 'notSaudi' })
  })
  it('the seeded account passes and keeps last 4 = 4417', () => {
    const org = seed('org')
    expect(validateIban(org.bank.iban)).toMatchObject({ ok: true, bankCode: '80' })
    expect(last4Of(org.bank.iban)).toBe('4417')
    expect(maskIban(org.bank.iban)).toBe(org.bank.ibanMasked)
    expect(formatIban('SA3510000000123456789012')).toBe('SA35 1000 0000 1234 5678 9012')
  })
})

describe('OTP (Q30): 10 min, 5 tries, resend after 60 s', () => {
  const otp = { code: '482916', tries: 0 }
  it('live → expired at 10 min', () => {
    expect(otpState(otp, 0)).toEqual({ state: 'live', resendIn: 60, triesLeft: 5 })
    expect(otpState(otp, 61000).resendIn).toBe(0)
    expect(otpState(otp, 10 * 60000 - 1).state).toBe('live')
    expect(otpState(otp, 10 * 60000).state).toBe('expired')
  })
  it('locked after 5 wrong tries; none without a code', () => {
    expect(otpState({ ...otp, tries: OTP_MAX_TRIES - 1 }, 0)).toMatchObject({ state: 'live', triesLeft: 1 })
    expect(otpState({ ...otp, tries: OTP_MAX_TRIES }, 0)).toMatchObject({ state: 'locked', triesLeft: 0 })
    expect(otpState(null, 0).state).toBe('none')
  })
})

describe('bank change keeps the old account until verified (Q29)', () => {
  it('check due +1 working day; the payout week is fixed when it opens', () => {
    expect(bankCheckDue(NOW)).toBe('2026-12-14T10:40:00+03:00')
    expect(appliesFromWeek('2026-12-14T10:40:00+03:00')).toBe('2026-12-20')
    expect(appliesFromWeek('2026-12-13T08:00:00+03:00')).toBe('2026-12-20')
  })
  it('payoutBankFor: weeks before fromWeek → the previous account; pending change → the current', () => {
    const old = { last4: '4417' }
    const neu = { last4: '9012', fromWeek: '2026-12-20' }
    expect(payoutBankFor({ bank: old, bankChange: { status: 'pending', last4: '9012' } }, '2026-12-13')).toBe(old)
    expect(payoutBankFor({ bank: neu, bankPrevious: old }, '2026-12-13')).toBe(old)
    expect(payoutBankFor({ bank: neu, bankPrevious: old }, '2026-12-20')).toBe(neu)
  })
})

describe('users', () => {
  it('invite valid 7 days; Hind 5 days left (Q33), expired after', () => {
    expect(inviteExpiry('2026-12-11T09:00:00+03:00')).toBe('2026-12-18T09:00:00+03:00')
    const hind = seed('users').find((u) => u.id === 'u-hind')
    expect(inviteDaysLeft(hind, NOW)).toBe(5)
    expect(userStatus(hind, NOW)).toBe('invited')
    expect(userStatus(hind, '2026-12-18T09:00:00+03:00')).toBe('expired')
  })
  it('last admin: Sarah is the only all-branch admin; branch admins can’t reach other branches', () => {
    const users = seed('users')
    const sarah = users.find((u) => u.id === 'u-sarah')
    expect(isLastAdmin(sarah, users)).toBe(true)
    expect(isLastAdmin(users.find((u) => u.id === 'u-turki'), users)).toBe(false)
    expect(withinBranches({ branchIds: ['naseem'] }, ['naseem'])).toBe(true)
    expect(withinBranches({ branchIds: ['naseem'] }, ['aziziyah'])).toBe(false)
    expect(withinBranches({ branchIds: ['naseem'] }, 'all')).toBe(false)
  })
  it('mobile is masked, normalised from +966', () => {
    expect(maskUserMobile('0551232290')).toBe('05•• ••• 2290')
    expect(normalizeUserMobile('+966 55 123 2290')).toBe('0551232290')
  })
})

describe('quiet hours + delivery (§7.5, Q43)', () => {
  const quiet = { on: true, from: '23:00', to: '07:00' }
  it('crossing midnight; from = to is an error', () => {
    expect(inQuiet(quiet, '23:30')).toBe(true)
    expect(inQuiet(quiet, '06:59')).toBe(true)
    expect(inQuiet(quiet, '07:00')).toBe(false)
    expect(inQuiet({ ...quiet, on: false }, '23:30')).toBe(false)
    expect(quietError({ from: '22:00', to: '22:00' })).toBe('sameTime')
    expect(quietError({ from: '22:15', to: '07:00' })).toBe('timeInvalid')
    expect(quietError({ from: '22:00', to: '07:00' })).toBeNull()
  })
  it('SMS / WhatsApp drop out at night except the locked events; locked cells stay on', () => {
    const org = seed('org')
    const p = prefsFor({ notificationPrefs: { events: { newNabdiBooking: { sms: false } } } }, org)
    expect(p.events.newNabdiBooking.sms).toBe(true) // locked
    expect(isLocked('newNabdiBooking', 'sms')).toBe(true)
    const night = '2026-12-13T23:30:00+03:00'
    const day = '2026-12-13T12:00:00+03:00'
    const nb = deliveryFor(p, 'newNabdiBooking', night)
    expect(nb).toContain('sms')
    const ev = Object.keys(p.events).find((e) => e !== 'newNabdiBooking' && e !== 'newDevice' && (p.events[e].sms || p.events[e].whatsapp))
    expect(deliveryFor(p, ev, night).some((c) => c === 'sms' || c === 'whatsapp')).toBe(false)
    expect(deliveryFor(p, ev, day).some((c) => c === 'sms' || c === 'whatsapp')).toBe(true)
    expect(deliveryFor(p, null, day)).toEqual(['portal'])
  })
})

describe('Q4: the seeded permissions matrix ≡ roles.js', () => {
  it('every role × flow gives the same access with the seed overrides on', () => {
    const before = Object.fromEntries(ROLES.flatMap((r) => FLOWS.map((f) => [`${r}:${f.key}`, baseAccess(r, f.key)])))
    setAccessOverrides(overridesFrom(seed('permissions')))
    for (const r of ROLES) for (const f of FLOWS) expect(`${r}:${f.key}=${access(r, f.key)}`).toBe(`${r}:${f.key}=${before[`${r}:${f.key}`]}`)
  })
  it('the seeded values are the defaults; one changed cell changes that flow only', () => {
    const rows = seed('permissions')
    const dm = defaultMatrix()
    for (const r of rows) expect(r.values).toEqual(dm[r.key])
    expect(rows).toHaveLength(PERMISSION_ROWS.length)
    const edited = rows.map((r) => (r.key === 'contract-bank' ? { ...r, values: { ...r.values, accountant: 'none' } } : r))
    setAccessOverrides(overridesFrom(edited))
    expect(access('accountant', 'contract-bank')).toBe('none')
    expect(access('accountant', 'settlement')).toBe(baseAccess('accountant', 'settlement'))
  })
})

describe('modules per branch (Q2, Q3)', () => {
  it('Sharaie: home care + services off → «clinics only» label; bookings stay', () => {
    const sharaie = seed('branches').find((b) => b.id === 'sharaie')
    expect(branchModulesLabel(sharaie.modulesOff)).toBe('clinicsOnly')
    const hidden = hiddenModulesFor({ branch: sharaie, role: 'admin' })
    expect(hidden).toEqual(expect.arrayContaining(['home-care', 'services']))
    expect(hidden).not.toContain('bookings')
    expect(branchModulesLabel([])).toBe('all')
  })
  it('channels: a branch keeps one on', () => {
    expect(keepsAChannel(['nabdi', 'online'])).toBe(true)
    expect(keepsAChannel(['nabdi', 'online', 'walkin'])).toBe(false)
  })
})

describe('clinics (Q12, Q14)', () => {
  it('33 specialties, searchable in Arabic without hamza / tashkeel', () => {
    expect(SPECIALTY_COUNT).toBe(33)
    expect(specialtyOf('MED-ORTHO').name.ar).toBeTruthy()
    expect(searchSpecialties('اسنان').length).toBeGreaterThan(0)
  })
  it('Nabdi switch needs a specialty + a live service; doctor line', () => {
    expect(nabdiSwitch({ specialtyCode: null, liveServices: 3 }).reason).toBe('notOnNabdi')
    expect(nabdiSwitch({ specialtyCode: 'MED-INT', liveServices: 0 }).reason).toBe('noLiveService')
    expect(nabdiSwitch({ specialtyCode: 'MED-INT', liveServices: 1 }).allowed).toBe(true)
    expect(doctorLine([{ name: 'a', sex: 'm' }, { name: 'b', sex: 'f' }, { name: 'c', sex: 'm' }])).toEqual({ count: 3, first: 'a', others: 2, secondSex: 'f' })
  })
})

describe('notifications (Q40–Q42)', () => {
  const rows = seed('notifications')
  const users = seed('users')
  const branches = seed('branches')
  const mine = (u) => branches.filter((b) => u.branchIds === 'all' || u.branchIds.includes(b.id))
  it('grouped today / yesterday / earlier, newest first', () => {
    const g = groupByDay(rows, NOW)
    expect(g.map((x) => x.key)).toEqual(['today', 'yesterday', 'earlier'])
    expect(g[0].rows[0].id).toBe('NT-0001')
    expect(dayGroup('2026-12-12T21:15:00+03:00', NOW)).toBe('yesterday')
    expect(timeLine('2026-12-13T10:37:40+03:00', NOW)).toEqual({ kind: 'minutes', n: 2 })
    expect(hrefOf(rows.find((n) => n.kind === 'settlement-sent'))).toBe('/finance/settlements/2026-12-06')
  })
  it('Sarah sees all 16 (10 + 3 v1.2 vehicle rows + 3 v1.3 offer rows); the accountant no bookings / reviews; a doctor no refunds; security rows only their user', () => {
    const sarah = users.find((u) => u.id === 'u-sarah')
    expect(rows.filter(visibleTo({ role: 'admin', user: sarah, branches: mine(sarah) }))).toHaveLength(16)
    const acc = users.find((u) => u.id === 'u-abdulaziz')
    const seen = rows.filter(visibleTo({ role: 'accountant', user: acc, branches: mine(acc) })).map((n) => n.kind)
    expect(seen).toEqual(expect.arrayContaining(['settlement-sent', 'refund-request', 'news']))
    expect(seen).not.toContain('booking-request')
    expect(seen).not.toContain('sign-in-new-device')
    const turki = users.find((u) => u.id === 'u-turki')
    const t = rows.filter(visibleTo({ role: 'admin', user: turki, branches: mine(turki) })).map((n) => n.id)
    expect(t).not.toContain('NT-0001') // Aziziyah request
    expect(t).toContain('NT-0009') // Hind's invite, Al Naseem
  })
  it('Home care off for the branch → its rows hide', () => {
    const sarah = users.find((u) => u.id === 'u-sarah')
    const off = branches.map((b) => (b.id === 'aziziyah' ? { ...b, modulesOff: ['home-care'] } : b))
    const v = rows.filter(visibleTo({ role: 'admin', user: sarah, branches: off })).map((n) => n.kind)
    expect(v).not.toContain('visit-late')
  })
})

describe('help', () => {
  it('search: price question → price-review first; tours by role', () => {
    const arts = seed('helpArticles')
    expect(searchArticles(arts, 'كيف أغيّر سعر خدمة')[0]?.id).toBe('price-review')
    expect(searchArticles(arts, 'zzzz')).toEqual([])
    expect(toursFor('admin').map((t) => t.key)).toEqual(['firstDay', 'acceptBooking', 'treatmentPlan', 'dispatch'].filter((k) => toursFor('admin').some((t) => t.key === k)))
    expect(toursFor('field').map((t) => t.key)).toEqual(['firstDay'])
  })
})
