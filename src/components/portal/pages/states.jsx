'use client'

// Empty · Loading · Error states per module (WAVE1_MAP §3), DS parts only (Card + Empty + Skeleton + Button).
// Common pattern: one centred Card, a 48 round icon circle (primary-soft; Error = destructive-soft + danger), Title,
// Body sm muted, then the action(s). Error buttons: «جرّب مرة ثانية» (refresh, primary, rightmost in AR) +
// «كلّم الدعم» (headphone, outline → the Support dialog, Q39). Bookings Error = one outline «جرّب مرة ثانية» (FIGMA).
// The page top (crumbs, tabs row, actions) stays above every state: the caller renders <RouteTop> first.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SupportButton } from '@/components/portal/help/support-button'
import { usePageContext } from './page-context'
import { allowed } from './route-top'
import { MODULES, moduleOfHref } from './routes'

function StateCard({ children, className }) {
  return <Card className={cn('items-center justify-center py-10 md:py-12', className)}>{children}</Card>
}

/** Wave 1 body: the page has no content yet (it arrives with its module wave). */
export function PagePlaceholder({ icon, title }) {
  const t = useTranslations('common')
  return (
    <StateCard>
      <Empty icon={icon} title={title} description={t('comingSoon')} />
    </StateCard>
  )
}

/** The designed Empty state of a module (§3). */
/** className: on the Empty block (e.g. a wider body so the drawn one-line description fits). */
export function ModuleEmpty({ moduleKey, className }) {
  const mod = MODULES[moduleKey]
  const t = useTranslations(mod.ns)
  const tc = useTranslations('common')
  const { role, hiddenModules = [] } = usePageContext()
  const spec = mod.empty
  const label = t('empty.action')
  const ok = allowed(role, spec) && !(spec.href && hiddenModules.includes(moduleOfHref(spec.href)))
  let action
  if (!ok) {
    action = (
      <SimpleTooltip label={tc('errors.forbidden')}>
        <span tabIndex={0} role="button" aria-disabled="true" aria-label={label} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Button disabled tabIndex={-1}>
            {label}
          </Button>
        </span>
      </SimpleTooltip>
    )
  } else if (spec.href) {
    action = (
      <Button asChild>
        <Link href={spec.href}>{label}</Link>
      </Button>
    )
  } else {
    action = <Button onClick={() => notify.info(tc('comingSoon'))}>{label}</Button>
  }
  return (
    <StateCard>
      <Empty icon={spec.icon} title={t('empty.title')} description={t('empty.body')} action={action} className={className} />
    </StateCard>
  )
}

/** The designed Error state (§3) with the destructive-soft circle. onRetry = error.jsx `retry`. */
export function ModuleError({ moduleKey, onRetry }) {
  const mod = MODULES[moduleKey]
  return <ErrorWithIcon ns={mod.ns} retryOnly={mod.errorRetryOnly} onRetry={onRetry} />
}

/** The Help topic a module's «كلّم الدعم» presets in the Support dialog (Q39); other modules leave it empty. */
const SUPPORT_TOPIC = { bookings: 'bookings', schedule: 'schedule', services: 'services', homeCare: 'homeCare', finance: 'finance', settings: 'settings' }
// Error blocks drawn wider than the 360 Empty column: Dashboard 59:6790 / EN 61:10529 has the body on one line.
const WIDE_ERROR = new Set(['dashboard'])

/** ns = the module namespace (or 'dashboard'); retryOnly = Bookings (one outline Try again). */
export function ErrorWithIcon({ ns, retryOnly = false, onRetry }) {
  const t = useTranslations(ns)
  const tc = useTranslations('common.states')
  return (
    <StateCard>
      <div data-slot="empty" role="alert" className={cn('mx-auto flex w-full flex-col items-center gap-3 px-6 py-8 text-center', WIDE_ERROR.has(ns) ? 'max-w-[960px]' : 'max-w-[360px]')}>
        <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-destructive-soft p-3 text-destructive">
          <Icon name="danger" size={24} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="type-title text-foreground">{t('error.title')}</div>
          <div className="type-body-sm text-balance text-muted-foreground">{t('error.body')}</div>
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          {retryOnly ? (
            <Button variant="outline" onClick={onRetry}>
              <Icon name="refresh" size={16} />
              {tc('tryAgain')}
            </Button>
          ) : (
            <ActionGroup className="justify-center">
              <SupportButton preset={SUPPORT_TOPIC[ns] ? { topic: SUPPORT_TOPIC[ns] } : undefined} />
              <Button onClick={onRetry}>
                <Icon name="refresh" size={16} />
                {tc('tryAgain')}
              </Button>
            </ActionGroup>
          )}
        </div>
      </div>
    </StateCard>
  )
}

/* ---------- Loading: Skeleton blocks that keep the page layout (§3) ---------- */

function Kpis({ n = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {Array.from({ length: n }, (_, i) => (
        <Card key={i} className="gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

function Rows({ n = 8 }) {
  return (
    <Card className="gap-0 p-0 md:p-0">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0 md:px-6">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <SkeletonLines className="flex-1" />
        </div>
      ))}
    </Card>
  )
}

function Table({ n = 7, cols = 4 }) {
  return (
    <Card className="gap-0 p-0 md:p-0">
      <div className="flex items-center gap-6 border-b border-border bg-muted/50 px-4 py-3 md:px-6">
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex items-center gap-6 border-b border-border px-4 py-4 last:border-b-0 md:px-6">
          {Array.from({ length: cols }, (_, c) => (
            <Skeleton key={c} className={cn('h-3 flex-1', c === 0 && 'flex-[2]')} />
          ))}
        </div>
      ))}
    </Card>
  )
}

function Block({ className, lines = 3 }) {
  return (
    <Card className={cn('gap-3', className)}>
      <Skeleton className="h-4 w-40" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-3', i % 2 ? 'w-2/3' : 'w-full')} />
      ))}
    </Card>
  )
}

function FormCard() {
  return (
    <Card className="gap-5">
      <Skeleton className="h-4 w-40" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    </Card>
  )
}

const SKELETONS = {
  dashboard: () => (
    <>
      <Kpis />
      <div className="grid gap-4 lg:grid-cols-2">
        <Block lines={5} />
        <Block lines={5} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Block lines={5} />
        <Block lines={5} />
      </div>
    </>
  ),
  rows: () => <Rows n={8} />,
  table7: () => <Table n={7} />,
  table8: () => <Table n={8} />,
  homeCare: () => (
    <>
      <Kpis />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Table n={6} />
        <Block lines={6} />
      </div>
    </>
  ),
  finance: () => (
    <>
      <Kpis />
      <div className="grid gap-4 lg:grid-cols-2">
        <Block lines={4} />
        <Block lines={4} />
      </div>
      <Table n={5} />
    </>
  ),
  reviews: () => (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <Block lines={2} />
        <Block lines={2} />
        <Block lines={2} />
      </div>
      {Array.from({ length: 3 }, (_, i) => (
        <Block key={i} lines={3} />
      ))}
    </>
  ),
  settings: () => (
    <>
      <FormCard />
      <FormCard />
      <FormCard />
    </>
  ),
  cards: () => (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: 4 }, (_, i) => (
        <Block key={i} lines={3} />
      ))}
    </div>
  ),
}

/** Loading body for a module (or 'dashboard'). */
export function StateSkeleton({ kind }) {
  const t = useTranslations('common.states')
  const Body = SKELETONS[kind] ?? SKELETONS.cards
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      <Body />
    </div>
  )
}
