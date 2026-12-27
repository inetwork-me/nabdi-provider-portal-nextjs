'use client'

// Settlements tab (AR 1440 2003:54 / 768 2003:2775 · EN 2011:5212 / 2011:6476; map §2.1). Every number is computed by
// settlementsTab (D2–D7):
//   4 Stat Cards (2×2 below 1024): Paying today · Collecting this week · Held for completed visits (+ a caption line
//   «مدفوع مقدّم لمواعيد جاية», v1.1 §6a.2) · Refunds, 30 days.
//   Info row (stacked below 1024): Bank account (the account this week pays to, payoutBankFor; masked, D8) · How
//   patients pay (org.paymentMethods). A pending bank change, or a verified one that starts with a later payday, adds a
//   note inside the bank card (after the info rows, before the caption) with an Outline sm «شوف الحساب» under it at the
//   start → /settings/bank (v1.1 #15, C 2049:10234; Q29).
//   Weekly settlements: table ≥ 1024 (Week · Sessions · Value · Nabdi % · Payment % · Refunds · Net · Status · PDF; the
//   Nabdi and payment columns include their 15 % VAT, header «(شامل الضريبة)», v1.1 §6a.1 lead decision 3),
//   the «تنصرف اليوم» row on primary-soft/50; below 1024 list rows (week / Gregorian / «N جلسة · قيمتها X» · Net ·
//   badge · PDF). Rows open the settlement detail; the PDF icon opens the A4 print view (D16) + toast «نزل الملف».
//   Footer «يعرض آخر 6 أسابيع» + Outline sm «كل التسويات» (?all=1: every week, pager 6 a page, D22).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Pager } from '@/components/nabdi/pager'
import { StatCard } from '@/components/nabdi/stat-card'
import { notify } from '@/components/nabdi/notify'
import { MoneyCell, WeekStatusBadge } from '@/components/portal/finance/shared'
import { dayMonth, gregRange, hijriRange, openPrint, pct, settlementPdfHref, weekdayDayMonth } from '../top/format'

const amount = (h, locale) => formatMoney(h, locale, { currency: false })
/** The monthly Nabdi invoice deducted from this week's settlement (server field, D5). */
const invoiceOf = (w) => w.deductions?.nabdiInvoice ?? w.nabdiInvoice ?? 0

