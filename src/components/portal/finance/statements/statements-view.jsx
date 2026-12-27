'use client'

// Statements & reports tab (AR 1440 2006:2331 / 768 2006:3028 · EN 2011:10788 / 2011:11616; map §2.3, §7.5, D6, D17).
//   6 document cards (3 a row ≥ 1024, 2 at 768; equal height per row, «حمّل» pinned to the bottom end): icon tile +
//   Outline format badges · title · period caption · (Nabdi invoice: Warning badge «تنخصم من تسوية 11 رجب»).
//   «حمّل»: a card with two formats opens the Statement dialog preset to its type (D17); one format downloads at once.
//   Charts row (2 equal cards, stacked below 1024): «الإيرادات حسب الخدمة» (chart-1) · «حسب قناة الحجز» (Nabdi /
//   Online / Walk-in = chart-1/2/3), horizontal bar lists (BarList, value / max), one chart per card. Period = a small
//   month Select in each chart card header (v1.1 §6a.3; both bound to the one ?month=YYYY-MM, D6: this month + the 5
//   before); numbers computed by statementsTab (revenueFor).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { hijriMonthName } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { BarList } from '@/components/portal/bar-list'
import { useStatementDialog } from '../top/statement-dialog'
import { dayMonth, hijriRange } from '../top/format'

const monthLabel = ({ y, m }, locale) => `${hijriMonthName(m, locale)} ${y}`

function DocCard({ type, label, period, badge, tour }) {
  const t = useTranslations('finance.statements')
  const stmt = useStatementDialog()
  const two = type.formats.length > 1
  const onClick = () => (two ? stmt?.open({ type: type.key }) : stmt?.download({ type: type.key }))
  return (
    <Card className="h-full gap-2.5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary" aria-hidden="true">
          <Icon name={type.icon} size={20} />
        </span>
        <span className="flex flex-wrap justify-end gap-1.5" aria-label={t('formats')}>
          {/* Figma: Excel first in reading order (EN "Excel PDF", AR «PDF Excel» read from the right). */}
          {[...type.formats].sort((a, b) => (a === 'excel' ? -1 : b === 'excel' ? 1 : 0)).map((f) => (
            <Badge key={f} variant="outline">
              {f === 'pdf' ? 'PDF' : 'Excel'}
            </Badge>
          ))}
        </span>
      </div>
      <h2 className="mt-2 type-title text-foreground">{label}</h2>
      <p className="type-body-sm text-muted-foreground">{period}</p>
      {badge && (
        <Badge variant={badge.paid ? 'secondary' : 'warning'} tone="soft" className="self-start">
          {badge.text}
        </Badge>
      )}
      <Button variant="outline" size="sm" data-tour={tour} className="mt-auto self-end" onClick={onClick} disabled={!stmt?.canDownload} aria-label={t('downloadAria', { title: label })}>
        <Icon name="document-download" size={16} />
        {t('download')}
      </Button>
    </Card>
  )
}

function useDocs(types) {
  const t = useTranslations('finance.statements')
  const tf = useTranslations('finance')
  const locale = useLocale()
  return types.map((type) => {
    const p = type.range.period ?? {}
    const doc = (k, v) => t(`docs.${type.key}.${k}`, v)
    let period
    let badge
    if (type.key === 'weekly') period = doc('period', { range: hijriRange(type.range.from, type.range.to, locale, tf) })
    else if (type.key === 'monthly') period = doc('period', { month: monthLabel(p, locale) })
    else if (type.key === 'nabdi-invoice') {
      const inv = type.nabdiInvoice
      period = inv ? doc('period', { month: monthLabel(p, locale), amount: formatMoney(inv.amountHalalas, locale, { inline: true }).replace(/ /g, '\u00a0') }) : doc('periodNone', { month: monthLabel(p, locale) })
      // status 'due' until the settlement it comes off is paid, then 'paid' (server, review S9).
      if (inv?.payday) badge = { text: doc(inv.status === 'paid' ? 'badgePaid' : 'badge', { date: dayMonth(inv.payday, locale) }), paid: inv.status === 'paid' }
    } else if (type.key === 'vat') period = doc('period', { q: p.q, year: p.year })
    else if (type.key === 'annual') period = doc('period', { year: p.year })
    else period = doc('period')
    return { type, label: tf(`statementTypes.${type.key}`), period, badge }
  })
}

/** The chart cards' month picker: ?month=YYYY-MM (router.replace, no scroll). */
function MonthSelect({ months, month, title }) {
  const t = useTranslations('finance.statements.charts')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const go = (key) => {
    const sp = new URLSearchParams(search)
    sp.set('month', key)
    router.replace(`${pathname}?${sp}`, { scroll: false })
  }
  return (
    <ResponsiveSelect
      value={month}
      onValueChange={go}
      title={t('month')}
      aria-label={t('monthAria', { chart: title })}
      options={months.map((m) => ({ value: m.key, label: monthLabel(m, locale) }))}
      className="h-8 w-40 max-lg:h-11"
    />
  )
}

function ChartCard({ title, rows, months, month, emptyText, tour }) {
  const empty = rows.every((r) => r.amount === 0)
  return (
    <Card data-tour={tour} className="h-full gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle as="h2">{title}</CardTitle>
        <MonthSelect months={months} month={month} title={title} />
      </div>
      {empty ? <p className="py-6 text-center type-body-sm text-muted-foreground">{emptyText}</p> : <BarList rows={rows} />}
    </Card>
  )
}

/** data: statementsTab() · months: [{ key 'YYYY-MM', y, m }] (Period Select) · month: the chosen key. */
export function StatementsView({ data, months, month }) {
  const t = useTranslations('finance.statements')
  const tf = useTranslations('finance')
  const docs = useDocs(data.types)
  const byService = data.revenue.byService.map((r) => ({ ...r, label: tf(`revenueGroups.${r.key}`) }))
  const byChannel = data.revenue.byChannel.map((r, i) => ({ ...r, label: t(`channels.${r.key}`), color: `chart-${i + 1}` }))
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Wave 7 tour anchor (tour 25, report-range): no period field is drawn on the page, so the statement cards (each
          with its period) carry it. */}
      <div data-tour="report-range" className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {docs.map((d) => (
          <DocCard key={d.type.key} {...d} tour={d === docs.find((x) => x.type.formats.length > 1) ? 'statement-card-dialog' : d === docs.find((x) => x.type.formats.length === 1) ? 'statement-card-direct' : undefined} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard tour="report-services" title={t('charts.byService')} rows={byService} months={months} month={month} emptyText={t('charts.empty')} />
        <ChartCard tour="report-channels" title={t('charts.byChannel')} rows={byChannel} months={months} month={month} emptyText={t('charts.empty')} />
      </div>
    </div>
  )
}
