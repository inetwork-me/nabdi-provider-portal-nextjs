'use client'

// Settlement detail (AR 1440 2007:2914 / 768 2007:3697 · EN 2011:12310 / 2011:13225; map §2.1, §7.1). Data:
// settlementDetail(s, week, { page }) — every number computed (D3/D4/D5).
//   4 Stat Cards: Sessions value · Commission and fees · Refunds · Your net (2×2 below 1024).
//   ≥ 1024: main «الجلسات بالتسوية» table (Patient and service · Value · Nabdi · Payment · Net · Status; rows open the
//   invoice) + pager «يعرض 8 من 146 جلسة» | side 360: «حساب الصافي» card, then «التحويل» (grows to the main height).
//   Below 1024: breakdown, transfer, then the sessions list (Nabdi / Payment columns dropped, as drawn); pager full.
//   Transfer timeline (VisitTimeline): done steps success, the last done step primary (as drawn), the rest muted.
//   v1.1 §6a.1: the breakdown has its own 15 % VAT rows after the commission and the payment fee; the stat card and the
//   lines show the amounts including their VAT so everything adds up to the net.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatMoney, VAT_RATE } from '@/lib/money'
import { Link } from '@/i18n/navigation'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Pager } from '@/components/nabdi/pager'
import { StatCard } from '@/components/nabdi/stat-card'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { LineStatusBadge, MoneyCell, TransferBadge, WeekStatusBadge } from '@/components/portal/finance/shared'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/tab-access'
import { dayMonth, pct, whenLine } from '../top/format'
import { weekdayName } from '@/lib/dates'

const amount = (h, locale) => formatMoney(h, locale, { currency: false })
const STRETCH = 'outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-ring/50'

function Stats({ week, commission }) {
  const t = useTranslations('finance.detail.stats')
  const locale = useLocale()
  const rate = pct(commission?.nabdi ?? 0.1, locale)
  const fee = pct(commission?.paymentFee ?? 0.025, locale)
  const netSub =
    week.status === 'paying-today' ? t('net.today') : week.status === 'paid' ? t('net.paid', { date: dayMonth(week.transfer?.sentAt ?? week.payday, locale) }) : t('net.later', { date: dayMonth(week.payday, locale) })
  return (
    <div data-tour="settle-detail-stats" className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      <StatCard label={t('value.label')} icon="receipt-2" value={amount(week.gross, locale)} caption={t('value.sub', { count: week.sessions })} />
      <StatCard label={t('commFees.label')} icon="percentage-square" value={amount((week.commissionWithVat ?? week.commission) + (week.paymentFeeWithVat ?? week.paymentFee), locale)} caption={t('commFees.sub', { rate, fee })} />
      <StatCard label={t('refunds.label')} icon="refresh" value={amount(week.refunds, locale)} caption={t('refunds.sub', { count: week.refundCount })} />
      <StatCard label={t('net.label')} icon="wallet-money" value={amount(week.net, locale)} caption={netSub} />
    </div>
  )
}

function Line({ label, value, strong }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? 'type-label text-foreground' : 'type-body-sm text-muted-foreground'}>{label}</dt>
      <dd className={cn('whitespace-nowrap tabular-nums', strong ? 'type-title text-primary' : 'type-label-sm text-foreground')}>
        <bdi>{value}</bdi>
      </dd>
    </div>
  )
}

function Breakdown({ data, commission }) {
  const t = useTranslations('finance.detail.breakdown')
  const locale = useLocale()
  const w = data.week
  const neg = (h) => formatMoney(-h, locale)
  return (
    <Card data-tour="settle-breakdown" className="gap-4">
      <CardTitle as="h2">{t('title')}</CardTitle>
      <dl className="flex flex-col gap-3">
        <Line label={t('value')} value={formatMoney(w.gross, locale)} />
        <Line label={t('comm', { rate: pct(commission?.nabdi ?? 0.1, locale) })} value={neg(w.commission)} />
        {w.commissionVat > 0 && <Line label={t('commVat', { rate: pct(VAT_RATE, locale) })} value={neg(w.commissionVat)} />}
        <Line label={t('fees', { rate: pct(commission?.paymentFee ?? 0.025, locale) })} value={neg(w.paymentFee)} />
        {w.paymentFeeVat > 0 && <Line label={t('feesVat', { rate: pct(VAT_RATE, locale) })} value={neg(w.paymentFeeVat)} />}
        <Line label={t('refunds')} value={neg(w.refunds)} />
        {w.nabdiInvoice > 0 && <Line label={t('nabdiInvoice')} value={neg(w.nabdiInvoice)} />}
        <Separator className="my-1" />
        <Line label={t('net')} value={formatMoney(w.net, locale)} strong />
      </dl>
      {(data.cashCommission > 0 || data.nabdiInvoice) && (
        <div className="flex flex-col gap-1">
          {data.nabdiInvoice && (
            <p className="type-caption text-muted-foreground">
              {t('invoiceNote', { id: '⁨' + data.nabdiInvoice.id + '⁩', amount: amount(data.nabdiInvoice.amountHalalas, locale), vat: amount(data.nabdiInvoice.vatHalalas ?? 0, locale) })}
            </p>
          )}
          {data.cashCommission > 0 && <p className="type-caption text-muted-foreground">{t('cashNote', { amount: amount(data.cashCommission, locale), vat: amount(data.cashCommissionVat ?? 0, locale) })}</p>}
        </div>
      )}
    </Card>
  )
}

