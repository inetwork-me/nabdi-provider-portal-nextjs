'use client'

// New requests tab body (17:5975 / EN 33:11390; WAVE2_MAP §2.1, §5.1, §7.1): SLA Alert, 4 StatCards, request cards
// (2 per row from lg, 1 below; least time left first). Accept → toast success, card gone, sidebar badge −1 (refresh).
// Decline → dialog. Countdowns tick from the server's demo now (useDemoNow); a request whose window runs out on screen
// stays as an expired card (replies disabled) so the tab keeps agreeing with the sidebar badge and the KPIs, which
// count from the server; the server expires it lazily on the next read (review nit 5). 0 requests → the drawn Empty state (KPIs + alert hidden).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useDemoNow } from '@/hooks/use-demo-now'
import { useBookingAction } from '@/hooks/use-booking-action'
import { useFocusParam } from '@/hooks/use-focus-param'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { StatCard } from '@/components/nabdi/stat-card'
import { ModuleEmpty } from '@/components/portal/pages/states'
import { RequestCard } from './request-card'
import { DeclineDialog } from './decline-dialog'
import { useBookingFormat } from './format'

export function RequestsView({ requests, stats, serverNow }) {
  const t = useTranslations('bookings')
  const tt = useTranslations('bookings.toasts.bookings')
  const f = useBookingFormat()
  const now = useDemoNow(serverNow)
  const { run } = useBookingAction()
  const [pendingId, setPendingId] = React.useState(null)
  const [gone, setGone] = React.useState(() => new Set())
  const [declining, setDeclining] = React.useState(null)

  const secondsLeft = (r) => Math.max(0, Math.ceil((Date.parse(r.deadline) - now.getTime()) / 1000))
  const visible = requests.filter((r) => !gone.has(r.id))
  const live = visible.filter((r) => secondsLeft(r) > 0)
  const hide = (id) => setGone((s) => new Set(s).add(id))
  // ?request=NB-B-… (notification «رد على الطلب», Q38): scroll to that card and ring it.
  const focusId = useFocusParam('request', visible.map((r) => r.id))

  const accept = async (r) => {
    setPendingId(r.id)
    const res = await run('accept', { id: r.id }, { success: [tt('accepted'), tt('acceptedBody')] })
    setPendingId(null)
    if (res) hide(r.id)
  }

  // Empty state: the body reads on one line, as drawn.
  if (!visible.length) return <ModuleEmpty moduleKey="bookings" className="max-w-[560px]" />

  const next = live.length ? live.reduce((m, r) => Math.min(m, secondsLeft(r)), Infinity) : 0
  const lessBy = stats.declinedFewerThanLastWeek
  return (
    <>
      <Alert variant="info" icon="info-circle">
        <AlertTitle>{t('requests.sla.title')}</AlertTitle>
        <AlertDescription>{t('requests.sla.body')}</AlertDescription>
      </Alert>

      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
        <StatCard
          label={t('requests.kpi.awaiting')}
          icon="timer-1"
          value={String(visible.length)}
          caption={t('requests.kpi.awaitingSub', { time: f.minutes(Math.ceil(next / 60)) })}
        />
        <StatCard
          label={t('requests.kpi.acceptance')}
          icon="tick-circle"
          value={stats.acceptancePct == null ? '—' : `${stats.acceptancePct}%`}
          delta={stats.acceptanceDeltaPct ? `${stats.acceptanceDeltaPct > 0 ? '+' : ''}${stats.acceptanceDeltaPct}%` : undefined}
          trend={stats.acceptanceDeltaPct > 0 ? 'up' : stats.acceptanceDeltaPct < 0 ? 'down' : 'neutral'}
          caption={stats.avgReplyMin == null ? undefined : t('requests.kpi.acceptanceSub', { time: f.minutes(stats.avgReplyMin) })}
        />
        <StatCard
          label={t('requests.kpi.acceptedToday')}
          icon="calendar-tick"
          value={String(stats.acceptedToday)}
          caption={stats.receivedToday == null ? undefined : t('requests.kpi.acceptedTodaySub', { n: String(stats.receivedToday) })}
        />
        <StatCard
          label={t('requests.kpi.declinedWeek')}
          icon="close-circle"
          value={String(stats.declinedWeek)}
          caption={lessBy > 0 ? t('requests.kpi.declinedWeekSub', { n: String(lessBy) }) : t('requests.kpi.declinedWeekSame')}
        />
      </div>

      <section aria-label={t('requests.listLabel')} className="grid gap-4 lg:grid-cols-2">
        {visible.map((r, i) => (
          <RequestCard
            key={r.id}
            tour={i === 0}
            request={r}
            serverNow={serverNow}
            now={now}
            pending={pendingId === r.id}
            expired={secondsLeft(r) <= 0}
            focused={focusId === r.id}
            onAccept={() => accept(r)}
            onDecline={() => setDeclining(r)}
          />
        ))}
      </section>

      <DeclineDialog request={declining} onOpenChange={(o) => !o && setDeclining(null)} onDone={hide} />
    </>
  )
}
