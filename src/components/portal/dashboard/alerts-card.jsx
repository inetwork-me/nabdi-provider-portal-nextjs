'use client'

// «يحتاج انتباهك» (Alerts 56:5846 / EN 61:6969; map §2.5, D4). Head + count badge (the rows this role sees). Rows:
// IconTile (tone + icon per kind) · title · sub · chevron (arrow-right-2, mirrored in Arabic) when the row links;
// danger → warning → success, max 5, built on the server from live reads. A row without a link (paused, for roles
// that can't resume) has no chevron and isn't clickable. No rows → «كل شي تمام، ما فيه شي يحتاجك الحين».
// alertsError (one source failed) → the inline card error line under the rows.
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { Separator } from '@/components/ui/separator'
import { IconTile } from '@/components/portal/icon-tile'
import { CardHead, DashCard, useDashFormat } from './card-bits'

function useAlertText() {
  const t = useTranslations('dashboard.alerts')
  const f = useDashFormat()
  return (a, now) => {
    const d = a.data ?? {}
    switch (a.kind) {
      case 'conflict':
        return { title: t('conflict.title', { name: f.pick(d.staff) }), sub: t('conflict.sub', { date: f.day(d.date), branch: f.pick(d.otherBranch) }) }
      case 'paused':
        return {
          title: t('paused.title', { branch: f.pick(d.branch) }),
          sub: d.resumeAt ? t('paused.sub', { date: f.dayShort(d.resumeAt) }) : t('paused.subManual'),
        }
      case 'refund': {
        const days = Math.max(1, Math.ceil((Date.parse(d.dueAt) - Date.parse(now)) / 86400000))
        return {
          title: t('refund.title', { name: f.pick(d.patient) }),
          sub: t('refund.sub', { amount: f.money(d.amountHalalas), service: f.pick(d.service), days }),
        }
      }
      case 'reviews':
        return { title: t('reviews.title', { count: d.count }), sub: d.nearestHours != null ? t('reviews.sub', { hours: d.nearestHours }) : null }
      case 'service': {
        const price = d.kind === 'price'
        return {
          title: t(price ? 'service.titlePrice' : 'service.title'),
          sub: t(price ? 'service.subPrice' : 'service.sub', { service: f.pick(d.service), price: f.money(d.priceHalalas) }),
        }
      }
      default:
        return { title: a.kind, sub: null }
    }
  }
}

function AlertRow({ alert, now }) {
  const text = useAlertText()(alert, now)
  const body = (
    <>
      <IconTile icon={alert.icon} tone={alert.tone} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="type-label-sm text-foreground">{text.title}</span>
        {text.sub && <span className="type-caption text-muted-foreground">{text.sub}</span>}
      </span>
      {alert.href && <Icon name="arrow-right-2" size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />}
    </>
  )
  const cls = 'flex min-h-11 items-center gap-3 rounded-md py-3'
  return alert.href ? (
    <Link href={alert.href} data-kind={alert.kind} className={`${cls} outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring`}>
      {body}
    </Link>
  ) : (
    <div data-kind={alert.kind} className={cls}>
      {body}
    </div>
  )
}

export function AlertsCard({ alerts, alertsError, now, className }) {
  const t = useTranslations('dashboard.alerts')
  const te = useTranslations('dashboard.cardError')
  return (
    <DashCard data-slot="dashboard-alerts" aria-labelledby="dash-alerts" className={className}>
      <CardHead id="dash-alerts" title={t('title')} end={alerts.length > 0 && <Badge variant="secondary">{alerts.length}</Badge>} />
      {alerts.length ? (
        <ul className="flex flex-col">
          {alerts.map((a, i) => (
            <li key={`${a.kind}-${i}`}>
              <Separator />
              <AlertRow alert={a} now={now} />
            </li>
          ))}
        </ul>
      ) : (
        !alertsError && <Empty icon="tick-circle" title={t('empty')} className="flex-1 justify-center" />
      )}
      {alertsError && (
        <p role="alert" className="flex items-center gap-2 type-caption text-destructive">
          <Icon name="danger" size={16} aria-hidden="true" />
          {te('title')}
        </p>
      )}
    </DashCard>
  )
}
