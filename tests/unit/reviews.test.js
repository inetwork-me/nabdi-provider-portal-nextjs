// Reviews domain (Wave 5): pure rules + the seeded reviews (data/seed).
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  awaitingReply, canReply, inTab, isOwnReview, personalDataIn, ratingAverage, replyError, replyHoursLeft, replyOverdue, replyWindowTone,
  reviewCounts, reviewerInitials, reviewerName, sortReviews, statusOf,
} from '@/lib/domain/reviews'
import { shellCounts } from '@/lib/domain/counts'

const seed = (name) => JSON.parse(readFileSync(path.join(process.cwd(), 'data', 'seed', `${name}.json`), 'utf8'))
const NOW = '2026-12-13T10:40:00+03:00'
const reviews = seed('reviews')
const practitioners = seed('practitioners')
const R = (id) => reviews.find((r) => r.id === id)

describe('rating (D11)', () => {
  it('1,284 reviews average 4.6 (computed from the distribution)', () => {
    const { avg, count, exact } = ratingAverage(seed('reviewStats').dist)
    expect([avg, count]).toEqual([4.6, 1284])
    expect(exact).toBeGreaterThan(4.55)
  })
})

describe('reply window (48 h)', () => {
  it('Salma 43 h left, Fahd 28 h; a replied review has no countdown', () => {
    expect(replyHoursLeft(R('RV-1048'), NOW)).toBe(43)
    expect(replyHoursLeft(R('RV-1047'), NOW)).toBe(28)
    expect(replyHoursLeft(R('RV-1046'), NOW)).toBeNull()
  })
  it('urgent under 6 h, overdue after 48 h (reply still allowed)', () => {
    const r = { ...R('RV-1048'), createdAt: '2026-12-11T14:00:00+03:00' }
    expect(replyWindowTone(r, NOW)).toBe('urgent')
    expect(replyOverdue({ ...r, createdAt: '2026-12-10T10:00:00+03:00' }, NOW)).toBe(true)
    expect(replyWindowTone({ ...r, createdAt: '2026-12-10T10:00:00+03:00' }, NOW)).toBe('overdue')
  })
})

describe('tabs, counts, status', () => {
  it('awaiting = no reply, not hidden, no live report → 2; under review 1; hidden never in All', () => {
    expect(reviews.filter(awaitingReply).map((r) => r.id)).toEqual(['RV-1048', 'RV-1047'])
    expect(reviewCounts(reviews)).toMatchObject({ awaiting: 2, underReview: 1, reported: 3 })
    expect(reviews.filter((r) => inTab(r, 'all')).some((r) => r.hidden)).toBe(false)
    expect(reviews.filter((r) => inTab(r, 'reported')).map((r) => r.id)).toEqual(['RV-1044', 'RV-1042', 'RV-1041'])
  })
  it('a withdrawn report counts as none; status follows reply / report', () => {
    const r = { ...R('RV-1044'), report: { ...R('RV-1044').report, status: 'withdrawn' } }
    expect(awaitingReply(r)).toBe(true)
    expect(statusOf(r)).toBe('awaiting-reply')
    expect(statusOf({ ...r, reply: { text: 'x' } })).toBe('replied')
  })
  it('sidebar badge: awaiting only, hidden excluded, doctor counts own', async () => {
    const readCollection = async (n) => (n === 'reviews' ? reviews : n === 'practitioners' ? practitioners : [])
    expect((await shellCounts({ readCollection, branchId: 'aziziyah' })).reviews).toBe(2)
    expect((await shellCounts({ readCollection, branchId: 'aziziyah', reviewsOwnUserId: 'u-nouf' })).reviews).toBe(1)
    expect((await shellCounts({ readCollection, branchId: 'aziziyah', reviewsOwnUserId: 'u-khalid' })).reviews).toBeUndefined()
  })
  it('sorts', () => {
    expect(sortReviews(reviews, 'lowest')[0].rating).toBe(1)
    expect(sortReviews(reviews, 'oldest')[0].id).toBe('RV-1041')
  })
})

describe('who may reply (D14)', () => {
  it('admin any; doctor own (doctorId or own practitioner row); never on hidden', () => {
    expect(canReply('full', { id: 'u-sarah' }, R('RV-1047'))).toBe(true)
    expect(canReply('own', { id: 'u-nouf' }, R('RV-1047'))).toBe(true)
    expect(canReply('own', { id: 'u-khalid' }, R('RV-1047'))).toBe(false)
    expect(isOwnReview(R('RV-1048'), { id: 'u-mona' }, practitioners)).toBe(true)
    expect(canReply('full', { id: 'u-sarah' }, R('RV-1042'))).toBe(false)
  })
})

describe('reviewer name (D21) and reply text', () => {
  it('first name + first letter of the family name', () => {
    expect(reviewerName('سلمى الشهري')).toBe('سلمى ش.')
    expect(reviewerName('Salma Al-Shehri')).toBe('Salma S.')
    expect(reviewerInitials('سلمى الشهري')).toBe('سش')
    expect(reviewerName(null)).toBeNull()
  })
  it('reply: required, ≤ 1000, no phone / email / national id (Arabic digits too)', () => {
    expect(replyError('  ')).toBe('textRequired')
    expect(replyError('x'.repeat(1001))).toBe('tooLong')
    expect(personalDataIn('كلمنا على 0551234567')).toBe('phone')
    expect(personalDataIn('على ٠٥٥١٢٣٤٥٦٧')).toBe('phone')
    expect(personalDataIn('mail me a@b.sa')).toBe('email')
    expect(personalDataIn('هويتك 1012345678')).toBe('nationalId')
    expect(replyError('شكرًا لك، نتشرف بزيارتك مرة ثانية')).toBeNull()
  })
})
