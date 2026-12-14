'use client'

// Week staff-schedule grid (composition C3a; Schedule › Staff schedules AR 2007:1075 · AR 768 2007:1868 · EN 2016:8579).
// Card rounded-xl border bg-card. Head row bg-muted/50: «الطاقم» column (~210, ~130 at 768) then 7 equal day columns:
// weekday Caption muted, Hijri «4 رجب» Label, Gregorian «13 Dec» Caption muted (Latin, hidden at 768).
// Today column head tinted bg-primary-soft (cells stay white, as drawn); Friday (closedWeekdays) cells bg-muted «مغلق».
// Staff cell: Avatar 40 (hidden at 768) + name Label + role Caption muted. Cell padding 6, chip fills the cell.
// Footer Caption muted. 768 = container query (@container/staff, below 48rem): no avatar, no Gregorian, chips line 1.
// Click a chip → onShiftClick(staff, iso, shift); empty cell → onEmptyClick(staff, iso) (Add shift prefilled).
// Wave 3 (optional props): `days` [{ date, open }] closes cells from the branch schedule (holidays included) instead of
// closedWeekdays; `staffHref(staff)` links the staff cell (→ /schedule/staff/[id]); a shift with `clickable: false`
// renders as a plain chip; `label` = the table's aria-label.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { addDays, formatGregorian, hijriMonthName, parseISO, toHijri, weekdayName } from '@/lib/dates'
import { ShiftChip } from './shift-chip'

const T = {
  staff: { ar: 'الطاقم', en: 'Staff' },
  addShift: { ar: (n, d) => `أضف دوام لـ ${n} يوم ${d}`, en: (n, d) => `Add shift for ${n} on ${d}` },
}

/**
 * weekStart (ISO Sunday), today (ISO), closedWeekdays ([5] = Friday), staff: [{ id, name, role, initials,
 * shifts: { [iso]: { kind, label?, detail? } } }], footer (node), onShiftClick, onEmptyClick.
 */
export function StaffWeekGrid({ weekStart, today, closedWeekdays = [5], days: dayInfo, staff = [], footer, onShiftClick, onEmptyClick, staffHref, label, className }) {
  const locale = useLocale()
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const isClosed = (iso) => {
    const info = dayInfo?.find((d) => d.date === iso)
    return info ? !info.open : closedWeekdays.includes(parseISO(iso).getUTCDay())
  }

  return (
    <div data-slot="staff-week-grid" className={cn('@container/staff overflow-hidden rounded-xl border border-border bg-card', className)}>
      <table className="w-full table-fixed border-collapse" aria-label={label}>
        <colgroup>
          <col className="w-[210px] @max-3xl/staff:w-[130px]" />
          {days.map((d) => (
            <col key={d} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th scope="col" className="px-4 text-start align-middle type-label-xs text-muted-foreground">
              {T.staff[locale]}
            </th>
            {days.map((iso) => {
              const h = toHijri(iso)
              return (
                <th
                  key={iso}
                  scope="col"
                  aria-current={iso === today ? 'date' : undefined}
                  className={cn('h-[72px] px-1 py-2 text-center align-middle font-normal', iso === today && 'bg-primary-soft')}
                >
                  <div className="flex flex-col items-center">
                    <span className="type-caption text-muted-foreground">{weekdayName(iso, locale, 'long')}</span>
                    <span className={cn('type-label', iso === today ? 'text-primary' : 'text-foreground')}>
                      {h.day} {hijriMonthName(h.month, locale)}
                    </span>
                    <span className="type-caption text-muted-foreground @max-3xl/staff:hidden" dir="ltr">
                      {formatGregorian(iso, 'en', { year: false, month: 'short' })}
                    </span>
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {staff.map((s) => (
            <tr key={s.id} className="border-b border-border last:border-0">
              <th scope="row" className="px-4 py-3 text-start align-middle font-normal @max-3xl/staff:px-3">
                <div className="flex items-center gap-3">
                  <Avatar initials={s.initials} className="@max-3xl/staff:hidden" />
                  <div className="flex min-w-0 flex-col">
                    {staffHref ? (
                      <Link
                        href={staffHref(s)}
                        className="rounded-sm type-label text-foreground underline-offset-4 outline-none hover:underline max-lg:inline-flex max-lg:min-h-11 max-lg:items-center focus-visible:ring-[3px] focus-visible:ring-ring/50 @max-3xl/staff:type-label-sm"
                      >
                        {s.name}
                      </Link>
                    ) : (
                      <span className="type-label text-foreground @max-3xl/staff:type-label-sm">{s.name}</span>
                    )}
                    <span className="type-caption text-muted-foreground">{s.role}</span>
                  </div>
                </div>
              </th>
              {days.map((iso) => {
                const closed = isClosed(iso)
                const shift = s.shifts?.[iso]
                if (closed)
                  return (
                    <td key={iso} className="bg-muted p-1.5 text-center align-middle type-caption text-muted-foreground">
                      {s.closedLabel ?? { ar: 'مغلق', en: 'Closed' }[locale]}
                    </td>
                  )
                return (
                  <td key={iso} className="h-[69px] p-1.5 align-middle">
                    {shift ? (
                      <ShiftChip
                        kind={shift.kind}
                        label={shift.label}
                        detail={shift.detail}
                        onClick={onShiftClick && shift.clickable !== false ? () => onShiftClick(s, iso, shift) : undefined}
                      />
                    ) : onEmptyClick ? (
                      <button
                        type="button"
                        onClick={() => onEmptyClick(s, iso)}
                        aria-label={T.addShift[locale](s.name, weekdayName(iso, locale, 'long'))}
                        className="size-full min-h-12 rounded-md outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      />
                    ) : null}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {footer && <div className="border-t border-border px-4 py-3 type-caption text-muted-foreground">{footer}</div>}
    </div>
  )
}
