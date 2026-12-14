'use client'

// loading.jsx / error.jsx of /home-care (they also cover the nested tabs that have no own boundary): Daily dispatch and
// Visits get their real-layout skeleton and the page top with Auto-assign disabled; other routes keep the Wave 1 views.
import { usePathname } from '@/i18n/navigation'
import { ModuleErrorView, ModuleLoadingView, PageStack } from '@/components/portal/pages/module-page'
import { ModuleError } from '@/components/portal/pages/states'
import { HomeCareTop } from '../dispatch/home-care-top'
import { DispatchSkeleton, VisitsSkeleton } from './states'

const kindOf = (path) => (path === '/home-care' ? 'dispatch' : path === '/home-care/visits' ? 'visits' : null)

export function HomeCareLoading() {
  const kind = kindOf(usePathname())
  if (!kind) return <ModuleLoadingView />
  return (
    <PageStack>
      <HomeCareTop autoAssign="disabled" />
      {kind === 'visits' ? <VisitsSkeleton /> : <DispatchSkeleton />}
    </PageStack>
  )
}

export function HomeCareError({ retry }) {
  const kind = kindOf(usePathname())
  if (!kind) return <ModuleErrorView retry={retry} />
  return (
    <PageStack>
      <HomeCareTop autoAssign="disabled" />
      <ModuleError moduleKey="home-care" onRetry={() => retry?.()} />
    </PageStack>
  )
}
