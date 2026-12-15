'use client'

// Section frame for builder B's Settings sections (Contract, Bank, Notification settings, Booking channels):
// - SectionHead: the in-content head (title Heading 4 + description + section actions at the end), as drawn on every
//   Settings section (C 2002:4). `actions` is a node (the Contract download button, the Notifications scope toggle).
// - SectionSkeleton: the Loading body in each section's real layout (WAVE6_MAP §5: build from the real layout).
// - SectionDevState: dev only, `?state=loading|error` shows the designed state (Waves 2–5 pattern).
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { IconTile } from '@/components/portal/icon-tile'

export function SectionHead({ section, actions }) {
  const t = useTranslations('settings')
  return (
    <div data-slot="section-head" className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <h1 className="type-h4 text-foreground">{t(`heads.${section}.title`)}</h1>
        {t.has(`heads.${section}.description`) && <p className="type-body-sm text-muted-foreground">{t(`heads.${section}.description`)}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

function CardSk({ rows = 4, className }) {
  return (
    <Card className={cn('gap-4', className)}>
      <Skeleton className="h-5 w-32" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-3.5 w-32" />
        </div>
      ))}
    </Card>
  )
}

function RowsSk({ rows = 5, cols = 0 }) {
  return (
    <Card className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex h-10 items-center gap-6 bg-muted px-4">
        <Skeleton className="h-3 w-24" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex min-h-14 items-center gap-4 border-t border-border px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          {Array.from({ length: cols || 1 }, (_, c) => (
            <Skeleton key={c} className="h-4 w-7 rounded-full" />
          ))}
        </div>
      ))}
    </Card>
  )
}

const LAYOUTS = {
  contract: () => (
    <>
      <div className="grid gap-4 xl:grid-cols-2">
        <CardSk rows={5} />
        <CardSk rows={3} />
      </div>
      <RowsSk rows={5} />
    </>
  ),
  bank: () => (
    <div className="grid gap-4 xl:grid-cols-2">
      <CardSk rows={6} />
      <RowsSk rows={6} />
    </div>
  ),
  notifications: () => (
    <>
      <RowsSk rows={6} cols={4} />
      <div className="grid gap-4 xl:grid-cols-2">
        <CardSk rows={2} />
        <CardSk rows={3} />
      </div>
    </>
  ),
  channels: () => (
    <>
      <div className="grid gap-4 xl:grid-cols-3">
        <CardSk rows={3} />
        <CardSk rows={3} />
        <CardSk rows={3} />
      </div>
      <RowsSk rows={3} cols={3} />
    </>
  ),
}

export function SectionSkeleton({ section }) {
  const t = useTranslations('common.states')
  const Body = LAYOUTS[section] ?? LAYOUTS.contract
  return (
    <div role="status" aria-busy="true" className="flex min-w-0 flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      <Body />
    </div>
  )
}

function DevSwitch({ section, children }) {
  const state = useSearchParams().get('state')
  if (state === 'loading') return <SectionSkeleton section={section} />
  if (state === 'error') throw new Error(`[dev] settings ${section} error state`)
  return children
}

/** Dev only: `?state=loading|error` replaces the body (the head stays). */
export function SectionDevState({ section, children }) {
  if (process.env.NODE_ENV === 'production') return children
  return (
    <React.Suspense fallback={children}>
      <DevSwitch section={section}>{children}</DevSwitch>
    </React.Suspense>
  )
}

/**
 * Card head for these sections: optional icon tile · title (Title) + badge · description · actions at the end.
 * (The shared SettingsCard head adds px-6 inside the Card's own padding, so these cards build the head here.)
 */
export function CardHead({ icon, title, badge, description, actions, className }) {
  return (
    <div className={cn('flex items-start gap-3', className)}>
      {icon && <IconTile icon={icon} />}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 self-center">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="type-title text-foreground">{title}</h2>
          {badge}
        </div>
        {description && <p className="type-body-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2 self-center">{actions}</div>}
    </div>
  )
}
