import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { readCollection } from '@/lib/server/store'
import { statementData } from '@/lib/server/finance'
import { STATEMENT_TYPE, rangeError, statementRange } from '@/lib/domain/finance'
import { pick } from '@/lib/format'
import { formatMoney, VAT_RATE } from '@/lib/money'
import { dayMonth, gregRange, hijriRange, pct } from '@/components/portal/finance/top/format'
import { Ltr, PrintFooter, PrintHeader, PrintSums, PrintTable, money, twin } from '@/components/portal/finance/statements/print-parts'
import { StatementPrintToolbar } from '@/components/portal/finance/statements/print-toolbar'

// /<locale>/print/finance/statement?type&from&to&branch — statement PDFs (D16): the GET statement route redirects here
// for format=pdf. A4 sheet per type from statementData (weekly: weeks + lines · monthly: weeks + invoices · Nabdi
// invoice · VAT: invoices + credit notes + totals · annual: months · refunds). Prints once on open.
export default async function Page({ params, searchParams }) {
  const [{ locale }, sp] = await Promise.all([params, searchParams])
  const s = await getSession()
  const type = String(sp.type ?? '')
  if (!STATEMENT_TYPE[type]?.formats.includes('pdf')) notFound()
  const now = nowFor(s.settings)
  const today = now.slice(0, 10)
  const def = statementRange(type, today)
  const from = sp.from ?? def.from
  const to = sp.to ?? def.to
  if (rangeError(from, to, today)) notFound()
  const data = await statementData(s, { type, from, to, branch: sp.branch ?? 'all' })
  if (!data) notFound()
  const t = await getTranslations({ locale, namespace: 'finance' })
  const org = await readCollection('org')
  const branch = data.branch === 'all' ? t('dialogs.statement.allBranches') : pick((s.branches ?? []).find((b) => b.id === data.branch)?.name, locale)
  const neg = (h) => money(-h, locale)
  const num = (h) => formatMoney(h, locale, { currency: false })
  const m = (h) => <bdi>{num(h)}</bdi>
  const n = (h) => (h ? <bdi>{num(-h)}</bdi> : '—')
  const sections = []

  if (data.weeks) {
    sections.push(
      <PrintTable
        key="weeks"
        title={t('print.weeks')}
        empty={t('print.noRows')}
        cols={[
          { key: 'week', label: t('settlements.cols.week') },
          { key: 'sessions', label: t('settlements.cols.sessions'), end: true },
          { key: 'value', label: t('settlements.cols.value'), end: true },
          // v1.1 §6a.1 (lead decision 3): the commission and fee columns include their 15 % VAT, as on the Finance table.
          { key: 'comm', label: `${t('settlements.cols.comm', { rate: pct(org.commission?.nabdi ?? 0.1, locale) })} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'fees', label: `${t('settlements.cols.fees', { rate: pct(org.commission?.paymentFee ?? 0.025, locale) })} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'refunds', label: t('settlements.cols.refunds'), end: true },
          // S7: the monthly Nabdi invoice is its own deduction, so each row adds up to its net.
          { key: 'invoice', label: t('settlements.row.invoice'), end: true },
          { key: 'net', label: t('settlements.cols.net'), end: true },
          ...(data.orgWide !== false ? [{ key: 'ref', label: t('print.transfer') }] : []),
        ]}
        rows={data.weeks.map((w) => ({
          key: w.week,
          cells: {
            week: (
              <span className="whitespace-nowrap">
                {hijriRange(w.week, w.end, locale, t)}
                <br />
                <Ltr>{gregRange(w.week, w.end)}</Ltr>
                {w.clipped && (
                  <>
                    <br />
                    <span className="text-muted-foreground">{t('print.clipped')}</span>
                  </>
                )}
              </span>
            ),
            sessions: w.sessions,
            value: m(w.gross),
            comm: n(w.commissionWithVat ?? w.commission + (w.commissionVat ?? 0)),
            fees: n(w.paymentFeeWithVat ?? w.paymentFee + (w.paymentFeeVat ?? 0)),
            refunds: n(w.deductions?.refunds ?? w.refunds),
            invoice: n(w.deductions?.nabdiInvoice ?? w.nabdiInvoice),
            net: m(w.net),
            ref: w.transfer?.ref ? <span className="whitespace-nowrap"><Ltr>{w.transfer.ref}</Ltr></span> : '—',
          },
        }))}
        foot={{
          week: t('print.total'),
          sessions: data.totals?.sessions ?? data.weeks.reduce((x, w) => x + w.sessions, 0),
          value: m(data.totals?.gross ?? data.weeks.reduce((x, w) => x + w.gross, 0)),
          net: m(data.totals?.net ?? data.weeks.reduce((x, w) => x + w.net, 0)),
        }}
      />,
    )
  }
  if (data.lines) {
    sections.push(
      <PrintTable
        key="lines"
        title={t('print.lines', { count: data.lines.length })}
        empty={t('print.noRows')}
        cols={[
          { key: 'date', label: t('print.date') },
          { key: 'patient', label: t('print.patient') },
          { key: 'service', label: t('print.service') },
          { key: 'value', label: t('detail.lines.value'), end: true },
          { key: 'comm', label: `${t('detail.lines.comm')} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'fees', label: `${t('detail.lines.fees')} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'net', label: t('detail.lines.net'), end: true },
          { key: 'status', label: t('detail.lines.status') },
        ]}
        rows={data.lines.map((l) => ({
          key: `${l.paymentId}-${l.no}`,
          cells: { date: twin(l.confirmedAt, locale), patient: pick(l.patient?.name, locale), service: pick(l.service, locale), value: m(l.amountHalalas), comm: n(l.commission + (l.commissionVat ?? 0)), fees: n(l.paymentFee + (l.paymentFeeVat ?? 0)), net: m(l.earn), status: t(`lineStatus.${l.state}`) },
        }))}
      />,
    )
  }
  if (data.invoices && type !== 'vat') {
    sections.push(<InvoiceTable key="inv" rows={data.invoices} t={t} locale={locale} m={m} />)
  }
  if (data.nabdiInvoices) {
    sections.push(
      <PrintTable
        key="nabdi"
        title={t('statementTypes.nabdi-invoice')}
        empty={t('print.noRows')}
        cols={[
          { key: 'id', label: t('print.invoice') },
          { key: 'desc', label: t('print.service') },
          { key: 'issued', label: t('print.issuedAt') },
          { key: 'deduct', label: t('print.status') },
          { key: 'amount', label: t('print.amount'), end: true },
        ]}
        rows={data.nabdiInvoices.map((x) => ({
          key: x.id,
          cells: {
            id: <Ltr>{x.id}</Ltr>,
            desc: t('print.nabdiInvoiceRow', { rate: pct(org.commission?.nabdiPayAtClinic ?? 0.1, locale), vat: pct(VAT_RATE, locale), count: x.paymentsCount }),
            issued: twin(x.issuedAt, locale),
            deduct: x.payday ? t('statements.docs.nabdi-invoice.badge', { date: dayMonth(x.payday, locale) }) : '—',
            amount: m(x.amountHalalas),
          },
        }))}
      />,
    )
  }
  if (data.months) {
    sections.push(
      <PrintTable
        key="months"
        title={t('statementTypes.annual')}
        empty={t('print.noRows')}
        cols={[
          { key: 'month', label: t('print.month') },
          { key: 'sessions', label: t('settlements.cols.sessions'), end: true },
          { key: 'value', label: t('settlements.cols.value'), end: true },
          { key: 'comm', label: `${t('detail.lines.comm')} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'fees', label: `${t('detail.lines.fees')} ${t('settlements.cols.vatIncl')}`, end: true },
          { key: 'refunds', label: t('settlements.cols.refunds'), end: true },
          { key: 'invoice', label: t('settlements.row.invoice'), end: true },
          { key: 'net', label: t('settlements.cols.net'), end: true },
        ]}
        rows={data.months.map((x) => ({
          key: x.month,
          cells: { month: <Ltr>{x.month}</Ltr>, sessions: x.sessions ?? '—', value: m(x.gross), comm: n(x.commission + (x.commissionVat ?? 0)), fees: n(x.paymentFee + (x.paymentFeeVat ?? 0)), refunds: n(x.refunds), invoice: n(x.nabdiInvoice), net: m(x.net) },
        }))}
        foot={{ month: t('print.total'), value: m(data.months.reduce((a, x) => a + x.gross, 0)), net: m(data.months.reduce((a, x) => a + x.net, 0)) }}
      />,
    )
  }

  return (
    <article data-print="statement" data-type={type} className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <StatementPrintToolbar label={t('print.print')} />
      </Suspense>
      <PrintHeader
        seller={{ name: org.name, holder: org.bank?.holder, address: org.address, vat: org.vat, cr: org.cr }}
        locale={locale}
        t={t}
        title={t(`statementTypes.${type}`)}
        sub={
          <>
            {hijriRange(from, to, locale, t)} · <Ltr>{gregRange(from, to)}</Ltr>
          </>
        }
        meta={[
          [t('print.branch'), branch],
          [t('print.issuedAt'), twin(now, locale)],
          ...(data.orgWide === false ? [] : [[t('print.bank'), data.bank ? <>{pick(data.bank.name, locale)} · <Ltr>{data.bank.ibanMasked}</Ltr></> : '—']]),
        ]}
      />
      {sections}
      {data.totals && (
        <PrintSums
          rows={[
            [t('print.sales'), money(data.totals.sales, locale)],
            [t('print.salesVat'), money(data.totals.vat, locale)],
            [t('print.credit'), neg(data.totals.credit)],
            [t('print.creditVat'), neg(data.totals.creditVat)],
          ]}
        />
      )}
      <PrintFooter t={t} />
    </article>
  )
}

function InvoiceTable({ rows, t, locale, m }) {
  return (
    <PrintTable
      title={t('print.invoices', { count: rows.length })}
      empty={t('print.noRows')}
      cols={[
        { key: 'id', label: t('print.invoice') },
        { key: 'date', label: t('print.date') },
        { key: 'patient', label: t('print.patient') },
        { key: 'total', label: t('print.amount'), end: true },
        { key: 'vat', label: t('print.vatAmount'), end: true },
        { key: 'refunded', label: t('settlements.cols.refunds'), end: true },
      ]}
      rows={rows.map((i) => ({
        key: i.id,
        cells: { id: <span className="whitespace-nowrap"><Ltr>{i.id}</Ltr></span>, date: twin(i.issuedAt, locale), patient: pick(i.patient?.name, locale), total: m(i.totalHalalas), vat: m(i.vatHalalas), refunded: i.refundedHalalas ? m(-i.refundedHalalas) : '—' },
      }))}
      foot={{ id: t('print.total'), total: m(rows.reduce((a, i) => a + i.totalHalalas, 0)), vat: m(rows.reduce((a, i) => a + i.vatHalalas, 0)) }}
    />
  )
}