function useSteps(data) {
  const t = useTranslations('finance.detail.transfer')
  const locale = useLocale()
  const steps = data.steps
  const lastDone = steps.reduce((n, s, i) => (s.at ? i : n), -1)
  const payday = data.week.payday
  const paydayLine = `${weekdayName(payday, locale, locale === 'ar' ? 'long' : 'short')} ${dayMonth(payday, locale)}`
  return steps.map((s, i) => {
    const done = Boolean(s.at)
    const state = !done ? 'upcoming' : i === lastDone && i < steps.length - 1 ? 'current' : 'done'
    let sub
    // Q4: a branch-scoped user sees no whole-hospital transfer ref.
    if (done) sub = s.key === 'sent' && s.ref && data.orgWide !== false ? `${whenLine(s.at, locale)} · ⁦${s.ref}⁩` : whenLine(s.at, locale)
    else if (s.key === 'closed') sub = whenLine(data.week.closesAt, locale)
    else if (s.key === 'reached') sub = t('withinDay')
    else sub = paydayLine
    return { key: s.key, state, title: t(done ? s.key : `${s.key}Next`), sub }
  })
}

function Transfer({ data }) {
  const t = useTranslations('finance.detail.transfer')
  const tb = useTranslations('finance.settlements.bank')
  const tt = useTranslations('finance.settlements.table')
  const locale = useLocale()
  const steps = useSteps(data)
  const scoped = data.orgWide === false
  const reached = data.steps.find((s) => s.key === 'reached')?.at
  const sent = data.steps.find((s) => s.key === 'sent')?.at
  const bank = data.week.transfer?.bank ?? data.bank
  return (
    <Card data-tour="settle-transfer" className="flex-1 gap-4">
      <div className="flex items-center justify-between gap-3">
        <CardTitle as="h2">{t('title')}</CardTitle>
        {reached ? <TransferBadge status="reached" /> : sent ? <TransferBadge status="transferring" /> : <WeekStatusBadge status={data.week.status} />}
      </div>
      <VisitTimeline steps={steps} label={t('steps')} />
      {scoped && <p className="mt-auto pt-2 type-caption text-muted-foreground">{tt('branchesOnly')}</p>}
      {!scoped && bank && (
        <div className="mt-auto flex items-baseline justify-between gap-4 pt-2">
          <span className="type-body-sm text-muted-foreground">{pick(bank.name, locale) || tb('bank')}</span>
          <bdi dir="ltr" className="type-label-sm whitespace-nowrap tabular-nums text-foreground">
            {data.bank?.ibanMasked ?? (bank.last4 ? `SA•• •••• •••• •••• ${bank.last4}` : '')}
          </bdi>
        </div>
      )}
    </Card>
  )
}

function serviceLine(l, locale, t) {
  const parts = [pick(l.service, locale)]
  if (l.sessions && l.sessionNo) parts.push(t('session', { n: l.sessionNo }))
  const home = t('home')
  if (l.worker?.id?.startsWith('pr-') && !parts[0]?.toLowerCase().includes(home.toLowerCase())) parts.push(home)
  return parts.filter(Boolean).join(' · ')
}

