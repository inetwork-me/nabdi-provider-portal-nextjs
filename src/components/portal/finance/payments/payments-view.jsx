'use client'

// Payments & refunds tab (AR 1440 2005:1765 / 768 2005:2513 / EN 2011:9194 / 2011:10085; map §2.3, §7.4).
//   Refund requests card (p-24): title + muted note; request cards in a 3-column grid (stacked below 1024), equal height
//   by the grid row (content height — no fixed 367 px, map §12.4) with the actions pinned to the bottom. Each card:
//   name + status badge · «service · INV-…» · amount (Heading 4) · quoted reason · status caption · actions:
//   awaiting → «ارفض» (Outline sm) + «وافق واسترد» (Default sm); otherwise «افتح الفاتورة» (Outline sm).
//   Payment transactions card: title + period Select (160) · table Transaction 120 · Patient · Invoice 140 (primary
//   link, «—» muted) · Amount (SAR) 110 (refunds negative) · Method 130 · Gateway 100 · Status 110 · Time 120. Rows with
//   an invoice link to it. 768: «name / method · time / ref» + amount + status (invoice, gateway, time columns dropped;
//   method name isolated with <bdi>, map §12.4). Pager under the table when there is more than one page (not drawn).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { primaryRightmost } from '@/lib/reading-order'
import { FOCUS_RING } from '@/lib/focus-param'
import { useFocusParam } from '@/hooks/use-focus-param'
import { cn } from '@/lib/utils'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { Pager } from '@/components/nabdi/pager'
import { GatewayLabel, MoneyCell, RequestStatusBadge, TxnStatusBadge } from '@/components/portal/finance/shared'
import { ltr, sexOf, useFinanceFormat } from '@/components/portal/finance/invoices/format'
import { ApproveRefundAlert, DeclineRefundDialog } from './request-dialogs'

export const DEFAULT_PAYMENTS_RANGE = '7d'
export function paymentsQuery({ range, page }) {
  const p = new URLSearchParams()
  if (range && range !== DEFAULT_PAYMENTS_RANGE) p.set('range', range)
  if (page && page > 1) p.set('page', String(page))
  return p.toString()
}

function useCaption() {
  const t = useTranslations('finance.refunds')
  const tdr = useTranslations('finance.declineReasons')
  const f = useFinanceFormat()
  return (rq) => {
    const sex = sexOf(rq.patient)
    switch (rq.display) {
      case 'awaiting':
        return t('when.awaiting', { date: f.day(rq.requestedAt), time: f.time(rq.requestedAt) })
      // v1.3 (2005:2208): the destination moved to its own line, so these keep the date only.
      case 'refunding':
        return t('when.refunding', { date: f.day(rq.decidedAt ?? rq.requestedAt) })
      case 'refunded':
        return t('when.refunded', { date: f.day(rq.refund?.doneAt ?? rq.decidedAt) }) + (rq.auto ? t('when.auto') : '')
      case 'declined':
        return t('when.declined', { date: f.day(rq.decidedAt), reason: rq.declineReason ? tdr(rq.declineReason) : '' })
      default:
        return rq.dispute ? t('when.disputed', { sex }) : t('when.overdue')
    }
  }
}

/**
 * v1.3 «Destination» line (2005:2208 / EN 2011:9201): where the refund went (refund.destination 'wallet' | 'original'),
 * or, on a request still waiting, that the destination is picked on approve. Wallet = done right away; card 5 to 14
 * working days; Tamara = taken off the instalments. Cash refunds and declined / with-Nabdi requests have no line.
 */
export function destinationOf(refund) {
  if (!refund) return null
  if (refund.destination === 'wallet') return { icon: 'empty-wallet', key: 'wallet' }
  if (refund.method === 'cash') return null
  return { icon: 'card', key: refund.method === 'tamara' ? 'tamara' : 'card' }
}
function DestinationLine({ rq }) {
  const t = useTranslations('finance.refunds.destination')
  let line = null
  if (rq.display === 'awaiting') line = { icon: 'empty-wallet', text: t('pending') }
  else if (['refunding', 'refunded'].includes(rq.display)) {
    const d = destinationOf(rq.refund)
    if (d) line = { icon: d.icon, text: t(`${d.key}.${rq.refund.status === 'done' ? 'done' : 'refunding'}`, { sex: sexOf(rq.patient) }) }
  }
  if (!line) return null
  return (
    <p className="flex items-center gap-2 type-body-sm text-foreground" data-refund-destination={rq.refund?.destination ?? 'pending'}>
      <Icon name={line.icon} size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="min-w-0 flex-1">{line.text}</span>
    </p>
  )
}

