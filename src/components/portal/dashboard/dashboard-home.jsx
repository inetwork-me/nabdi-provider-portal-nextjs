'use client'

// Dashboard Home (A 56:5028 / EN 61:6721, 768 56:5989 / 61:7995; Wave 7 map §1.2–§2.5, WAVE7_PLUMBING D1–D4).
// Built from `data` = dashboardFor(s). A section missing from `data` is hidden for the role; `{ error: true }` = that
// card's inline error (the rest of the page stays).
// 1440: KPI row (4) · Row 1 Awaiting + Chart · Row 2 Today + Home care · Row 3 Alerts + Reviews + Money (equal
// widths). A card the role can't see drops and its partner takes the full width (Q7); cards in a row are equal height
// (h-full, foot pinned). 768: KPIs 2 × 2, every card stacked, Reviews + Money side by side (an odd Alerts spans the row).
// Coordinator (layout 'home-care', D3): the 4 home-care KPIs, Home care full width, Alerts under it.
import { cn } from '@/lib/utils'
import { KpiRow } from './kpi-row'
import { AwaitingCard } from './awaiting-card'
import { ChartCard } from './chart-card'
import { TodayCard } from './today-card'
import { HomeCareCard } from './home-care-card'
import { AlertsCard } from './alerts-card'
import { ReviewsCard } from './reviews-card'
import { MoneyCard } from './money-card'
import { CardError } from './card-bits'
import { useTranslations } from 'next-intl'

const LG = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3' }

function Row({ cards, className }) {
  const list = cards.filter(Boolean)
  if (!list.length) return null
  return <div className={cn('grid grid-cols-1 gap-4 lg:gap-6', LG[list.length], className)}>{list}</div>
}

/** section → card, or its inline error, or nothing when absent. */
const card = (section, title, render) => (section ? (section.error ? <CardError key={title} title={title} /> : render()) : null)

export function DashboardHome({ data }) {
  const t = useTranslations('dashboard')
  const { layout, rights } = data

  const awaiting = card(data.awaiting, t('awaiting.title'), () => <AwaitingCard key="awaiting" data={data.awaiting} now={data.now} />)
  const chart = card(data.chart, t('chart.title'), () => <ChartCard key="chart" chart={data.chart} reports={rights.reports} />)
  const today = card(data.today, t('today.title'), () => <TodayCard key="today" today={data.today} />)
  const homeCare = card(data.homeCare, t('homeCare.title'), () => <HomeCareCard key="hc" homeCare={data.homeCare} dispatch={rights.dispatch} />)
  const alerts = data.sees ? <AlertsCard key="alerts" alerts={data.alerts} alertsError={data.alertsError} now={data.now} /> : null
  const reviews = card(data.reviews, t('reviews.title'), () => <ReviewsCard key="reviews" reviews={data.reviews} />)
  const money = card(data.money, t('money.title'), () => <MoneyCard key="money" money={data.money} />)

  // Row 3 at 768: two columns; Alerts spans both when the row count is odd (drawn: Alerts, then Reviews + Money).
  const row3 = [alerts, reviews, money].filter(Boolean)
  const row3Md = row3.length > 1 ? 'md:grid-cols-2' : ''
  const row3Cards = row3.map((c, i) => (row3.length % 2 === 1 && i === 0 ? <div key={c.key} className="min-w-0 md:col-span-2 lg:col-span-1">{c}</div> : c))

  return (
    <div data-slot="dashboard-home" data-layout={layout} className="flex flex-col gap-4 lg:gap-6">
      <KpiRow kpis={data.kpis} layout={layout} />
      {layout === 'home-care' ? (
        <>
          <Row cards={[homeCare]} />
          <Row cards={[alerts]} />
        </>
      ) : (
        <>
          <Row cards={[awaiting, chart]} />
          <Row cards={[today, homeCare]} />
          <Row cards={row3Cards} className={row3Md} />
        </>
      )}
    </div>
  )
}
