// Booking calendar shared geometry + copy (composition C2). Grid 8 ص → 7 م, 56 px per hour (design log 2026-12-13).
export const DAY_START = 8 // 8:00
export const DAY_END = 19 // 7:00 PM (last row = 6:00 PM)
export const HOUR_PX = 56
export const HOURS = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i)
export const BODY_PX = HOURS.length * HOUR_PX // 616

/** "10:30" | minutes → minutes since midnight. */
export const toMinutes = (t) => {
  if (typeof t === 'number') return t
  const [h, m = 0] = String(t).split(':').map(Number)
  return h * 60 + m
}
/** Pixel offset from the top of the body for a time. */
export const yOf = (t) => ((toMinutes(t) - DAY_START * 60) * HOUR_PX) / 60

/** «8:00 ص» · «12:00 م» / "8:00 AM" (Latin digits). */
export function formatClock(t, locale = 'ar') {
  const mins = toMinutes(t)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  const h12 = h % 12 === 0 ? 12 : h % 12
  const pm = h >= 12
  const hm = `${h12}:${String(m).padStart(2, '0')}`
  return locale === 'ar' ? `${hm} ${pm ? 'م' : 'ص'}` : `${hm} ${pm ? 'PM' : 'AM'}`
}

/** Booking status → block tone, legend swatch and label. */
export const BOOKING_STATUS = {
  confirmed: {
    block: 'bg-primary-soft text-primary',
    swatch: 'bg-primary-soft border-primary',
    label: { ar: 'مؤكد', en: 'Confirmed' },
  },
  'checked-in': {
    block: 'bg-success-soft text-success-soft-foreground',
    swatch: 'bg-success-soft border-success',
    label: { ar: 'حضر', en: 'Checked in' },
  },
  waiting: {
    block: 'bg-info-soft text-info-soft-foreground',
    swatch: 'bg-info-soft border-info',
    label: { ar: 'بالانتظار', en: 'Waiting' },
  },
  awaiting: {
    block: 'border border-dashed border-warning bg-warning-soft text-warning-soft-foreground',
    swatch: 'bg-warning-soft border-warning border-dashed',
    label: { ar: 'بانتظار ردك', en: 'Awaiting reply' },
  },
  // v1.3 (Week 21:7769): the booking waiting for the patient = dashed Info block; each suggested time it holds =
  // a dashed Info outline «محجوز لريان» (pseudo block, not in the legend).
  'patient-reply': {
    block: 'border border-dashed border-info bg-info-soft text-info-soft-foreground',
    swatch: 'bg-info-soft border-info border-dashed',
    label: { ar: 'بانتظار رد المريض', en: 'Patient to reply' },
  },
  held: {
    block: 'border border-dashed border-info bg-card text-info',
    swatch: 'bg-card border-info border-dashed',
    label: { ar: 'محجوز', en: 'Held' },
  },
  'no-show': {
    block: 'bg-destructive-soft text-destructive-soft-foreground',
    swatch: 'bg-destructive-soft border-destructive',
    label: { ar: 'لم يحضر', en: 'No-show' },
  },
  break: {
    block: 'bg-muted text-muted-foreground',
    swatch: 'bg-muted border-border',
    label: { ar: 'استراحة', en: 'Break' },
  },
}

const AR_PLURAL = new Intl.PluralRules('ar')
/** «0 حجز» · «حجز واحد» · «حجزين» · «3 حجوزات» … «10 حجوزات» · «11 حجز» (Arabic plural categories). */
export function arBookings(n) {
  switch (AR_PLURAL.select(n)) {
    case 'one':
      return 'حجز واحد'
    case 'two':
      return 'حجزين'
    case 'few':
      return `${n} حجوزات`
    default:
      return `${n} حجز`
  }
}

/** Arabic short weekday as drawn in the 768 Week heads: «أحد», «اثنين», … (the long name without «ال»). */
export const AR_WEEKDAY_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']

export const CAL_T = {
  // Day / week heads «5 حجوزات» — Arabic plural rules, Latin digits (1 «حجز واحد», 2 «حجزين»).
  // Month cells keep the drawn counter form «18 حجز», «2 حجز» (22:7990, every cell).
  bookingsHead: { ar: (n) => arBookings(n), en: (n) => `${n} booking${n === 1 ? '' : 's'}` },
  bookingsCell: { ar: (n) => `${n} حجز`, en: (n) => `${n} booking${n === 1 ? '' : 's'}` },
  awaiting: { ar: (n) => `${n} بانتظار ردك`, en: (n) => `${n} awaiting` },
  closed: { ar: 'مغلق', en: 'Closed' },
  today: { ar: 'اليوم', en: 'Today' },
  prev: { ar: 'اللي قبل', en: 'Previous' },
  next: { ar: 'اللي بعد', en: 'Next' },
  now: { ar: 'الحين', en: 'Now' },
  views: { day: { ar: 'يوم', en: 'Day' }, week: { ar: 'أسبوع', en: 'Week' }, month: { ar: 'شهر', en: 'Month' } },
  groupBy: { ar: 'اعرض حسب', en: 'Group by' },
}

/**
 * Side-by-side lanes for blocks that overlap in one column (Wave 2: two doctors of one clinic in the Week view, or a
 * walk-in squeezed between two slots). Returns a new array with `lane` (0-based) and `lanes` (lanes in its cluster) on
 * every block; blocks that overlap nothing get lanes 1 (full width, as drawn).
 */
export function layoutLanes(blocks = []) {
  const end = (b) => toMinutes(b.start) + (b.minutes ?? toMinutes(b.end) - toMinutes(b.start))
  const sorted = [...blocks].sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || end(b) - end(a))
  const out = []
  let cluster = []
  let clusterEnd = -1
  const flush = () => {
    const laneEnds = []
    const placed = cluster.map((b) => {
      let lane = laneEnds.findIndex((e) => e <= toMinutes(b.start))
      if (lane < 0) lane = laneEnds.length
      laneEnds[lane] = end(b)
      return { ...b, lane }
    })
    for (const b of placed) out.push({ ...b, lanes: laneEnds.length })
    cluster = []
    clusterEnd = -1
  }
  for (const b of sorted) {
    if (cluster.length && toMinutes(b.start) >= clusterEnd) flush()
    cluster.push(b)
    clusterEnd = Math.max(clusterEnd, end(b))
  }
  if (cluster.length) flush()
  return out
}
