'use client'

// Dashboard Loading (59:5749: 4 KPI skeleton cards, then 2 rows × 2 cards). Error = (dashboard)/error.jsx.
import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PageStack } from '../module-page'
import { PagePlaceholder, StateSkeleton } from '../states'
import { DashboardCrumbs } from './dashboard-top'

export function DashboardPlaceholder() {
  const t = useTranslations('common')
  return <PagePlaceholder icon="category" title={t('home')} />
}

/** Before the session arrives: the crumb + the skeleton (the greeting needs the user and branch). */
export function DashboardLoading() {
  return (
    <PageStack>
      <DashboardCrumbs />
      <StateSkeleton kind="dashboard" />
    </PageStack>
  )
}

/**
 * Body wrapper (page.jsx passes Home or Empty as children). Dev only: `?state=loading|error` shows the designed states
 * (`?state=empty` is decided on the server: dashboardFor(s, { forceEmpty })).
 */
export function DashboardBody({ children }) {
  return (
    <Suspense fallback={children ?? <DashboardPlaceholder />}>
      <DevBody>{children}</DevBody>
    </Suspense>
  )
}

function DevBody({ children }) {
  const state = useSearchParams().get('state')
  if (process.env.NODE_ENV !== 'production' && state === 'loading') return <StateSkeleton kind="dashboard" />
  if (process.env.NODE_ENV !== 'production' && state === 'error') throw new Error('[dev] dashboard error state')
  return children ?? <DashboardPlaceholder />
}