function Lines({ data, canInvoice }) {
  const t = useTranslations('finance.detail.lines')
  const locale = useLocale()
  const { rows, page, pages, total } = data.lines
  const href = (p) => `/finance/settlements/${data.week.week}${p > 1 ? `?page=${p}` : ''}`
  const linkOf = (l) => (canInvoice && l.invoiceId ? `/finance/invoices/${encodeURIComponent(l.invoiceId)}` : null)
  return (
    <Card data-tour="settle-lines" className="min-w-0 flex-1 gap-0 overflow-hidden p-0 md:p-0 max-lg:order-last">
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <CardTitle as="h2">{t('title')}</CardTitle>
        <span className="type-caption text-muted-foreground">{t('note')}</span>
      </div>
      {rows.length === 0 ? (
        <p className="border-t border-border px-6 py-10 text-center type-body-sm text-muted-foreground">{t('empty')}</p>
      ) : (
        <>
          <Table className="max-lg:hidden">
            <TableCaption className="sr-only">{t('caption')}</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead className="ps-6">{t('patient')}</TableHead>
                <TableHead className="w-24">{t('value')}</TableHead>
                <TableHead className="w-24">{t('comm')}</TableHead>
                <TableHead className="w-20">{t('fees')}</TableHead>
                <TableHead className="w-24">{t('net')}</TableHead>
                <TableHead className="w-36 pe-6">{t('status')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((l) => {
                const link = linkOf(l)
                const name = pick(l.patient?.name, locale)
                const body = (
                  <span className="flex min-w-0 flex-col">
                    <span className="type-label-sm text-foreground">{name}</span>
                    <span className="type-caption text-muted-foreground">
                      {dayMonth(l.confirmedAt, locale)} · {serviceLine(l, locale, t)}
                    </span>
                  </span>
                )
                return (
                  <TableRow key={`${l.paymentId}-${l.no}`} className="relative h-[63px]">
                    <TableCell className="ps-6">
                      {link ? (
                        <Link href={link} aria-label={t('openInvoice', { patient: name })} className={STRETCH}>
                          {body}
                        </Link>
                      ) : (
                        body
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="flex flex-col">
                        <MoneyCell halalas={l.amountHalalas} currency={false} />
                        {/* Money refunded while held: the line settles on the rest (paid − held refund). */}
                        {l.heldRefundedHalalas > 0 && (
                          <span className="whitespace-nowrap type-caption text-muted-foreground">
                            {t('heldRefund', { paid: amount(l.paidHalalas ?? l.amountHalalas + l.heldRefundedHalalas, locale), refunded: amount(l.heldRefundedHalalas, locale) })}
                          </span>
                        )}
                      </span>
                    </TableCell>
                    <TableCell>
                      <MoneyCell halalas={l.commissionWithVat ?? l.commission} currency={false} tone="negative" className="text-muted-foreground" />
                    </TableCell>
                    <TableCell>
                      <MoneyCell halalas={l.paymentFeeWithVat ?? l.paymentFee} currency={false} tone="negative" className="text-muted-foreground" />
                    </TableCell>
                    <TableCell>
                      <MoneyCell halalas={l.earn} currency={false} className="type-label-sm" />
                    </TableCell>
                    <TableCell className="pe-6">
                      <LineStatusBadge status={l.state} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <ul className="lg:hidden" aria-label={t('caption')}>
            {rows.map((l) => {
              const link = linkOf(l)
              const name = pick(l.patient?.name, locale)
              const body = (
                <>
                  <span className="type-label-sm text-foreground">{name}</span>
                  <span className="type-caption text-muted-foreground">{serviceLine(l, locale, t)}</span>
                  <span className="type-caption text-muted-foreground">{t('meta768', { date: dayMonth(l.confirmedAt, locale), value: amount(l.amountHalalas, locale) })}</span>
                  {l.heldRefundedHalalas > 0 && (
                    <span className="type-caption text-muted-foreground">
                      {t('heldRefund', { paid: amount(l.paidHalalas ?? l.amountHalalas + l.heldRefundedHalalas, locale), refunded: amount(l.heldRefundedHalalas, locale) })}
                    </span>
                  )}
                  {/* §6d 390: the status badge moves under the main text. */}
                  <LineStatusBadge status={l.state} className="mt-1 self-start sm:hidden" />
                </>
              )
              return (
                <li key={`${l.paymentId}-${l.no}`} className="relative flex items-center gap-4 border-t border-border px-6 py-3">
                  {link ? (
                    <Link href={link} aria-label={t('openInvoice', { patient: name })} className={cn('flex min-w-0 flex-1 flex-col gap-0.5', STRETCH)}>
                      {body}
                    </Link>
                  ) : (
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">{body}</span>
                  )}
                  <span className="flex shrink-0 flex-col items-end">
                    <MoneyCell halalas={l.earn} currency={false} className="type-label-sm" />
                    <span className="type-caption text-muted-foreground">{t('net')}</span>
                  </span>
                  <LineStatusBadge status={l.state} className="shrink-0 max-sm:hidden" />
                </li>
              )
            })}
          </ul>
        </>
      )}
      <Separator className="mt-auto" />
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <span className="type-caption text-muted-foreground">{t('showing', { count: rows.length, total })}</span>
        <Pager variant="default" page={page} pageCount={pages} getHref={href} linkAs={Link} className="mx-0 w-auto" />
      </div>
    </Card>
  )
}

function Issues({ issues }) {
  const t = useTranslations('finance')
  const locale = useLocale()
  if (!issues?.length) return null
  return (
    <div className="flex flex-col gap-2">
      {issues.map((x) => (
        <Alert key={x.id} variant="info">
          <AlertDescription className="text-info-soft-foreground">
            {t(`detail.issues.${x.status === 'answered' ? 'answered' : 'open'}`, { type: t(`issueTypes.${x.type}`), date: dayMonth(x.replyDueBy, locale) })}
          </AlertDescription>
        </Alert>
      ))}
    </div>
  )
}

/** data: settlementDetail() · commission: org commission rates. */
export function SettlementDetailView({ data, commission }) {
  const { role } = usePageContext()
  const canInvoice = allowed(role, { flow: 'invoices' })
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Stats week={data.week} commission={commission} />
      <Issues issues={data.issues} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <Lines data={data} canInvoice={canInvoice} />
        <div className="flex flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <Breakdown data={data} commission={commission} />
          <Transfer data={data} />
        </div>
      </div>
    </div>
  )
}
