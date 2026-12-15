'use client'

// «الفلوس» (Money 56:5958; map §2.5, Q15): this week's settlement «2,464.50 ر.س» + «تسوية هالأسبوع · تنزل الأحد 11 رجب»,
// rows held for upcoming sessions · refunds, last 30 days · open refund requests, then the monthly Nabdi invoice strip
// «فاتورة نبضي الشهرية · 1,265.00 ر.س» / «عمولة الدفع بالعيادة، تنخصم من تسوية 11 رجب». Foot outline «افتح التسويات»
// (wallet-money) → /finance. Numbers = financeSummary (same as Finance, Wave 6 D21).
// v1.1 §6a.2: «محجوز لزيارات خلصت» = done, not code-confirmed (money.held); «مدفوع مقدّم لمواعيد جاية» = paid online
// for sessions still to come (money.prepaid), its own row under it.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { CardFoot, CardHead, DashCard, useDashFormat } from './card-bits'
import { SummaryRow } from './reviews-card'

export function MoneyCard({ money }) {
  const t = useTranslations('dashboard.money')
  const f = useDashFormat()
  const amount = (h) => t('amount', { amount: f.money(h) })
  const inv = money.nabdiInvoice
  return (
    <DashCard data-slot="dashboard-money" aria-labelledby="dash-money">
      <CardHead id="dash-money" title={t('title')} />
      <div className="flex flex-col gap-1">
        <span className="type-h2 tabular-nums text-foreground">
          <bdi>{amount(money.collecting?.net ?? 0)}</bdi>
        </span>
        {money.collecting?.payday && <span className="type-caption text-muted-foreground">{t('week', { date: f.day(money.collecting.payday) })}</span>}
      </div>
      <Separator />
      <div className="flex flex-col">
        <SummaryRow label={t('held')} value={amount(money.held?.amount ?? 0)} />
        <SummaryRow label={t('prepaid')} value={amount(money.prepaid?.amount ?? 0)} />
        <SummaryRow label={t('refunds30')} value={amount(money.refunds30?.amount ?? 0)} />
        <SummaryRow label={t('openRequests')} value={money.awaitingRequests ?? 0} />
      </div>
      {inv && (
        <>
          <Separator />
          <div className="flex flex-col gap-0.5">
            <span className="type-label-sm text-foreground">{t('invoice.title', { amount: f.money(inv.amountHalalas) })}</span>
            <span className="type-caption text-muted-foreground">{t('invoice.sub', { date: f.dayShort(inv.payday) })}</span>
          </div>
        </>
      )}
      <CardFoot>
        <Button variant="outline" size="sm" asChild>
          <Link href="/finance">
            <Icon name="wallet-money" size={16} />
            {t('open')}
          </Link>
        </Button>
      </CardFoot>
    </DashCard>
  )
}
