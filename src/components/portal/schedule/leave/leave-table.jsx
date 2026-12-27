'use client'

// Leave requests card (2011:2549 · 768 2011:3149; WAVE3_MAP §2.4). Head: «طلبات الإجازة» (Title 18) + status Select
// (170, filters on the client). ≥1024: DS Table (muted head row; staff 250 · type 130 · period 190 · bookings 170 ·
// status 150 · actions flex at the end). Below 1024: stacked rows (person · type / Hijri / Gregorian / bookings ·
// status above the actions), as drawn at 768. §6d 390 (below 640): one column — person, then type / period / bookings
// under it, then status + actions in a wrapping foot row.
// Pending rows: «وافق» (Default sm) + «ارفض» (Outline sm), primary rightmost in AR, gated (leave-holidays full):
// request-only roles see them disabled with «ما عندك صلاحية لهالإجراء.». Other rows: «التفاصيل» → /schedule/staff/<id>.
// Bookings line: pending «6 مواعيد تتأثر» (warning text), approved «9 مواعيد انتقلت» (muted, per handling).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ActionGroup } from '@/components/nabdi/page-header'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { LeaveStatusBadge, LeaveTypeBadge } from '../shared/leave-badges'
import { InCardEmpty } from '../states/schedule-states'
import { useLeaveFormat } from './leave-format'

export const STATUS_FILTERS = ['all', 'pending', 'approved', 'declined', 'ended']

function Person({ row, f }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar initials={f.initials(row.staff)} />
      <div className="flex min-w-0 flex-col">
        <span className="truncate type-label text-foreground">{f.name(row.staff)}</span>
        <span className="truncate type-caption text-muted-foreground">{f.dept(row.staff)}</span>
      </div>
    </div>
  )
}

function Period({ row, f }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="type-body-sm text-foreground">{f.period(row.from, row.to)}</span>
      <span className="type-caption text-muted-foreground">
        <bdi dir="ltr">{f.gregorian(row.from, row.to)}</bdi>
      </span>
    </div>
  )
}

/** The bookings line of a row (counts from data). */
export function bookingsLine(row, f) {
  if (row.displayStatus === 'pending') return { text: f.count('affected', row.affectedCount ?? 0), warn: (row.affectedCount ?? 0) > 0 }
  if (row.status === 'declined') return { text: '—', warn: false }
  const n = row.handledCount ?? row.movedCount ?? 0
  const key = row.handling === 'patient-picks' ? 'told' : row.handling === 'cancel-refund' ? 'cancelled' : 'moved'
  return { text: n > 0 ? f.count(key, n) : f.count('bookings', 0), warn: false }
}

function Bookings({ row, f }) {
  const b = bookingsLine(row, f)
  return <span className={cn('type-body-sm', b.warn ? 'font-medium text-warning-soft-foreground' : 'text-muted-foreground')}>{b.text}</span>
}

function RowActions({ row, f, tour = false, onApprove, onDecline }) {
  const t = useTranslations('schedule.leave.table')
  const name = f.name(row.staff)
  if (row.status === 'pending')
    return (
      <ActionGroup className="flex-nowrap">
        <GatedButton data-tour={tour ? 'leave-decline' : undefined} flow="leave-holidays" variant="outline" size="sm" aria-label={t('declineAria', { name })} onClick={() => onDecline(row)}>
          {t('decline')}
        </GatedButton>
        <GatedButton data-tour={tour ? 'leave-approve' : undefined} flow="leave-holidays" size="sm" aria-label={t('approveAria', { name })} onClick={() => onApprove(row)}>
          {t('approve')}
        </GatedButton>
      </ActionGroup>
    )
  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={`/schedule/staff/${row.staffId}`} aria-label={t('detailsAria', { name })}>
        {t('details')}
      </Link>
    </Button>
  )
}

export function LeaveTable({ rows, status, onStatus, onApprove, onDecline, filteredEmpty }) {
  const t = useTranslations('schedule.leave')
  const ts = useTranslations('schedule.leaveStatus')
  const f = useLeaveFormat()
  const options = STATUS_FILTERS.map((v) => ({ value: v, label: v === 'all' ? t('table.statusAll') : ts(v) }))
  // Wave 7 tour «leave-holidays»: the first pending row's approve button (both layouts; the engine takes the visible one).
  const firstPending = rows.find((r) => r.status === 'pending')?.id
  return (
    <Card data-tour="leave-table" className="gap-0 overflow-hidden p-0 md:p-0">
      <div data-tour="leave-status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
        <h2 className="type-title text-foreground">{t('table.title')}</h2>
        <ResponsiveSelect value={status} onValueChange={onStatus} options={options} title={t('table.statusLabel')} aria-label={t('table.statusLabel')} className="w-[170px]" />
      </div>
      {rows.length === 0 ? (
        <div className="border-t border-border">
          <InCardEmpty title={filteredEmpty ? t('empty.filtered') : t('empty.title')} description={filteredEmpty ? undefined : t('empty.body')} />
        </div>
      ) : (
        <>
          <div className="max-lg:hidden">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="border-t">
                  <TableHead className="w-[250px] ps-5">{t('table.staff')}</TableHead>
                  <TableHead className="w-[130px]">{t('table.type')}</TableHead>
                  <TableHead className="w-[190px]">{t('table.period')}</TableHead>
                  <TableHead className="w-[170px]">{t('table.bookings')}</TableHead>
                  <TableHead className="w-[150px]">{t('table.status')}</TableHead>
                  <TableHead className="pe-5">
                    <span className="sr-only">{t('table.actions')}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} data-leave={row.id} className="hover:bg-transparent">
                    <TableCell className="h-[77px] ps-5">
                      <Person row={row} f={f} />
                    </TableCell>
                    <TableCell>
                      <LeaveTypeBadge type={row.type} />
                    </TableCell>
                    <TableCell>
                      <Period row={row} f={f} />
                    </TableCell>
                    <TableCell>
                      <Bookings row={row} f={f} />
                    </TableCell>
                    <TableCell>
                      <LeaveStatusBadge status={row.displayStatus} />
                    </TableCell>
                    <TableCell className="pe-5">
                      <div className="flex justify-end">
                        <RowActions row={row} f={f} tour={row.id === firstPending} onApprove={onApprove} onDecline={onDecline} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ul className="lg:hidden">
            {rows.map((row) => (
              <li key={row.id} data-leave={row.id} className="flex items-center gap-4 border-t border-border px-5 py-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3">
                <div className="w-[38%] min-w-0 max-sm:w-full">
                  <Person row={row} f={f} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                  <LeaveTypeBadge type={row.type} />
                  <Period row={row} f={f} />
                  <Bookings row={row} f={f} />
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2 max-sm:flex-row max-sm:flex-wrap max-sm:items-center max-sm:justify-between">
                  <LeaveStatusBadge status={row.displayStatus} />
                  <RowActions row={row} f={f} tour={row.id === firstPending} onApprove={onApprove} onDecline={onDecline} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}
