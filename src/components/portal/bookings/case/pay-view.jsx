'use client'

// Pay at clinic /bookings/cases/:id/pay (37:20988 / EN 41:23057, 768 37:21398 / 41:23697; code expired 38:20845 /
// 41:24928; WAVE2_MAP §2.9, §3.2, §5.1). No page actions. Main: PaymentCodeCard (10-min code, countdown from the demo
// clock, waiting pill, «رمز جديد» · «اطبع الرمز»; expired → destructive chip, faded QR, «رمز جديد» primary).
// Side (420): «وش بيدفع» lines + total incl. VAT · «دفع كاش؟» → Record-cash dialog · «رجوع للحالة».
// The page polls the server every 5 s («الصفحة تتحدّث لحالها»): when the case turns paid it toasts «دفع المريض» and
// goes back to the case. Development only: a clearly marked card simulates the patient paying (pay-simulate, mada);
// it is not rendered in production (and the action refuses there).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { lineTotal } from '@/lib/domain/bookings'
import { paymentCodeExpiry } from '@/lib/domain/timers'
import { useDemoNow } from '@/hooks/use-demo-now'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageStack } from '@/components/portal/pages/module-page'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { PaymentCodeCard } from '@/components/portal/payment-code-card'
import { RecordCashDialog } from './record-cash-dialog'
import { isDemo } from '@/lib/demo'

const DEV = isDemo()
const POLL_MS = 5000

