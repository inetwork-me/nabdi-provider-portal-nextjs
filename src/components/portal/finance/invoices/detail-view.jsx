'use client'

// Invoice detail (AR 1440 2008:3537 / 768 2008:4197 / EN 2011:13956 / 2011:14711; map §2.2, §7.3–7.4).
//   Top: crumbs «الرئيسية › المالية والتسويات › INV-…» (no Finance tabs) + actions-only row: secondary «استرداد»
//   (refresh; Outline per house rule — Figma draws Secondary, logged) and primary «أرسل للمريض» (send-2) → Send dialog.
//   Refund is hidden on a fully refunded / failed invoice; without the refund flow it stays visible, disabled, with
//   the tooltip. Below 1024: the shared PageActions ⋯ «المزيد» (v1.1 #9; Bottom Sheet below 768) holds «استرداد».
//   Body ≥ 1024: invoice document (flex) + side column 380 (Payment card, then the Send card), equal height; AR has the
//   side column on the left. Below 1024: one column — document, Payment, Send.
//   Payment card: title + status badge, Method · Transaction · Nabdi fee · its 15 % VAT · Payment fee · its VAT ·
//   (Refunded) · You receive (v1.1 §6a.1: refunds return the commission and its VAT pro rata; the fee and its VAT stay), note.
//   Send card: shared SendToPatient (layout end, «أرسل الحين»), channels from the profile (never app-only).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { formatPercent, VAT_RATE } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { SendToPatient } from '@/components/portal/send-to-patient'
import { InvoiceStatusBadge } from '@/components/portal/finance/shared'
import { ltr, openPrint, useFinanceFormat } from './format'
import { InvoiceDocument } from './invoice-document'
import { InvoiceOverlaysProvider, useInvoiceOverlays } from './overlays'
import { useDownloadPdf } from './row-actions'
import { appOnly, defaultKeys, useInvoiceChannelRows, useSendInvoice } from './send'

/** The dialogs' view of the invoice. */
const target = (detail) => ({
  id: detail.invoice.id,
  patient: detail.patient,
  totalHalalas: detail.invoice.totalHalalas,
  sentChannels: detail.sentChannels,
})

function DetailTop({ detail }) {
  const top = useRouteTop({ crumbLabel: ltr(detail.invoice.id) })
  const overlays = useInvoiceOverlays()
  if (!top) return null
  const base = top.actions ?? {}
  const refundVisible = !detail.rights.refund || detail.canRefund
  const secondary = base.secondary && refundVisible ? { ...base.secondary, href: undefined, onClick: () => overlays.refund(target(detail)) } : undefined
  const primary = base.primary && { ...base.primary, href: undefined, onClick: () => overlays.send(target(detail)) }
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <div className="flex min-w-0 items-center justify-end gap-2">
        <PageActions actions={{ secondary: secondary && { ...secondary, icon: secondary.icon ?? 'refresh' }, primary }} />
      </div>
    </>
  )
}

function Row({ label, children, strong }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className={strong ? 'type-label-sm text-foreground tabular-nums' : 'type-body-sm text-foreground tabular-nums'}>
        <bdi>{children}</bdi>
      </dd>
    </div>
  )
}