function Forbidden({ children }) {
  const tc = useTranslations('common.errors')
  return (
    <SimpleTooltip label={tc('forbidden')}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={tc('forbidden')} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {children}
      </span>
    </SimpleTooltip>
  )
}

function RequestCard({ rq, canRefund, focused = false, onApprove, onDecline, tour = false }) {
  const t = useTranslations('finance.refunds')
  const locale = useLocale()
  const f = useFinanceFormat()
  const caption = useCaption()
  const awaiting = rq.display === 'awaiting'
  const decline = (
    <Button variant="outline" size="sm" data-tour={tour ? 'refund-decline' : undefined} onClick={() => onDecline(rq)} disabled={!canRefund} tabIndex={canRefund ? undefined : -1}>
      {t('decline')}
    </Button>
  )
  const approve = (
    <Button size="sm" data-tour={tour ? 'refund-approve' : undefined} onClick={() => onApprove(rq)} disabled={!canRefund} tabIndex={canRefund ? undefined : -1}>
      {t('approve')}
    </Button>
  )
  return (
    <li data-focus-id={rq.id} data-tour={tour ? 'refund-request' : undefined} aria-current={focused || undefined} className={cn('flex min-w-0 flex-col gap-2.5 rounded-xl border border-border bg-background p-4 shadow-xs', focused && FOCUS_RING)}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 truncate type-label text-foreground">{f.name(rq.patient?.name)}</h3>
        <RequestStatusBadge status={rq.display} className="shrink-0" />
      </div>
      <p className="type-caption text-muted-foreground">
        {f.name(rq.service)} · {ltr(rq.invoiceId)}
      </p>
      <p className="type-h4 text-foreground">
        <bdi>{f.money(rq.amountHalalas)}</bdi>
      </p>
      <DestinationLine rq={rq} />
      <p className="type-body-sm text-foreground">{t('reason', { text: f.name(rq.reasonText) })}</p>
      <p className="type-caption text-muted-foreground">{caption(rq)}</p>
      <div className="mt-auto flex items-center justify-end gap-2 pt-2">
        {awaiting ? (
          primaryRightmost(
            canRefund
              ? [React.cloneElement(decline, { key: 'decline' }), React.cloneElement(approve, { key: 'approve' })]
              : [<Forbidden key="decline">{decline}</Forbidden>, <Forbidden key="approve">{approve}</Forbidden>],
            locale,
          )
        ) : (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/finance/invoices/${rq.invoiceId}`}>{t('openInvoice')}</Link>
          </Button>
        )}
      </div>
    </li>
  )
}

function Requests({ requests, canRefund }) {
  const t = useTranslations('finance.refunds')
  const [approve, setApprove] = React.useState(null)
  const [decline, setDecline] = React.useState(null)
  // ?request=RQ-… (notification «راجع الطلب», Q38): scroll to that request card and ring it.
  const focusId = useFocusParam('request', requests.map((rq) => rq.id))
  // Wave 7 tour anchors (tour 24): the first awaiting request (else the first card) and its approve button.
  const tourId = (requests.find((rq) => rq.display === 'awaiting') ?? requests[0])?.id
  return (
    <Card className="gap-4 p-6 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <p className="type-caption text-muted-foreground">{t('note')}</p>
      </div>
      {requests.length ? (
        <ul aria-label={t('list')} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {requests.map((rq) => (
            <RequestCard key={rq.id} rq={rq} canRefund={canRefund} focused={focusId === rq.id} onApprove={setApprove} onDecline={setDecline} tour={rq.id === tourId} />
          ))}
        </ul>
      ) : (
        <Empty icon="money-recive" title={t('empty.title')} description={t('empty.body')} />
      )}
      <ApproveRefundAlert request={approve} open={Boolean(approve)} onOpenChange={(o) => !o && setApprove(null)} />
      <DeclineRefundDialog request={decline} open={Boolean(decline)} onOpenChange={(o) => !o && setDecline(null)} />
    </Card>
  )
}

function Transactions({ data, range, ranges }) {
  const t = useTranslations('finance.payments')
  const f = useFinanceFormat()
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const go = (next) => {
    const qs = paymentsQuery({ range, page: 1, ...next })
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }
  const { rows, total, page, pages } = data
  // v1.3 (2005:2466 / 2444): a refund row names where the money went: «إلى محفظة نبضي» / «إلى البطاقة» (Tamara: «إلى تمارا»,
  // cash: the method as before). Payments keep the method.
  const method = (r) => {
    if (r.kind === 'refund' && r.method !== 'cash') return t(`methodTo.${r.destination === 'wallet' ? 'wallet' : r.method === 'tamara' ? 'tamara' : 'original'}`)
    return r.method ? f.method(r.method, r.kind === 'payment' ? r.instalments : null) : '—'
  }

  const columns = [
    { key: 'ref', header: t('cols.id'), width: 120, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{ltr(r.ref ?? r.id)}</span> },
    {
      key: 'patient',
      header: t('cols.patient'),
      mobile: 'title',
      cell: (r) => (
        <>
          <span className="block truncate type-label-sm text-foreground max-lg:hidden">{f.name(r.patient?.name)}</span>
          <span className="flex min-w-0 flex-col gap-0.5 lg:hidden">
            <span className="truncate type-label-sm text-foreground">{f.name(r.patient?.name)}</span>
            <span className="truncate type-caption text-muted-foreground">
              <bdi>{method(r)}</bdi> · {f.when(r.at)}
            </span>
            <span className="type-caption text-muted-foreground">{ltr(r.ref ?? r.id)}</span>
          </span>
        </>
      ),
    },
    {
      key: 'invoice',
      header: t('cols.invoice'),
      width: 140,
      hideBelow: 'lg',
      cell: (r) => (r.invoiceId ? <span className="whitespace-nowrap type-body-sm text-primary">{ltr(r.invoiceId)}</span> : <span className="type-body-sm text-muted-foreground">—</span>),
    },
    { key: 'amount', header: t('cols.amount'), width: 110, mobile: 'amount', cell: (r) => <MoneyCell halalas={r.amountHalalas} currency={false} className="type-body-sm text-foreground" /> },
    { key: 'method', header: t('cols.method'), width: 130, hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-foreground"><bdi>{method(r)}</bdi></span> },
    { key: 'gateway', header: t('cols.gateway'), width: 100, hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-muted-foreground"><GatewayLabel gateway={r.gateway} /></span> },
    { key: 'status', header: t('cols.status'), width: 110, mobile: 'status', cell: (r) => <TxnStatusBadge status={r.status} /> },
    { key: 'time', header: t('cols.time'), width: 120, hideBelow: 'lg', cell: (r) => <span className="whitespace-nowrap type-caption text-muted-foreground">{f.when(r.at)}</span> },
  ]

  return (
    <Card data-tour="payments-table" className={cn('gap-0 overflow-hidden p-0 md:p-0 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <Select value={range} onValueChange={(v) => go({ range: v })}>
          <SelectTrigger aria-label={t('periodLabel')} className="w-[160px]" data-tour="payments-range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ranges.map((r) => (
              <SelectItem key={r} value={r}>
                {t(`range.${r}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <DataTable
        columns={columns}
        rows={rows}
        getRowKey={(r) => `${r.kind}-${r.id}`}
        rowHref={(r) => (r.invoiceId ? `/finance/invoices/${r.invoiceId}` : undefined)}
        rowLabel={(r) => (r.invoiceId ? t('openInvoice', { id: r.invoiceId }) : undefined)}
        headerHideBelow="lg"
        cellClassName="h-[45px] max-lg:h-[77px] max-lg:py-2"
        caption={t('caption')}
        className="[&>div:first-child]:rounded-none [&>div:first-child]:border-x-0 [&>div:first-child]:border-b-0 max-md:px-4 max-md:pb-4"
        empty={<Empty icon="money-recive" title={t('empty.title')} description={t('empty.body')} />}
        footer={
          pages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="type-caption text-muted-foreground">{t('showing', { shown: String(rows.length), total: String(total) })}</span>
              <Pager variant="default" className="mx-0 w-auto" page={page} pageCount={pages} onPageChange={(p) => go({ page: p })} />
            </div>
          ) : undefined
        }
      />
    </Card>
  )
}

/** data: paymentsTab() (+ patient.sex on the requests). rights: financeRights(s). */
export function PaymentsView({ data, rights }) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Requests requests={data.requests} canRefund={rights.refund} />
      <Transactions key={data.range} data={data.transactions} range={data.range} ranges={data.ranges} />
    </div>
  )
}
