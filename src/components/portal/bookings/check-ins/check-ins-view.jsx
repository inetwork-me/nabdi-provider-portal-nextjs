'use client'

// Today's check-ins tab body (23:8535 / EN 35:17861; WAVE2_MAP §2.4, §7.4–7.6): 4 StatCards, the action bar (hint +
// «سجّل حضور برمز المريض» primary + «افتح حالة» outline → builder C's OpenCaseDialog), then the board.
// Send in / Finish have no dialog (toast + refresh); Check in and No-show open their dialogs.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useDemoNow } from '@/hooks/use-demo-now'
import { useBookingAction } from '@/hooks/use-booking-action'
import { primaryRightmost } from '@/lib/reading-order'
import { Icon } from '@/components/icons'
import { StatCard } from '@/components/nabdi/stat-card'
import { OpenCaseDialog } from '@/components/portal/bookings/case/open-case-dialog'
import { GatedButton } from '../requests/gated-button'
import { doctorShort, nameOf, sexOf, useBookingFormat } from '../requests/format'
import { Board } from './board'
import { CheckInDialog } from './check-in-dialog'
import { NoShowDialog } from './no-show-dialog'

export function CheckInsView({ today, serverNow }) {
  const t = useTranslations('bookings.checkIns')
  const tt = useTranslations('bookings.toasts.bookings')
  const tu = useTranslations('bookings.requests')
  const locale = useLocale()
  const f = useBookingFormat()
  const now = useDemoNow(serverNow)
  const { run } = useBookingAction()
  const [pendingId, setPendingId] = React.useState(null)
  const [checkIn, setCheckIn] = React.useState(null) // { booking? } while open
  const [noShow, setNoShow] = React.useState(null) // { booking, lateMin }
  const [openCase, setOpenCase] = React.useState(false)
  const { kpis, board } = today

  const lookup = React.useCallback((id) => today.bookings.find((b) => b.id === id), [today.bookings])

  const sendIn = async (b) => {
    setPendingId(b.id)
    const sex = sexOf(b.patient)
    await run('send-in', { id: b.id }, { success: [tt('sentIn', { sex, name: nameOf(b.patient, locale) }), tt('sentInBody', { sex, doctor: doctorShort(b.doctor, locale) })] })
    setPendingId(null)
  }
  const finish = async (b) => {
    setPendingId(b.id)
    await run('finish', { id: b.id }, { success: [tt('finished'), tt('finishedBody', { name: nameOf(b.patient, locale) })] })
    setPendingId(null)
  }

  const waitDiff = kpis.avgWaitMin != null && kpis.avgWaitYesterdayMin != null ? kpis.avgWaitYesterdayMin - kpis.avgWaitMin : null
  const waitCaption =
    waitDiff == null ? undefined : waitDiff > 0 ? t('kpi.avgWaitLess', { time: f.minutes(waitDiff) }) : waitDiff < 0 ? t('kpi.avgWaitMore', { time: f.minutes(-waitDiff) }) : t('kpi.avgWaitSame')

  return (
    <>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
        <StatCard label={t('kpi.expected')} icon="calendar-1" value={String(kpis.expected)} caption={t('kpi.expectedSub', { n: String(kpis.nabdi) })} />
        <StatCard label={t('kpi.checkedIn')} icon="tick-circle" value={String(kpis.checkedIn)} caption={t('kpi.checkedInSub', { pct: `${kpis.checkedInPct}%` })} />
        <StatCard
          label={t('kpi.avgWait')}
          icon="clock"
          value={kpis.avgWaitMin == null ? '—' : tu('units.minShort', { m: String(kpis.avgWaitMin) })}
          caption={waitCaption}
        />
        <StatCard label={t('kpi.noShows')} icon="close-circle" value={String(kpis.noShows)} caption={t('kpi.noShowsSub')} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 type-caption text-muted-foreground">{t('hint')}</p>
        <div className="flex shrink-0 items-center gap-2 max-sm:min-w-0 max-sm:shrink max-sm:flex-wrap">
          {primaryRightmost(
            [
              <GatedButton key="oc" data-tour="checkins-opencase" flow="case-plan" need="any" variant="outline" onClick={() => setOpenCase(true)}>
                <Icon name="add" size={16} />
                {t('openCase')}
              </GatedButton>,
              <GatedButton key="ci" data-tour="checkins-code" flow="check-in" onClick={() => setCheckIn({})}>
                <Icon name="scan-barcode" size={16} />
                {t('checkInCode')}
              </GatedButton>,
            ],
            locale,
          )}
        </div>
      </div>

      <Board
        board={board}
        now={now}
        pendingId={pendingId}
        onCheckIn={(b) => setCheckIn({ booking: b })}
        onNoShow={(b, lateMin) => setNoShow({ booking: b, lateMin })}
        onSendIn={sendIn}
        onFinish={finish}
      />

      <CheckInDialog open={Boolean(checkIn)} onOpenChange={(o) => !o && setCheckIn(null)} booking={checkIn?.booking} lookup={lookup} />
      <NoShowDialog booking={noShow?.booking ?? null} lateMin={noShow?.lateMin} onOpenChange={(o) => !o && setNoShow(null)} />
      <OpenCaseDialog open={openCase} onOpenChange={setOpenCase} />
    </>
  )
}