function Stats({ kpis }) {
  const t = useTranslations('finance')
  const ts = useTranslations('finance.settlements.stats')
  const locale = useLocale()
  const { payingToday: pay, collecting: col, held, prepaid, refunds30 } = kpis
  // Q4: a branch-scoped admin may get no whole-hospital transfer figures (keys absent) → those cards are left out.
  const cards = [
    'payingToday' in kpis && (
      <StatCard
        key="pay"
        label={ts('payingToday.label')}
        icon="wallet-money"
        value={pay ? amount(pay.net, locale) : '—'}
        caption={pay ? ts('payingToday.sub', { range: hijriRange(pay.week, pay.end, locale, t) }) : ts('payingToday.none')}
      />
    ),
    col && (
      <StatCard
        key="col"
        label={ts('collecting.label')}
        icon="timer-1"
        value={amount(col.net, locale)}
        caption={
          col.nabdiInvoice > 0
            ? ts('collecting.subInvoice', { date: dayMonth(col.payday, locale), amount: formatMoney(col.nabdiInvoice, locale, { inline: true }) })
            : ts('collecting.sub', { date: dayMonth(col.payday, locale) })
        }
      />
    ),
    held && (
      <StatCard
        key="held"
        label={ts('held.label')}
        icon="lock"
        value={amount(held.amount, locale)}
        caption={
          <span className="flex flex-col gap-0.5">
            <span>{ts('held.sub')}</span>
            {prepaid && (
              <span data-slot="prepaid">
                <bdi>{ts('held.prepaid', { amount: formatMoney(prepaid.amount, locale, { inline: true }) })}</bdi>
              </span>
            )}
          </span>
        }
      />
    ),
    refunds30 && (
      <StatCard key="ref" label={ts('refunds.label')} icon="refresh" value={amount(refunds30.amount, locale)} caption={ts('refunds.sub', { count: refunds30.awaitingRequests })} />
    ),
  ].filter(Boolean)
  return <div data-tour="settle-stats" className={cn('grid grid-cols-2 gap-4 max-sm:grid-cols-1', cards.length === 4 ? 'lg:grid-cols-4' : cards.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>{cards}</div>
}

function InfoRow({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

/** Q29: a pending change (warning) or a verified one that starts with a later payday (info) → link to Settings › Bank. */
function BankChangeNote({ note }) {
  const t = useTranslations('finance.settlements.bank')
  const locale = useLocale()
  if (!note) return null
  const text = note.kind === 'pending' ? t('changePending', { last4: note.last4 }) : t('changeStarts', { last4: note.last4, date: weekdayDayMonth(note.fromPayday, locale) })
  return (
    <div className="flex flex-col items-start gap-3">
      <Alert variant={note.kind === 'pending' ? 'warning' : 'info'}>
        <AlertDescription>{text}</AlertDescription>
      </Alert>
      <Button variant="outline" size="sm" asChild className="max-md:h-11">
        <Link href="/settings/bank">{t('changeLink')}</Link>
      </Button>
    </div>
  )
}

function BankCard({ bank, note }) {
  const t = useTranslations('finance.settlements.bank')
  const locale = useLocale()
  return (
    <Card data-tour="settle-bank" className="h-full gap-5">
      <div className="flex items-center justify-between gap-3">
        <CardTitle as="h2">{t('title')}</CardTitle>
        {bank && (
          <Badge variant={bank.verified ? 'success' : 'warning'} tone="soft">
            {t(bank.verified ? 'verified' : 'pending')}
          </Badge>
        )}
      </div>
      {bank ? (
        <>
          <dl className="flex flex-col gap-3">
            <InfoRow label={t('bank')}>{pick(bank.name, locale)}</InfoRow>
            <InfoRow label={t('iban')}>
              <bdi dir="ltr" className="whitespace-nowrap tabular-nums">
                {bank.ibanMasked}
              </bdi>
            </InfoRow>
            <InfoRow label={t('holder')}>{pick(bank.holder, locale)}</InfoRow>
          </dl>
          <BankChangeNote note={note} />
          <p className="mt-auto type-caption text-muted-foreground">{t('note')}</p>
        </>
      ) : (
        <p className="type-body-sm text-muted-foreground">{t('none')}</p>
      )}
    </Card>
  )
}

function CollectCard({ methods }) {
  const t = useTranslations('finance.settlements.collect')
  const m = methods ?? {}
  const rows = [
    { key: 'myfatoorah', on: m.mada || m.cards || m.applePay, tone: 'active' },
    { key: 'tamara', on: m.tamara, tone: 'active' },
    { key: 'cash', on: m.payAtClinic, tone: 'allowed' },
  ]
  return (
    <Card data-tour="settle-collect" className="h-full gap-4">
      <CardTitle as="h2">{t('title')}</CardTitle>
      <ul className="flex flex-col gap-4">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="type-label-sm text-foreground">{t(r.key)}</span>
              <span className="type-caption text-muted-foreground">
                <bdi>{t(`${r.key}Sub`)}</bdi>
              </span>
            </div>
            <Badge variant={!r.on ? 'secondary' : r.tone === 'active' ? 'success' : 'secondary'} tone="soft">
              {t(!r.on ? 'off' : r.tone)}
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function PdfButton({ week, tour }) {
  const t = useTranslations('finance')
  const locale = useLocale()
  const date = dayMonth(week.week, locale)
  const label = t('settlements.row.pdf', { date })
  return (
    <SimpleTooltip label={label}>
      <Button
        variant="outline"
        size="icon-sm"
        aria-label={label}
        data-tour={tour}
        className="relative z-10"
        onClick={() => {
          openPrint(settlementPdfHref(week.week, locale))
          notify.success(t('toasts.pdf.title'), { description: t('toasts.pdf.body', { format: 'PDF', label: t('crumbs.settlement', { date }) }) })
        }}
      >
        <Icon name="document-download" size={16} />
      </Button>
    </SimpleTooltip>
  )
}

const STRETCH = 'outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-ring/50'

function WeekTable({ rows, commission }) {
  const t = useTranslations('finance')
  const tc = useTranslations('finance.settlements.cols')
  const locale = useLocale()
  const rate = pct(commission?.nabdi ?? 0.1, locale)
  const fee = pct(commission?.paymentFee ?? 0.025, locale)
  // Tour 22 anchor (settle-week): the newest closed week (the collecting week can't take a note yet).
  const closed = rows.find((w) => w.status !== 'collecting')?.week
  return (
    <Table className="max-lg:hidden">
      <TableCaption className="sr-only">{t('settlements.table.caption')}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="ps-6">{tc('week')}</TableHead>
          <TableHead>{tc('sessions')}</TableHead>
          <TableHead>{tc('value')}</TableHead>
          <TableHead>
            <span className="flex flex-col leading-tight">
              <span>{tc('comm', { rate })}</span>
              <span className="type-caption text-muted-foreground">{tc('vatIncl')}</span>
            </span>
          </TableHead>
          <TableHead>
            <span className="flex flex-col leading-tight">
              <span>{tc('fees', { rate: fee })}</span>
              <span className="type-caption text-muted-foreground">{tc('vatIncl')}</span>
            </span>
          </TableHead>
          <TableHead>{tc('refunds')}</TableHead>
          <TableHead>{tc('net')}</TableHead>
          <TableHead>{tc('status')}</TableHead>
          <TableHead className="pe-6">
            <span className="sr-only">{tc('pdf')}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((w, i) => {
          const range = hijriRange(w.week, w.end, locale, t)
          return (
            <TableRow key={w.week} className={cn('relative h-[67px]', w.status === 'paying-today' && 'bg-primary-soft/50 hover:bg-primary-soft/60')}>
              <TableCell className="ps-6">
                <Link href={`/finance/settlements/${w.week}`} aria-label={t('settlements.row.open', { range })} data-tour={w.week === closed ? 'settle-week' : undefined} className={STRETCH}>
                  <span className="flex flex-col">
                    <span className="type-label-sm text-foreground">{range}</span>
                    <span className="type-caption text-muted-foreground">
                      <bdi dir="ltr">{gregRange(w.week, w.end)}</bdi>
                    </span>
                  </span>
                </Link>
              </TableCell>
              <TableCell className="tabular-nums">{w.sessions}</TableCell>
              <TableCell>
                <MoneyCell halalas={w.gross} currency={false} />
              </TableCell>
              <TableCell>
                <MoneyCell halalas={w.commissionWithVat ?? w.commission} currency={false} tone="negative" className="text-muted-foreground" />
              </TableCell>
              <TableCell>
                <MoneyCell halalas={w.paymentFeeWithVat ?? w.paymentFee} currency={false} tone="negative" className="text-muted-foreground" />
              </TableCell>
              <TableCell>
                {/* S7: the Nabdi invoice deducted this week sits under the refunds so the row adds up to the net. */}
                <span className="flex flex-col">
                  {w.refunds > 0 ? <MoneyCell halalas={w.refunds} currency={false} tone="negative" className="text-muted-foreground" /> : <span className="text-muted-foreground">—</span>}
                  {invoiceOf(w) > 0 && (
                    <span className="whitespace-nowrap type-caption text-muted-foreground">
                      {t('settlements.row.invoice')} <MoneyCell halalas={invoiceOf(w)} currency={false} tone="negative" />
                    </span>
                  )}
                </span>
              </TableCell>
              <TableCell>
                <MoneyCell halalas={w.net} currency={false} className="type-label-sm" />
              </TableCell>
              <TableCell>
                <WeekStatusBadge status={w.status} />
              </TableCell>
              <TableCell className="pe-6 text-end">
                <PdfButton week={w} tour={i === 0 ? 'settle-pdf' : undefined} />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function WeekList({ rows }) {
  const t = useTranslations('finance')
  const locale = useLocale()
  const closed = rows.find((w) => w.status !== 'collecting')?.week
  return (
    <ul className="lg:hidden" aria-label={t('settlements.table.caption')}>
      {rows.map((w, i) => {
        const range = hijriRange(w.week, w.end, locale, t)
        return (
          <li key={w.week} className={cn('relative flex items-center gap-4 border-t border-border px-6 py-4', w.status === 'paying-today' && 'bg-primary-soft/50')}>
            <Link href={`/finance/settlements/${w.week}`} aria-label={t('settlements.row.open', { range })} data-tour={w.week === closed ? 'settle-week' : undefined} className={cn('flex min-w-0 flex-1 flex-col gap-0.5', STRETCH)}>
              <span className="type-label-sm text-foreground">{range}</span>
              <span className="type-caption text-muted-foreground">
                <bdi dir="ltr">{gregRange(w.week, w.end)}</bdi>
              </span>
              <span className="type-caption text-muted-foreground">{t('settlements.row.meta', { count: w.sessions, value: amount(w.gross, locale) })}</span>
              {invoiceOf(w) > 0 && (
                <span className="type-caption text-muted-foreground">
                  {t('settlements.row.invoice')} <MoneyCell halalas={invoiceOf(w)} currency={false} tone="negative" />
                </span>
              )}
              {/* §6d 390: the status badge moves under the main text. */}
              <WeekStatusBadge status={w.status} className="mt-1 self-start sm:hidden" />
            </Link>
            <span className="flex shrink-0 flex-col items-end">
              <MoneyCell halalas={w.net} currency={false} className="type-label-sm" />
              <span className="type-caption text-muted-foreground">{t('settlements.row.netCaption')}</span>
            </span>
            <WeekStatusBadge status={w.status} className="shrink-0 max-sm:hidden" />
            <PdfButton week={w} tour={i === 0 ? 'settle-pdf' : undefined} />
          </li>
        )
      })}
    </ul>
  )
}

function WeeksCard({ data, all }) {
  const t = useTranslations('finance.settlements')
  const rows = all ? data.allWeeks.rows : data.weeks
  return (
    <Card data-tour="settle-weeks" className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-6 py-5">
        <CardTitle as="h2">{t(all ? 'table.titleAll' : 'table.title')}</CardTitle>
        <span className="type-caption text-muted-foreground">
          {data.scopedUser ? `${t('table.branchesOnly')} · ` : ''}
          {t('table.note')}
        </span>
      </div>
      <WeekTable rows={rows} commission={data.commission} />
      <WeekList rows={rows} />
      <Separator />
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <span className="type-caption text-muted-foreground">{all ? t('foot.showingAll', { count: rows.length, total: data.allWeeks.total }) : t('foot.showing')}</span>
        <div className="flex flex-wrap items-center gap-3">
          {all && <Pager variant="default" page={data.allWeeks.page} pageCount={data.allWeeks.pages} getHref={(p) => `/finance?all=1&page=${p}`} linkAs={Link} className="mx-0 w-auto" />}
          <Button variant="outline" size="sm" asChild data-tour="settle-all">
            <Link href={all ? '/finance' : '/finance?all=1'}>{t(all ? 'foot.recent' : 'foot.all')}</Link>
          </Button>
        </div>
      </div>
    </Card>
  )
}

/** data: settlementsTab() · methods: org.paymentMethods · all: «كل التسويات» mode. */
export function SettlementsView({ data, methods, all = false }) {
  const showBank = data.orgWide !== false && data.bank !== undefined
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Stats kpis={data.kpis} />
      {/* Q4: a branch-scoped admin (orgWide false) sees no whole-hospital bank → the card is left out. */}
      <div className={cn('grid gap-4', showBank && 'lg:grid-cols-2')}>
        {showBank && <BankCard bank={data.bank} note={data.bankNote} />}
        <CollectCard methods={methods} />
      </div>
      <WeeksCard data={data} all={all} />
    </div>
  )
}