function PaymentCard({ detail }) {
  const t = useTranslations('finance.invoice.pay')
  const f = useFinanceFormat()
  const { invoice, payment } = detail
  if (!payment) return null
  const b = payment.breakdown ?? { gross: invoice.totalHalalas, commission: 0, paymentFee: 0 }
  const commissionVat = b.commissionVat ?? 0
  const feeVat = b.paymentFeeVat ?? 0
  const refunded = invoice.refundedHalalas ?? 0
  const left = b.gross - refunded
  const commissionLeft = b.gross ? Math.round((b.commission * left) / b.gross) : 0
  const commissionVatLeft = b.gross ? Math.round((commissionVat * left) / b.gross) : 0
  const receive = left - commissionLeft - commissionVatLeft - b.paymentFee - feeVat
  // v1.1 review: the commission rows show what is still due on the amount left (refunds return it pro rata; the fee
  // and its VAT are kept), so the total − the rows = «يوصلك».
  const rate = (r) => formatPercent(r * 100, { locale: f.locale })
  const note =
    payment.payment === 'clinic' ? (b.billedMonthly ? 'clinicNabdi' : 'clinic') : payment.method === 'tamara' ? 'tamara' : 'online'
  return (
    <Card data-tour="invoice-payment" className="gap-4 p-6 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <InvoiceStatusBadge status={invoice.status} />
      </div>
      <dl className="flex flex-col gap-3">
        <Row label={t('method')}>{f.method(payment.method, payment.instalments)}</Row>
        <Row label={t('txn')}>{ltr(payment.gatewayRef ?? '—')}</Row>
        {b.commission > 0 && <Row label={t('nabdiFee', { rate: rate(payment.rates?.commission ?? b.commission / b.gross) })}>{f.money(-commissionLeft)}</Row>}
        {commissionVat > 0 && <Row label={t('nabdiFeeVat', { rate: rate(VAT_RATE) })}>{f.money(-commissionVatLeft)}</Row>}
        {b.paymentFee > 0 && <Row label={t('processingFee', { rate: rate(payment.rates?.paymentFee ?? b.paymentFee / b.gross) })}>{f.money(-b.paymentFee)}</Row>}
        {feeVat > 0 && <Row label={t('processingFeeVat', { rate: rate(VAT_RATE) })}>{f.money(-feeVat)}</Row>}
        {refunded > 0 && <Row label={t('refunded')}>{f.money(-refunded)}</Row>}
        <Row label={t('youReceive')} strong>
          {f.money(receive)}
        </Row>
      </dl>
      <p className="type-caption text-muted-foreground">{t(`note.${note}`)}</p>
    </Card>
  )
}

function SendCard({ detail }) {
  const t = useTranslations('finance.invoice.send')
  const te = useTranslations('finance.errors')
  const tc = useTranslations('common.errors')
  const f = useFinanceFormat()
  const rows = useInvoiceChannelRows(detail.patient, detail.sentChannels)
  const [keys, setKeys] = React.useState(() => defaultKeys(rows))
  const { send, pending } = useSendInvoice()
  const onlyApp = appOnly(keys)
  // Wave 7 tour anchor (tour 23, send-channels): SendToPatient takes no extra props, so a flex wrapper carries it and
  // passes the column's remaining height through (the card keeps flex-1).
  return (
    <div data-tour="send-channels" className="flex min-w-0 flex-1 flex-col">
      <SendToPatient
        title={t('title')}
        description={t('sub')}
        channels={rows.map((r) => ({ ...r, label: f.channels([r.key]) }))}
        value={keys}
        onChange={setKeys}
        sendLabel={t('now')}
        layout="end"
        onSend={async (k) => {
          if (pending) return
          await send(target(detail), k)
        }}
        sendDisabledReason={!detail.rights.send ? tc('forbidden') : onlyApp ? te('appOnly') : undefined}
        className="flex-1"
      />
    </div>
  )
}

function DocActions({ id }) {
  const t = useTranslations('finance.invoice.doc')
  const f = useFinanceFormat()
  const pdf = useDownloadPdf()
  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" data-tour="invoice-print" onClick={() => openPrint(f.locale, id)}>
        <Icon name="printer" size={16} />
        {t('print')}
      </Button>
      <Button variant="outline" size="sm" data-tour="invoice-pdf" onClick={() => pdf(id)}>
        <Icon name="document-download" size={16} />
        {t('downloadPdf')}
      </Button>
    </div>
  )
}

/** detail: invoiceDetail() (+ patient.sex). branchName: { ar, en }. */
export function InvoiceDetailView({ detail, branchName }) {
  const sendsKey = detail.sends.length
  return (
    <InvoiceOverlaysProvider>
      <DetailTop detail={detail} />
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
        <InvoiceDocument detail={detail} branchName={branchName} actions={<DocActions id={detail.invoice.id} />} fill />
        <div className="flex min-w-0 flex-col gap-4">
          <PaymentCard detail={detail} />
          <SendCard key={sendsKey} detail={detail} />
        </div>
      </div>
    </InvoiceOverlaysProvider>
  )
}
