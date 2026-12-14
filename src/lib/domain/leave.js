/**
 * Leave & holidays (Wave 3, docs/WAVE3_MAP.md §5.4). Pure; labels in messages/<locale>/schedule.json
 * (`leaveStatus.*`, `leaveType.*`, `handling.*`, `holidayMode.*`). This file holds keys and Badge tones.
 */
export const LEAVE_TYPES = ['annual', 'sick', 'emergency']
export const LEAVE_STATUSES = ['pending', 'approved', 'declined']
/** What happens to affected bookings on approval (Review leave 3.2). */
export const LEAVE_HANDLINGS = ['move', 'patient-picks', 'cancel-refund']
export const HOLIDAY_MODES = ['closed', 'short']

/** The status a leave row shows: approved leaves that ended before today read «انتهت» (derived, never stored). */
export const leaveDisplayStatus = (leave, today) => (leave.status === 'approved' && (leave.to ?? leave.from) < today ? 'ended' : leave.status)

/** Badge props per displayed leave status: pending warning · approved success · declined destructive · ended secondary. */
export const LEAVE_STATUS_BADGE = {
  pending: { variant: 'warning', tone: 'soft' },
  approved: { variant: 'success', tone: 'soft' },
  declined: { variant: 'destructive', tone: 'soft' },
  ended: { variant: 'secondary', tone: 'soft' },
}
/** Leave type badge (Leave table «النوع»): Secondary Soft for every type. */
export const LEAVE_TYPE_BADGE = { variant: 'secondary', tone: 'soft' }
/** Holiday card badge: closed destructive · closed + ER open destructive · short hours warning. */
export const holidayBadgeKey = (h) => (h.mode === 'short' ? 'short' : h.erOpen ? 'closedEr' : 'closed')
export const HOLIDAY_BADGE = {
  closed: { variant: 'destructive', tone: 'soft' },
  closedEr: { variant: 'destructive', tone: 'soft' },
  short: { variant: 'warning', tone: 'soft' },
}
/** Staff grid chip kinds (StaffWeekGrid / ShiftChip): morning · evening · leave · conflict · off · closed. */
export const CELL_KINDS = ['morning', 'evening', 'leave', 'conflict', 'off', 'closed']
/** Number of days a leave covers (inclusive). */
export const leaveDays = (leave) => Math.round((Date.parse(`${leave.to ?? leave.from}T12:00:00Z`) - Date.parse(`${leave.from}T12:00:00Z`)) / 86400000) + 1
