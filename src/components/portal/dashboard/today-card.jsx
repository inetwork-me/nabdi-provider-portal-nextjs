'use client'

// «مواعيد اليوم» (Today 56:5696 / EN 61:6858; map §2.4, Q8). Head + «24 موعد» (live count, not cancelled). 6 rows =
// today's not-finished bookings by time: time (LTR) · name · «{service} · {doctor} · {channel}» · status badge with
// the Dashboard's own words (Figma: «ما حضر» destructive · «مع الطبيب» primary · «وصلت/وصل» success · «مؤكد»
// secondary). Row → /bookings/<id>. Foot (both outline, as drawn): «افتح التقويم» (calendar-1) →
// /bookings/calendar?view=day · «حضور اليوم» → /bookings/check-ins (check-in flow; else disabled with the tooltip).
// Phone 390 (89:11455 / EN 92:37010): the status badge moves under the patient text and the texts wrap.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { StatusBadge } from '@/components/portal/status-badge'
import { nameOf, sexOf } from '@/components/portal/bookings/requests/format'
import { CardFoot, CardHead, DashCard, GatedLink, useDashFormat } from './card-bits'

const TONE = {
  'no-show': 'destructive',
  'in-session': 'primary',
  waiting: 'success',
  confirmed: 'secondary',
  rescheduled: 'warning',
  'awaiting-reply': 'warning',
}

function RowBadge({ row, className }) {
  const t = useTranslations('dashboard.today.status')
  if (!TONE[row.status]) return <StatusBadge row={row} className={className} />
  return (
    <Badge variant={TONE[row.status]} data-status={row.status} className={className}>
      {t(row.status, { sex: sexOf(row.patient) })}
    </Badge>
  )
}

export function TodayCard({ today }) {
  const t = useTranslations('dashboard.today')
  const ts = useTranslations('dashboard.today.status')
  const f = useDashFormat()
  return (
    <DashCard data-slot="dashboard-today" aria-labelledby="dash-today">
      <CardHead id="dash-today" title={t('title')} end={<span className="type-label-sm text-muted-foreground">{t('count', { count: today.count })}</span>} />
      {today.rows.length ? (
        <ul className="flex flex-col">
          {today.rows.map((r) => {
            const name = nameOf(r.patient, f.locale)
            const status = TONE[r.status] ? ts(r.status, { sex: sexOf(r.patient) }) : ''
            return (
              <li key={r.id}>
                <Separator />
                <Link
                  href={`/bookings/${r.id}`}
                  aria-label={t('rowLabel', { time: f.time(r.startsAt), name, status })}
                  className="flex min-h-11 items-center gap-4 rounded-md py-3 outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="w-20 shrink-0 whitespace-nowrap type-label-sm tabular-nums text-foreground">
                    <bdi>{f.time(r.startsAt)}</bdi>
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-label-sm text-foreground sm:truncate">{name}</span>
                    <span className="type-caption text-muted-foreground sm:truncate">
                      {t('row', { service: f.pick(r.service), doctor: f.pick(r.doctor?.name), channel: t(`channels.${r.channel}`) })}
                    </span>
                    <RowBadge row={r} className="mt-1 self-start sm:hidden" />
                  </span>
                  <RowBadge row={r} className="max-sm:hidden" />
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty icon="calendar-1" title={t('empty')} className="flex-1 justify-center" />
      )}
      <CardFoot>
        <GatedLink href="/bookings/calendar?view=day" icon="calendar-1">
          {t('calendar')}
        </GatedLink>
        <GatedLink href="/bookings/check-ins" flow="check-in" need="any">
          {t('checkIns')}
        </GatedLink>
      </CardFoot>
    </DashCard>
  )
}
