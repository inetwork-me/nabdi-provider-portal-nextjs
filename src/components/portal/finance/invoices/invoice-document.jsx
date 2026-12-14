// Invoice document card (composition from Card + mini table + muted QR tile; map §10 «invoice-document» — builder B).
// Used by the Invoice detail page (AR 2008:3537 / EN 2011:13956) and the A4 print view (D16). Server- and client-safe.
//   Head: «فاتورة ضريبية مبسطة» (Title) + `actions` (Outline sm Print · Download PDF; none on the print view).
//   Issuer (D8, seller = org): «مستشفى طيبة · فرع العزيزية» (Label 16) / «الرقم الضريبي …» / «السجل التجاري … · الرياض»
//   (captions); ZATCA QR placeholder 96×96 muted tile (scan-barcode 40 + «رمز الهيئة») on the opposite side.
//   Meta: muted rounded block, 5 key/value rows (invoice no., Hijri date, Gregorian date, patient, case / visit / booking).
//   Lines: bordered mini-table Service (flex) · Qty 60 · Unit price 100 · Total 100 (VAT-inclusive amounts, no currency).
//   Spacer (fills the card at ≥ 1024 so the totals sit at the bottom), then the totals: subtotal excl. VAT, VAT 15%,
//   Total (Title 18 primary). Refunds (D10): one «إشعار دائن CN-… · date» row per credit note (−amount) + «الصافي بعد
//   الاسترداد» (builder copy).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { ltr, useFinanceFormat } from './format'

const cityOf = (address, locale) => {
  const a = typeof address === 'string' ? address : (address?.[locale] ?? address?.ar ?? '')
  return a.split(/[،,]/)[0].trim()
}

function MetaRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate text-end type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

function TotalRow({ label, children, strong, muted }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className={cn(strong ? 'type-label text-foreground' : 'type-body-sm text-muted-foreground')}>{label}</dt>
      <dd className={cn('whitespace-nowrap tabular-nums', strong ? 'type-title text-primary' : muted ? 'type-label-sm text-muted-foreground' : 'type-label-sm text-foreground')}>
        <bdi>{children}</bdi>
      </dd>
    </div>
  )
}

/**
 * detail: invoiceDetail() result. branchName: { ar, en } of the invoice's branch. actions: node in the card head.
 * fill: stretch to the column height (detail page ≥ 1024) so the totals sit at the bottom.
 */
export function InvoiceDocument({ detail, branchName, actions, fill = false, className }) {
  const t = useTranslations('finance.invoice.doc')
  const f = useFinanceFormat()
  const { invoice, payment, seller, patient } = detail
  const ref = payment?.caseId
    ? { label: t('meta.case'), value: payment.caseId }
    : payment?.visitId
      ? { label: t('meta.visit'), value: payment.visitId }
      : payment?.bookingId
        ? { label: t('meta.booking'), value: payment.bookingId }
        : null
  const refunded = invoice.refundedHalalas ?? 0

  return (
    <Card data-slot="invoice-document" className={cn('gap-4 p-6 md:p-6', fill && 'h-full', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        {actions}
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="type-label text-foreground">{t('issuer', { org: f.name(seller.name), branch: f.name(branchName) })}</p>
          <p className="type-caption text-muted-foreground">{t('vatNo', { vat: ltr(seller.vat) })}</p>
          <p className="type-caption text-muted-foreground">{t('cr', { cr: ltr(seller.cr), city: cityOf(seller.address, f.locale) })}</p>
        </div>
        <div
          role="img"
          aria-label={t('qrLabel', { id: invoice.id })}
          className="flex size-24 shrink-0 flex-col items-center justify-center gap-2 rounded-lg bg-muted text-muted-foreground"
        >
          <Icon name="scan-barcode" size={40} className="text-foreground" />
          <span className="type-caption">{t('qr')}</span>
        </div>
      </div>

      <dl className="flex flex-col gap-2 rounded-lg bg-muted px-4 py-3">
        <MetaRow label={t('meta.invoiceNo')}>{ltr(invoice.id)}</MetaRow>
        <MetaRow label={t('meta.date')}>{f.hijri(invoice.issuedAt)}</MetaRow>
        <MetaRow label={t('meta.gregorian')}>{ltr(f.gregorian(invoice.issuedAt))}</MetaRow>
        <MetaRow label={t('meta.patient')}>{f.name(patient?.name)}</MetaRow>
        {ref && <MetaRow label={ref.label}>{ltr(ref.value)}</MetaRow>}
      </dl>

      <div className="overflow-hidden rounded-lg border border-border">
        <table className="w-full table-fixed border-collapse">
          <caption className="sr-only">{t('lines.caption')}</caption>
          <thead className="bg-muted">
            <tr className="type-label-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2.5 text-start font-medium">{t('lines.service')}</th>
              <th scope="col" className="w-[60px] px-2 py-2.5 text-start font-medium">{t('lines.qty')}</th>
              <th scope="col" className="w-[100px] px-2 py-2.5 text-start font-medium">{t('lines.unit')}</th>
              <th scope="col" className="w-[100px] px-4 py-2.5 text-start font-medium">{t('lines.total')}</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((l, i) => (
              <tr key={`${l.serviceId}-${i}`} className="border-t border-border type-body-sm text-foreground">
                <td className="px-4 py-3">{f.name(l.label)}</td>
                <td className="px-2 py-3 tabular-nums">{l.qty}</td>
                <td className="px-2 py-3 tabular-nums">
                  <bdi>{f.money(l.unitHalalas, { currency: false })}</bdi>
                </td>
                <td className="px-4 py-3 tabular-nums">
                  <bdi>{f.money(l.totalHalalas, { currency: false })}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {fill && <div aria-hidden="true" className="max-lg:hidden lg:flex-1" />}

      <dl className="flex flex-col gap-2">
        <TotalRow label={t('subtotal')}>{f.money(invoice.netHalalas)}</TotalRow>
        <TotalRow label={t('vat')}>{f.money(invoice.vatHalalas)}</TotalRow>
        <TotalRow label={t('total')} strong>
          {f.money(invoice.totalHalalas)}
        </TotalRow>
        {invoice.creditNotes.map((cn) => (
          <TotalRow key={cn.id} label={t('creditNote', { id: ltr(cn.id), date: f.day(cn.issuedAt) })} muted>
            {f.money(-cn.amountHalalas)}
          </TotalRow>
        ))}
        {refunded > 0 && <TotalRow label={t('netAfterRefunds')}>{f.money(invoice.totalHalalas - refunded)}</TotalRow>}
      </dl>
    </Card>
  )
}
