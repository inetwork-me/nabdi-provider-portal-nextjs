// 2026-12-28 404 fix: a record outside the working branch opens its branch (or «ما عندك صلاحية») instead of
// «ما لقينا هالصفحة»; the branch switcher on a record page opens the record's list.
import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/server/bookings', () => ({
  scopeIds: (s) => (s.allBranches ? s.branches.map((b) => b.id) : [s.branch?.id].filter(Boolean)),
}))
vi.mock('@/lib/server/store', () => ({
  readCollection: async (name) =>
    ({
      bookings: [{ id: 'NB-1', branchId: 'aziziyah' }, { id: 'NB-2', branchId: 'sharaie' }],
      services: [{ id: 'svc-1', branchIds: ['naseem'] }, { id: 'svc-old', branchId: 'naseem', deletedAt: '2026-01-01' }],
      vehicles: [{ code: 'HC-01', branchId: 'naseem' }],
      users: [{ id: 'u-all', branchIds: 'all' }, { id: 'u-n', branchIds: ['naseem'] }],
    })[name] ?? [],
}))

const { hiddenRecord, hiddenState, branchesOf } = await import('@/lib/server/record-scope')
const { listPathOf } = await import('@/components/portal/pages/routes')

const AZ = { id: 'aziziyah', name: { ar: 'فرع العزيزية', en: 'Al Aziziyah branch' } }
const NS = { id: 'naseem', name: { ar: 'فرع النسيم', en: 'Al Naseem branch' } }
const session = (branch, more = {}) => ({ branches: [AZ, NS], branch, allBranches: false, ...more })

describe('record outside the working branch', () => {
  it('reads a row’s branches', () => {
    expect(branchesOf({ branchId: 'a' })).toEqual(['a'])
    expect(branchesOf({ branchIds: ['a', 'b'], branchId: 'a' })).toEqual(['a', 'b'])
    expect(branchesOf({ branchIds: 'all' })).toBe('all')
  })
  it('another of the user’s branches → switch there (with its name)', () => {
    expect(hiddenState(session(NS), ['aziziyah'])).toEqual({ switchTo: 'aziziyah', branchName: AZ.name })
  })
  it('in scope but hidden (role), all-branch rows, or a branch the user lacks → no access', () => {
    expect(hiddenState(session(AZ), ['aziziyah']).switchTo).toBeNull()
    expect(hiddenState(session(AZ), 'all').switchTo).toBeNull()
    expect(hiddenState(session(AZ), ['sharaie']).switchTo).toBeNull()
    expect(hiddenState(session(AZ, { allBranches: true }), ['naseem']).switchTo).toBeNull()
  })
  it('unknown and deleted ids stay a real 404', async () => {
    const s = session(AZ)
    expect(await hiddenRecord(s, 'booking', 'NB-404')).toBeNull()
    expect(await hiddenRecord(s, 'service', 'svc-old')).toBeNull()
    expect(await hiddenRecord(s, 'service', 'svc-1')).toMatchObject({ switchTo: 'naseem' })
    expect(await hiddenRecord(s, 'vehicle', 'HC-01')).toMatchObject({ switchTo: 'naseem' })
    expect(await hiddenRecord(s, 'booking', 'NB-2')).toMatchObject({ switchTo: null })
    expect(await hiddenRecord(s, 'staff', 'u-n')).toMatchObject({ switchTo: 'naseem' })
    expect(await hiddenRecord(s, 'staff', 'u-all')).toMatchObject({ switchTo: null })
  })
})

describe('branch switch on a record page opens its list', () => {
  it.each([
    ['/bookings/NB-B-4575', '/bookings'],
    ['/bookings/cases/NB-C-2207', '/bookings/cases'],
    ['/bookings/cases/NB-C-2207/pay', '/bookings/cases'],
    ['/finance/invoices/INV-1', '/finance/invoices'],
    ['/home-care/vehicles/HC-01', '/home-care/vehicles'],
    ['/home-care/visits/NB-HV-1', '/home-care/visits'],
    ['/home-care/plans/CP-1', '/home-care/plans'],
    ['/schedule/staff/u-mona', '/schedule/staff'],
    ['/services/svc-1', '/services'],
  ])('%s → %s', (from, to) => expect(listPathOf(from)).toBe(to))
  it('list and other pages stay put', () => {
    for (const p of ['/', '/bookings', '/bookings/list', '/services/log', '/settings/branches']) expect(listPathOf(p)).toBeNull()
  })
})
