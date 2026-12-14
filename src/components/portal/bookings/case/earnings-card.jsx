'use client'

// «وش بيوصلك» / What you'll earn (Case 37:18044 side column; WAVE2_MAP §2.7, §5.3). Card p-6: Title, rows label
// (Body sm muted) ↔ amount (Label, LTR): plan total · Nabdi commission (10%) · gateway fee (2.5%); rule; net in
// primary (H4). Note Caption muted. Figures from planTotals (online: 2,590.00 → 2,266.25). Empty plan: all 0.00, no
// minus. Paid in cash (not drawn, map §5.3): fee 0.00 and the commission row reads «على فاتورتك الشهرية» (earn 2,331.00).
import { useLocale, useTranslations } from 'next-intl'
import { formatMoney } from '@/lib/money'
import { Card } from '@/components/ui/card'

export function EarningsCard({ totals, cash = false }) {
  const t = useTranslations('bookings.case.earn')
  const locale = useLocale()
  const neg = (v) => (v > 0 ? formatMoney(-v, locale) : formatMoney(0, locale))
  const rows = [
    { key: 'total', label: t('total'), value: formatMoney(totals.gross, locale) },
    {
      key: 'commission',
      label: t('commission'),
      value: neg(totals.commission),
      sub: cash && totals.billedMonthly ? t('monthly') : null,
    },
    { key: 'fee', label: t('fee'), value: neg(totals.paymentFee) },
  ]
  return (
    <Card className="h-full gap-4" data-slot="earnings-card">
      <h2 className="type-title text-foreground">{t('title')}</h2>
      <dl className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.key} className="flex items-baseline justify-between gap-4" data-row={r.key}>
            <dt className="type-body-sm text-muted-foreground">{r.label}</dt>
            <dd className="flex flex-col items-end gap-0.5">
              <bdi className="type-label font-semibold tabular-nums text-foreground">{r.value}</bdi>
              {r.sub && <span className="type-caption text-muted-foreground">{r.sub}</span>}
            </dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4" data-row="net">
          <dt className="type-label text-foreground">{t('net')}</dt>
          <dd className="type-h4 tabular-nums text-primary">
            <bdi>{formatMoney(totals.earn, locale)}</bdi>
          </dd>
        </div>
      </dl>
      <p className="type-caption text-muted-foreground">{cash ? t('cashNote') : t('note')}</p>
    </Card>
  )
}
