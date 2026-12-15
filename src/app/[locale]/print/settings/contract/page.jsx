import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { readCollection } from '@/lib/server/store'
import { contractPage } from '@/lib/server/settings'
import { access } from '@/lib/domain/roles'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { riyadhDate } from '@/lib/domain/settlement'
import { gregDay } from '@/components/portal/finance/top/format'
import { formatMoney } from '@/lib/money'
import { Ltr, PrintHeader, PrintTable } from '@/components/portal/finance/statements/print-parts'
import { StatementPrintToolbar } from '@/components/portal/finance/statements/print-toolbar'
import { commissionRows, hijriText, rateText } from '@/components/portal/settings/contract/format'

// /<locale>/print/settings/contract — «حمّل العقد» (Q36, the Wave 5 D16 print pattern): A4 sheet with the contract
// fields, the commission table (rates from the org contract), the worked example and both parties' identity.
// Same view rule as the page (contract-bank: any access); otherwise 404 like the API. Prints once on open.
export default function Page({ params }) {
  return (
    <Suspense fallback={null}>
      <ContractPrint params={params} />
    </Suspense>
  )
}

async function ContractPrint({ params }) {
  await connection()
  const { locale } = await params
  const s = await getSession()
  if (!s.role || access(s.role, 'contract-bank') === 'none') notFound()
  const [data, org] = await Promise.all([contractPage(s), readCollection('org')])
  const t = await getTranslations({ locale, namespace: 'settings' })
  const tc = await getTranslations({ locale, namespace: 'settings.contract' })
  const { contract, manager, rates, example } = data
  const num = (h) => formatMoney(h, locale, { currency: false })
  const party = (title, lines) => (
    <div className="flex flex-col gap-1 rounded-lg border border-border p-4">
      <span className="type-caption text-muted-foreground">{title}</span>
      {lines.filter(Boolean).map((l, i) => (
        <span key={i} className={i === 0 ? 'type-label text-foreground' : 'type-body-sm text-foreground'}>
          {l}
        </span>
      ))}
    </div>
  )
  return (
    <article data-print="contract" className="flex flex-col gap-6">
      <Suspense fallback={null}>
        <StatementPrintToolbar label={tc('print.print')} />
      </Suspense>
      <PrintHeader
        seller={{ name: org.name, holder: org.bank?.holder, address: org.address, vat: org.vat, cr: org.cr }}
        locale={locale}
        t={tc}
        title={t('heads.contract.title')}
        sub={<Ltr>{contract.no}</Ltr>}
        meta={[
          [tc('card.no'), <Ltr key="no">{contract.no}</Ltr>],
          [tc('card.start'), hijriText(contract.startHijri, locale)],
          [tc('card.renew'), hijriText(contract.renewsHijri, locale)],
          [tc('card.settlement'), tc('card.settlementValue')],
          [tc('card.notice'), tc('card.noticeValue', { days: contract.noticeDays ?? 60 })],
          [tc('card.title'), contract.status === 'active' ? tc('card.active') : '—'],
        ]}
      />
      <PrintTable
        cols={[
          { key: 'name', label: tc('commission.title') },
          { key: 'note', label: '' },
          { key: 'rate', label: '%', end: true },
        ]}
        rows={commissionRows(rates).map((r) => ({
          key: r.key,
          cells: { name: tc(`commission.${r.key}.name`), note: tc(`commission.${r.key}.note`), rate: tc('commission.rate', { rate: rateText(r.rate) }) },
        }))}
      />
      <p className="type-body-sm text-foreground">
        {tc('example', { price: num(example.gross), commission: num(example.commission), fee: num(example.paymentFee), net: num(example.earn) })}
      </p>
      <section className="flex flex-col gap-2">
        <h2 className="type-label text-foreground">{tc('print.parties')}</h2>
        <div className="grid grid-cols-2 gap-4">
          {party(tc('print.nabdi'), [manager && `${tc('print.manager')}: ${pick(manager.name, locale)}`, manager && pick(manager.title, locale)])}
          {party(tc('print.facility'), [
            pick(org.name, locale),
            pick(org.bank?.holder, locale),
            <>
              {tc('print.cr')}: <Ltr>{org.cr}</Ltr> · {tc('print.vat')}: <Ltr>{org.vat}</Ltr>
            </>,
            org.mohLicence && (
              <>
                {tc('print.licence')}: <Ltr>{org.mohLicence}</Ltr>
              </>
            ),
          ])}
        </div>
      </section>
      <footer className="mt-6 flex justify-between gap-4 border-t border-border pt-3 type-caption text-muted-foreground">
        <span>{tc('print.footer')}</span>
        <span>
          {formatHijri(riyadhDate(nowFor(s.settings)), locale)} · <Ltr>{gregDay(nowFor(s.settings))}</Ltr>
        </span>
      </footer>
    </article>
  )
}
