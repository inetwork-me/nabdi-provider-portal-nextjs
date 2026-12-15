'use client'

// «الحجوزات آخر 7 أيام» (Chart 56:5612 / EN 61:6734; map §2.3, D2). One chart per card: the portal ChannelBarChart
// (chart-1 Nabdi / chart-2 Online / chart-3 Walk-in; oldest → today in DOM order, so Arabic reads it right → left).
// Total «229 حجز», legend shares computed from the 7 days, day names (AR long «الإثنين», EN short "Mon"), today «اليوم»
// in primary, closed day «مقفل». Note «الجمعة مقفل في فرع العزيزية. اليوم لين الحين 24 حجز.» (closed weekday + branch
// from working days; without one branch in scope only the «today so far» half). Foot «تقرير القنوات» → /finance/statements
// only with the `reports` right (Q7).
import { useTranslations } from 'next-intl'
import { weekdayName } from '@/lib/dates'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ChannelBarChart } from '@/components/portal/channel-bar-chart'
import { useDashFormat } from './card-bits'

export function ChartCard({ chart, reports }) {
  const t = useTranslations('dashboard.chart')
  const f = useDashFormat()
  const data = chart.days.map((d) => ({
    key: d.date,
    label: d.today ? t('today') : weekdayName(d.date, f.locale, f.locale === 'ar' ? 'long' : 'short'),
    today: d.today,
    closed: d.closed,
    nabdi: d.nabdi,
    online: d.online,
    walkin: d.walkin,
  }))
  const cn = chart.closedNote
  const closedDay = cn && chart.days.find((d) => d.closed)
  const note = closedDay
    ? t('note', { weekday: weekdayName(closedDay.date, f.locale, 'long'), branch: f.pick(cn.branch), count: chart.todayCount })
    : t('noteToday', { count: chart.todayCount })
  return (
    <ChannelBarChart
      title={t('title')}
      total={t('total', { count: chart.total })}
      data={data}
      shares={chart.shares ?? { nabdi: 0, online: 0, walkin: 0 }}
      note={note}
      footer={
        reports ? (
          <Button variant="outline" size="sm" asChild>
            <Link href="/finance/statements">
              <Icon name="document-text" size={16} />
              {t('report')}
            </Link>
          </Button>
        ) : null
      }
    />
  )
}