/** data = payFor(); receivers = cashReceiversFor(); userId = the signed-in user (default «استلمه»). */
export function PayView({ data, serverNow, receivers = [], userId }) {
  const t = useTranslations('bookings')
  const locale = useLocale()
  const router = useRouter()
  const top = useRouteTop({})
  const { run, pending, errorText } = useBookingAction()
  const c = data.case
  const p = data.payment
  const caseHref = `/bookings/cases/${c.id}`
  const gross = c.totals.online.gross
  const [cashOpen, setCashOpen] = React.useState(false)
  const handled = React.useRef(false)

  // No live code yet (or the plan changed since): issue one. Once per mount. A code voided later (the plan was edited
  // in another tab, review B2) is not silently replaced: the page shows «رمز جديد» so staff know the amount changed.
  const needsCode = c.status !== 'paid' && (!p || p.status !== 'pending' || !p.code || p.amountHalalas !== gross)
  // Only what the page opened with: a later void (seen by the 5 s poll) waits for «رمز جديد».
  const autoIssue = React.useRef(needsCode)
  const [issuing, setIssuing] = React.useState(needsCode)
  React.useEffect(() => {
    if (!autoIssue.current) return
    autoIssue.current = false
    run('pay-code-new', { caseId: c.id }, { silent: false }).finally(() => setIssuing(false))
  }, [run, c.id])

  // «دفع المريض» (patient paid through the QR / app): detected by polling, or right after the dev simulation.
  const paidToast = React.useCallback(
    (payment) => {
      if (handled.current) return
      handled.current = true
      notify.success(t('toasts.case.patientPaid'), {
        description: t('toasts.case.patientPaidBody', {
          amount: formatMoney(payment?.amountHalalas ?? gross, locale, { inline: true }),
          method: t(`pay.methods.${payment?.method ?? 'mada'}`),
        }),
      })
      router.push(caseHref)
    },
    [t, locale, gross, router, caseHref],
  )

  React.useEffect(() => {
    if (c.status !== 'paid' || handled.current) return
    if (p?.method !== 'cash') paidToast(p)
    else {
      handled.current = true
      router.replace(caseHref)
    }
  }, [c.status, p, paidToast, router, caseHref])

  React.useEffect(() => {
    if (c.status === 'paid') return undefined
    const id = setInterval(() => router.refresh(), POLL_MS)
    return () => clearInterval(id)
  }, [c.status, router])

  const newCode = () =>
    run('pay-code-new', { caseId: c.id }, { tone: 'info', success: [t('toasts.case.newCode'), t('toasts.case.newCodeBody')] })

  const simulate = async () => {
    const res = await run('pay-simulate', { caseId: c.id, method: 'mada' }, { refresh: false })
    if (res) paidToast(res.payment)
  }

  const recordCash = async ({ amountHalalas, receivedBy }) => {
    try {
      const res = await run('pay-cash', { caseId: c.id, amountHalalas, receivedBy }, { refresh: false, silent: true })
      handled.current = true
      const name = pick(receivers.find((r) => r.id === receivedBy)?.name, locale)
      notify.success(t('toasts.case.cashRecorded'), {
        description: t('toasts.case.cashRecordedBody', { amount: formatMoney(res.payment.amountHalalas, locale, { inline: true }), name }),
      })
      setCashOpen(false)
      router.push(caseHref)
      return { ok: true }
    } catch (e) {
      return { error: e.code }
    }
  }

  const live = p && p.status === 'pending' && p.code && p.amountHalalas === gross
  return (
    <PageStack>
      {top && <PageCrumbs items={top.crumbs} />}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
        {live ? (
          <CodeCard
            key={p.code.token}
            payment={p}
            serverNow={serverNow}
            serverExpired={data.expired}
            onNewCode={newCode}
            labels={{ waiting: t('pay.waiting'), expiredNote: t('pay.expiredNote') }}
          />
        ) : issuing || pending || c.status === 'paid' ? (
          <Card className="min-h-[560px] items-center justify-center" aria-busy="true">
            <Icon name="scan" size={48} className="text-muted-foreground" />
          </Card>
        ) : (
          <Card className="min-h-[560px] items-center justify-center gap-4 text-center" data-pay-state="void">
            <Icon name="scan" size={48} className="text-muted-foreground" />
            <div className="flex max-w-sm flex-col gap-1">
              <h2 className="type-title text-foreground">{t('pay.voided.title')}</h2>
              <p className="type-body-sm text-muted-foreground">{t('pay.voided.body')}</p>
            </div>
            <Button data-tour="pay-newcode" onClick={newCode} loading={pending}>
              <Icon name="refresh-2" />
              {t('pay.voided.newCode')}
            </Button>
          </Card>
        )}

        <div className="flex flex-col gap-6">
          <Card className="gap-4">
            <h2 className="type-title text-foreground">{t('pay.summary.title')}</h2>
            <dl className="flex flex-col gap-3">
              {c.lines.map((l) => (
                <div key={l.id} className="flex items-baseline justify-between gap-4">
                  <dt className="type-body-sm text-muted-foreground">
                    {t('pay.summary.line', { name: pick(l.name, locale), qty: l.qty })}
                  </dt>
                  <dd className="type-label tabular-nums text-foreground">
                    <bdi>{formatMoney(lineTotal(l), locale)}</bdi>
                  </dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
                <dt className="type-label text-foreground">{t('pay.summary.total')}</dt>
                <dd className="type-h4 tabular-nums text-foreground">
                  <bdi>{formatMoney(gross, locale)}</bdi>
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="type-title text-foreground">{t('pay.cash.title')}</h2>
              <p className="type-body-sm text-muted-foreground">{t('pay.cash.body')}</p>
            </div>
            <Button data-tour="pay-cash" variant="outline" size="sm" className="w-full" onClick={() => setCashOpen(true)} disabled={c.status === 'paid'}>
              <Icon name="money" />
              {t('pay.cash.button')}
            </Button>
          </Card>

          <Button variant="outline" className="self-start lg:w-full" asChild>
            <Link href={caseHref}>
              <Icon name="arrow-left-2" />
              {t('pay.back')}
            </Link>
          </Button>

          {DEV && (
            <Card className="gap-3 border-dashed shadow-none" data-dev-only="true" role="group" aria-label={t('pay.dev.title')}>
              <div className="flex flex-col gap-1">
                <h2 className="type-label-sm text-muted-foreground">{t('pay.dev.title')}</h2>
                <p className="type-caption text-muted-foreground">{t('pay.dev.body')}</p>
              </div>
              <Button variant="outline" size="sm" onClick={simulate} disabled={!live || pending} data-dev-simulate="true" data-tour="pay-simulate">
                <Icon name="tick-circle" />
                {t('pay.dev.simulate')}
              </Button>
            </Card>
          )}
        </div>
      </div>

      <RecordCashDialog
        open={cashOpen}
        onOpenChange={setCashOpen}
        caseId={c.id}
        patientName={pick(c.patient?.name, locale)}
        totalHalalas={gross}
        commissionHalalas={c.totals.clinic.commission}
        receivers={receivers}
        defaultReceiver={receivers.some((r) => r.id === userId) ? userId : receivers[0]?.id}
        onConfirm={recordCash}
        pending={pending}
        errorText={errorText}
      />
    </PageStack>
  )
}

/** Keyed by the code token: a new code remounts it, so the demo clock restarts from the server's now. */
function CodeCard({ payment, serverNow, serverExpired, onNewCode, labels }) {
  const now = useDemoNow(serverNow)
  const expiresAt = paymentCodeExpiry(payment.code.issuedAt)
  const expired = serverExpired || now.getTime() >= expiresAt
  // Wave 7 tour «pay-at-clinic»: the code card; its «رمز جديد» button lives inside the shared card, so the card
  // also stands in for pay-newcode (engine fallback anchor).
  return (
    <div data-tour="pay-code" data-tour-fallback="pay-newcode" className="flex min-w-0 flex-col">
      <PaymentCodeCard
        code={payment.id}
        url={`https://pay.nabdi.sa/c/${payment.code.token}`}
        amount={payment.amountHalalas}
        expiresAt={expiresAt}
        now={now.getTime()}
        expired={expired}
        onNewCode={onNewCode}
        onPrint={() => window.print()}
        labels={labels}
      />
    </div>
  )
}
