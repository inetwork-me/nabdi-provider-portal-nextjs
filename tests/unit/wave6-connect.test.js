// Wave 6 connect: deep-link focus params (Q38), the Services clinic filter param (Q11) and the bank-change note (Q29).
import { describe, it, expect } from 'vitest'
import { focusTarget, FOCUS_RING } from '@/lib/focus-param'
import { catalogQuery, parseCatalogParams } from '@/components/portal/services/params'
import { payoutNote } from '@/lib/domain/settings'
import { hrefOf } from '@/lib/domain/notifications'

describe('focusTarget (Q38)', () => {
  it('returns the id only when it names an item on the page', () => {
    expect(focusTarget('NB-B-4821', ['NB-B-4820', 'NB-B-4821'])).toBe('NB-B-4821')
    expect(focusTarget('NB-B-9999', ['NB-B-4821'])).toBeNull()
    expect(focusTarget(null, ['NB-B-4821'])).toBeNull()
    expect(focusTarget('', [''])).toBeNull()
    expect(focusTarget('x'.repeat(61), ['x'.repeat(61)])).toBeNull()
  })
  it('the highlight is the DS ring token', () => {
    expect(FOCUS_RING).toContain('ring-ring')
  })
  it('notification targets carry the focus params the modules read', () => {
    expect(hrefOf({ kind: 'booking-request', ref: 'NB-B-4821' })).toBe('/bookings?request=NB-B-4821')
    expect(hrefOf({ kind: 'review-new', ref: 'RV-1047' })).toBe('/reviews?tab=awaiting&review=RV-1047')
    expect(hrefOf({ kind: 'refund-request', ref: 'RQ-0001' })).toBe('/finance/payments?request=RQ-0001')
    expect(hrefOf({ kind: 'schedule-conflict', ref: 'u-khalid', data: { week: '2026-12-13' } })).toBe('/schedule/staff?week=2026-12-13')
  })
})

describe('Services ?clinic= (Q11)', () => {
  it('parses a safe clinic id and keeps it in the query', () => {
    expect(parseCatalogParams({ clinic: 'cl-az-int' }).clinic).toBe('cl-az-int')
    expect(parseCatalogParams({ clinic: '../x' }).clinic).toBe('')
    expect(parseCatalogParams({}).clinic).toBe('')
    expect(catalogQuery({ q: '', category: 'all', visit: 'all', clinic: 'cl-az-int', page: 1 })).toBe('clinic=cl-az-int')
    expect(catalogQuery({ q: '', category: 'all', visit: 'all', clinic: '', page: 2 })).toBe('page=2')
  })
})

describe('payoutNote (Q29)', () => {
  const old = { last4: '4417' }
  it('pending change → pending note with the new last 4', () => {
    expect(payoutNote({ bank: old, bankChange: { status: 'pending', last4: '9012', dueAt: '2026-12-14T10:40:00+03:00' } }, '2026-12-13')).toEqual({
      kind: 'pending', last4: '9012', dueAt: '2026-12-14T10:40:00+03:00',
    })
  })
  it('verified, starting next week → this week still pays to the old account', () => {
    const org = { bank: { last4: '9012', fromWeek: '2026-12-20' }, bankPrevious: old, bankChange: { status: 'verified' } }
    expect(payoutNote(org, '2026-12-13')).toEqual({ kind: 'starts', last4: '9012', previousLast4: '4417', fromWeek: '2026-12-20', fromPayday: '2026-12-27' })
    expect(payoutNote(org, '2026-12-20')).toBeNull()
  })
  it('no change, or a rejected one → null', () => {
    expect(payoutNote({ bank: old, bankChange: null }, '2026-12-13')).toBeNull()
    expect(payoutNote({ bank: old, bankChange: { status: 'rejected' } }, '2026-12-13')).toBeNull()
    expect(payoutNote(null, '2026-12-13')).toBeNull()
  })
})
