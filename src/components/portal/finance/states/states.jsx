'use client'

// Finance states (Settlements tab: Loading AR 2010:5726 / EN 2011:15323 · Empty 2010:6349 / 2011:16104 · Error
// 2010:6749 / 2011:16735; map §2.1). The page top stays in every state (crumbs, tabs, «حمّل كشف»).
// Loading: DS Skeletons in the real layout — the stat bars follow the text start (fixes the drawn wrong-side bars).
// Empty: DS Empty in one card (empty-wallet, «لسا ما عندك تسويات», «شوف الفواتير» → Invoices). Error: the module Error
// card (Contact support · Try again; EN primary last). Settlement detail and Statements get their own skeletons.
// Dev only: `?state=loading|empty|error` on the Settlements / Statements tabs shows a designed state.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link, usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { PageStack } from '@/components/portal/pages/module-page'
import { ModuleError, StateSkeleton } from '@/components/portal/pages/states'
import { FinanceTop } from '../top/finance-top'
import { SettlementDetailTop } from '../settlements/detail-top'

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex min-w-0 flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

function StatsSk() {
  return (
    <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="min-h-[146px] items-start gap-3 md:p-5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="mt-auto h-3 w-40" />
        </Card>
      ))}
    </div>
  )
}

function InfoSk() {
  return (
    <Card className="gap-4">
      <Skeleton className="h-5 w-32" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="h-3.5 w-36" />
        </div>
      ))}
      <Skeleton className="h-3 w-3/4" />
    </Card>
  )
}

function TableSk({ rows = 5, cols = 8, className }) {
  return (
    <Card className={cn('gap-0 overflow-hidden p-0 md:p-0', className)}>
      <div className="flex items-center justify-between px-6 py-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-32" />
      </div>
      <div className="flex h-10 items-center gap-6 bg-muted px-6">
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} className={cn('h-3', c === 0 ? 'w-28' : 'w-14', c > 2 && 'max-lg:hidden')} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[67px] items-center gap-6 border-t border-border px-6">
          <div className="flex w-40 flex-col gap-2">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="flex flex-1 items-center gap-6">
            {Array.from({ length: cols - 2 }, (_, c) => (
              <Skeleton key={c} className={cn('h-3.5 flex-1', c > 1 && 'max-lg:hidden')} />
            ))}
          </div>
          <Skeleton className="size-8 rounded-md" />
        </div>
      ))}
    </Card>
  )
}

export function SettlementsSkeleton() {
  return (
    <Status>
      <StatsSk />
      <div className="grid gap-4 lg:grid-cols-2">
        <InfoSk />
        <InfoSk />
      </div>
      <TableSk rows={5} />
    </Status>
  )
}

export function SettlementDetailSkeleton() {
  return (
    <Status>
      <StatsSk />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <TableSk rows={8} cols={6} className="min-w-0 flex-1 max-lg:order-last" />
        <div className="flex flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <InfoSk />
          <InfoSk />
        </div>
      </div>
    </Status>
  )
}

export function StatementsSkeleton() {
  return (
    <Status>
      <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Card key={i} className="min-h-[217px] gap-3">
            <div className="flex items-start justify-between">
              <Skeleton className="size-10 rounded-lg" />
              <Skeleton className="h-5 w-12 rounded-full" />
            </div>
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-48" />
            <Skeleton className="mt-auto h-8 w-20" />
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <Card key={i} className="gap-4">
            <Skeleton className="h-5 w-44" />
            {Array.from({ length: 4 }, (_, r) => (
              <div key={r} className="flex flex-col gap-2">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </Card>
        ))}
      </div>
    </Status>
  )
}

/** Settlements Empty (2010:6349): empty-wallet + «شوف الفواتير» → Invoices. */
export function SettlementsEmpty() {
  const t = useTranslations('finance.empty')
  return (
    <Card className="items-center py-16">
      <Empty
        icon="empty-wallet"
        title={t('title')}
        description={t('body')}
        className="max-w-[520px]"
        action={
          <Button asChild>
            <Link href="/finance/invoices">{t('action')}</Link>
          </Button>
        }
      />
    </Card>
  )
}

const kindOf = (path) =>
  path === '/finance' ? 'settlements' : path === '/finance/statements' ? 'statements' : /^\/finance\/settlements\/[^/]+$/.test(path) ? 'detail' : 'other'

function TopFor({ kind }) {
  return kind === 'detail' ? <SettlementDetailTop /> : <FinanceTop />
}
function BodyFor({ kind }) {
  if (kind === 'settlements') return <SettlementsSkeleton />
  if (kind === 'statements') return <StatementsSkeleton />
  if (kind === 'detail') return <SettlementDetailSkeleton />
  return <StateSkeleton kind="finance" />
}

/** loading.jsx of /finance (and the layout's fallback): the route's top + its skeleton. */
export function FinanceLoading() {
  const kind = kindOf(usePathname())
  return (
    <PageStack>
      <TopFor kind={kind} />
      <BodyFor kind={kind} />
    </PageStack>
  )
}

/** error.jsx of /finance: the route's top + the module Error card (retry = the boundary's retry). */
export function FinanceError({ retry }) {
  const kind = kindOf(usePathname())
  return (
    <PageStack>
      <TopFor kind={kind} />
      <ModuleError moduleKey="finance" onRetry={() => retry?.()} />
    </PageStack>
  )
}

function DevSwitch({ kind, children }) {
  const state = useSearchParams().get('state')
  if (state === 'loading')
    return (
      <>
        <FinanceTop />
        {kind === 'statements' ? <StatementsSkeleton /> : <SettlementsSkeleton />}
      </>
    )
  if (state === 'empty' && kind === 'settlements')
    return (
      <>
        <FinanceTop />
        <SettlementsEmpty />
      </>
    )
  if (state === 'error') throw new Error(`[dev] finance ${kind} error state`)
  return children
}

/** Dev only: `?state=` shows a designed state instead of the body. kind: 'settlements' | 'statements'. */
export function FinanceDevState({ kind, children }) {
  if (process.env.NODE_ENV === 'production') return children
  return (
    <React.Suspense fallback={children}>
      <DevSwitch kind={kind}>{children}</DevSwitch>
    </React.Suspense>
  )
}
