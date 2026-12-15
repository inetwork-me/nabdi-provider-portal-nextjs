import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { readCollection } from '@/lib/server/store'
import { canReadFinance, sellerOf, settlementDetail } from '@/lib/server/finance'
import { can } from '@/lib/domain/roles'
import { pick } from '@/lib/format'
import { formatMoney, VAT_RATE } from '@/lib/money'
import { dayMonth, gregRange, hijriRange, pct, whenLine } from '@/components/portal/finance/top/format'
import { Ltr, PrintFooter, PrintHeader, PrintSums, PrintTable, money, twin } from '@/components/portal/finance/statements/print-parts'
import { StatementPrintToolbar } from '@/components/portal/finance/statements/print-toolbar'

// /<locale>/print/finance/settlement/<week> — weekly settlement PDF (D16): A4 sheet with the seller + bank, the week
// totals and net breakdown, the transfer, every session line (all pages) and the refunds of the week. Opened in a new
// tab by the row PDF icon / «حمّل PDF»; prints once on open. 404 like the API (no redirect into the shell).
export default async function Page({ params }) {
  const { week, locale } = await params
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'settlement')) notFound()
  const first = await settlementDetail(s, week)
  if (!first) notFound()
  const rest = await Promise.all(Array.from({ length: first.lines.pages - 1 }, (_, i) => settlementDetail(s, week, { page: i + 2 })))
  const lines = [first, ...rest].flatMap((d) => d.lines.rows)
  const t = await getTranslations({ locale, namespace: 'finance' })
  const org = await readCollection('org')
  const w = first.week
  const rate = pct(org.commission?.nabdi ?? 0.1, locale)
  const fee = pct(org.commission?.paymentFee ?? 0.025, locale)
  const neg = (h) => money(-h, locale)
  const num = (h) => formatMoney(h, locale, { currency: false })
  const bank = first.bank
  const sent = first.steps.find((x) => x.key === 'sent')
  return (
    <article data-print="settlement" data-week={w.week} className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <StatementPrintToolbar label={t('print.print')} />
      </Suspense>
      <PrintHeader
        seller={sellerOf(org)}
        locale={locale}
        t={t}
        title={t('print.settlementTitle')}
        sub={
          <>
            {t('print.week', { range: hijriRange(w.week, w.end, locale, t) })} · <Ltr>{gregRange(w.week, w.end)}</Ltr>
          </>
        }
        meta={[
          [t('print.status'), t(`weekStatus.${w.status}`)],
          [t('print.issuedAt'), twin(nowFor(s.settings), locale)],
          // Q4: a branch-scoped user gets their branches' numbers, without the hospital's bank or transfer ref.
          ...(first.orgWide === false
            ? [[t('print.branch'), t('settlements.table.branchesOnly')]]
            : [
                [t('print.bank'), bank ? <>{pick(bank.name, locale)} · <Ltr>{bank.ibanMasked}</Ltr></> : '—'],
                [t('print.transfer'), w.transfer?.ref ? <><Ltr>{w.transfer.ref}</Ltr>{sent?.at ? ` · ${whenLine(sent.at, locale)}` : ''}</> : '—'],
              ]),
        ]}
      />
      <PrintSums
        rows={[
          [t('detail.breakdown.value'), money(w.gross, locale)],
          [t('detail.breakdown.comm', { rate }), neg(w.commission)],
          // v1.1 §6a.1: own 15 % VAT rows after their parents; the lines below include the VAT (they add up to the net).
          ...(w.commissionVat > 0 ? [[t('detail.breakdown.commVat', { rate: pct(VAT_RATE, locale) }), neg(w.commissionVat)]] : []),
          [t('detail.breakdown.fees', { rate: fee }), neg(w.paymentFee)],
          ...(w.paymentFeeVat > 0 ? [[t('detail.breakdown.feesVat', { rate: pct(VAT_RATE, locale) }), neg(w.paymentFeeVat)]] : []),
          [t('detail.breakdown.refunds'), neg(w.refunds)],
          ...(w.nabdiInvoice > 0 ? [[t('detail.breakdown.nabdiInvoice'), neg(w.nabdiInvoice)]] : []),
          [t('detail.breakdown.net'), money(w.net, locale), true],
        ]}
      />
      {first.cashCommission > 0 && <p className="type-caption text-muted-foreground">{t('detail.breakdown.cashNote', { amount: formatMoney(first.cashCommission, locale, { inline: true }), vat: formatMoney(first.cashCommissionVat ?? 0, locale, { inline: true }) })}</p>}
      <PrintTable
        title={t('print.lines', { count: lines.length })}
        empty={t('print.noRows')}
        cols={[
          { key: 'date', label: t('print.date') },
          { key: 'patient', label: t('print.patient') },
          { key: 'service', label: t('print.service') },
          { key: 'invoice', label: t('print.invoice') },
          { key: 'value', label: t('detail.lines.value'), end: true },
          { key: 'comm', label: t('detail.lines.comm'), end: true },
          { key: 'fees', label: t('detail.lines.fees'), end: true },
          { key: 'net', label: t('detail.lines.net'), end: true },
          { key: 'status', label: t('detail.lines.status') },
        ]}
        rows={lines.map((l) => ({
          key: `${l.paymentId}-${l.no}`,
          cells: {
            date: dayMonth(l.confirmedAt, locale),
            patient: pick(l.patient?.name, locale),
            service: pick(l.service, locale),
            invoice: l.invoiceId ? <span className="whitespace-nowrap"><Ltr>{l.invoiceId}</Ltr></span> : '—',
            value: <bdi>{num(l.amountHalalas)}</bdi>,
            comm: <bdi>{num(-(l.commissionWithVat ?? l.commission))}</bdi>,
            fees: <bdi>{num(-(l.paymentFeeWithVat ?? l.paymentFee))}</bdi>,
            net: <bdi>{num(l.earn)}</bdi>,
            status: t(`lineStatus.${l.state}`),
          },
        }))}
      />
      <PrintTable
        title={t('print.refunds')}
        empty={t('print.noRows')}
        cols={[
          { key: 'date', label: t('print.date') },
          { key: 'patient', label: t('print.patient') },
          { key: 'invoice', label: t('print.invoice') },
          { key: 'amount', label: t('print.amount'), end: true },
          { key: 'cost', label: t('print.providerCost'), end: true },
        ]}
        rows={first.refunds.map((r) => ({
          key: r.id,
          cells: {
            date: twin(r.sentAt, locale),
            patient: pick(r.patient?.name, locale),
            invoice: r.invoiceId ? <Ltr>{r.invoiceId}</Ltr> : '—',
            amount: <bdi>{money(r.amountHalalas, locale)}</bdi>,
            cost: <bdi>{neg(r.providerCost)}</bdi>,
          },
        }))}
      />
      <PrintFooter t={t} />
    </article>
  )
}
