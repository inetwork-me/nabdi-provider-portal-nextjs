'use client'

// KPI row (Stats 56:5478 / EN 61:6726; map §2.2): DS StatCard × up to 4 — AR from the start: today's bookings,
// awaiting your reply, acceptance rate, settlement. A KPI the role can't read is absent; the rest keep their quarter
// width from the start of the row (KPIs never stretch: Q7 full width is for cards in a pair only). Coordinator (D3): the 4 home-care minis instead. 768: 2 × 2; phones (< sm): one column, so «34,685.75» fits. Live numbers (D1).
import { useTranslations } from 'next-intl'
import { StatCard } from '@/components/nabdi/stat-card'
import { useDashFormat } from './card-bits'

function KpiError({ label, icon }) {
  const t = useTranslations('dashboard.cardError')
  return <StatCard label={label} icon={icon} value="—" caption={t('title')} />
}

export function KpiRow({ kpis = {}, layout }) {
  const t = useTranslations('dashboard.kpis')
  const f = useDashFormat()
  const cards = []

  if (layout === 'home-care' && kpis.homeCare) {
    const k = kpis.homeCare
    cards.push(
      <StatCard key="v" label={t('homeCare.visitsToday.label')} icon="home-2" value={String(k.visitsToday)} caption={t('homeCare.visitsToday.caption', { done: String(k.done), left: String(Math.max(0, k.visitsToday - k.done)) })} />,
      <StatCard key="d" label={t('homeCare.done.label')} icon="tick-circle" iconTone="success" value={String(k.done)} caption={t('homeCare.done.caption', { total: String(k.visitsToday) })} />,
      <StatCard key="a" label={t('homeCare.awaiting.label')} icon="timer-1" iconTone="warning" value={String(k.awaiting)} caption={k.awaiting ? t('homeCare.awaiting.caption') : t('homeCare.awaiting.none')} />,
      <StatCard key="l" label={t('homeCare.late.label')} icon="clock" iconTone="destructive" value={String(k.late)} caption={k.late ? t('homeCare.late.caption') : t('homeCare.late.none')} />,
    )
  } else {
    const k = kpis
    if (k.today)
      cards.push(
        k.today.error ? (
          <KpiError key="t" label={t('today.label')} icon="calendar-1" />
        ) : (
          <StatCard key="t" label={t('today.label')} icon="calendar-1" value={String(k.today.count)} caption={t('today.caption', { nabdi: String(k.today.nabdi), online: String(k.today.online), walkin: String(k.today.walkin) })} />
        ),
      )
    if (k.awaiting)
      cards.push(
        k.awaiting.error ? (
          <KpiError key="a" label={t('awaiting.label')} icon="timer-1" />
        ) : (
          <StatCard
            key="a"
            label={t('awaiting.label')}
            icon="timer-1"
            value={String(k.awaiting.count)}
            caption={k.awaiting.count && k.awaiting.nearestMin != null ? t('awaiting.caption', { min: k.awaiting.nearestMin }) : t('awaiting.none')}
          />
        ),
      )
    if (k.acceptance)
      cards.push(
        k.acceptance.error ? (
          <KpiError key="r" label={t('acceptance.label')} icon="tick-circle" />
        ) : (
          <StatCard
            key="r"
            label={t('acceptance.label')}
            icon="tick-circle"
            value={Number.isFinite(k.acceptance.pct) ? `${k.acceptance.pct}%` : '—'}
            caption={!Number.isFinite(k.acceptance.pct) || !Number.isFinite(k.acceptance.avgReplyMin) ? undefined : t('acceptance.caption', { min: k.acceptance.avgReplyMin })}
          />
        ),
      )
    if (k.settlement) {
      const s = k.settlement
      const collecting = s.kind === 'collecting'
      const label = collecting ? t('settlement.collectingLabel') : t('settlement.label')
      cards.push(
        s.error ? (
          <KpiError key="s" label={t('settlement.label')} icon="wallet-money" />
        ) : (
          <StatCard
            key="s"
            label={label}
            icon="wallet-money"
            value={f.money(s.net)}
            caption={collecting ? t('settlement.collecting', { date: f.day(s.payday) }) : s.sentAt ? t('settlement.sent', { time: f.time(s.sentAt) }) : t('settlement.today')}
          />
        ),
      )
    }
  }
  if (!cards.length) return null
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6" data-tour="dashboard-kpis">{cards}</div>
}
