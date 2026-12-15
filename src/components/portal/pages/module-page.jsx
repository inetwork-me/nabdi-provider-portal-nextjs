'use client'

// Wave 1 page skeleton: the compact page top (routes.js) + a DS placeholder body. Real content arrives per module wave.
// Loading / Error views keep the same top (WAVE1_MAP §3: crumbs, tabs row and page actions stay in every state).
// Dev only: `?state=empty|loading|error` shows the module's designed state (no UI for it), so they can be reviewed
// before the module data exists.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname } from '@/i18n/navigation'
import { RouteTop, useRouteTop } from './route-top'
import { MODULES, matchRoute } from './routes'
import { ModuleEmpty, ModuleError, PagePlaceholder, StateSkeleton } from './states'

/** Page column: top, then the body; 24 between them (Tabs row → content in the frames). */
export function PageStack({ children }) {
  return <div className="flex min-w-0 flex-col gap-6 max-md:gap-4">{children}</div>
}

function useModuleKey() {
  const m = matchRoute(usePathname())
  return m?.route.module ?? null
}

function DevState({ moduleKey, fallback }) {
  const state = useSearchParams().get('state')
  const mod = MODULES[moduleKey]
  if (process.env.NODE_ENV === 'production' || !state) return fallback
  if (state === 'loading') return <StateSkeleton kind={mod.skeleton} />
  if (state === 'empty' && mod.empty) return <ModuleEmpty moduleKey={moduleKey} />
  if (state === 'error') throw new Error(`[dev] ${moduleKey} error state`)
  return fallback
}

/** Placeholder title: the tab name on tab routes, else the page name (last crumb). */
function usePlaceholderTitle(top, crumbLabel) {
  const t = useTranslations()
  if (!top) return crumbLabel
  const { route, module: mod, crumbs } = top
  if (route.tab && mod.tabs) {
    const tab = mod.tabs.find((x) => x.value === route.tab)
    if (tab) return t(`${mod.ns}.${tab.label}`)
  }
  return crumbs[crumbs.length - 1]?.label
}

/**
 * crumbLabel: the record name for a detail page (replaces the URL id in the last crumb).
 * before: in-content blocks between the top and the body (e.g. the Settings Section head).
 * placeholderTitle: overrides the placeholder's title (default: tab name or page name).
 */
export function ModulePage({ crumbLabel, before, placeholderTitle }) {
  const moduleKey = useModuleKey()
  const top = useRouteTop({ crumbLabel })
  const title = usePlaceholderTitle(top, crumbLabel)
  const mod = MODULES[moduleKey]
  const placeholder = <PagePlaceholder icon={mod?.icon} title={placeholderTitle ?? title} />
  return (
    <PageStack>
      <RouteTop crumbLabel={crumbLabel} />
      {before}
      {mod ? (
        <React.Suspense fallback={placeholder}>
          <DevState moduleKey={moduleKey} fallback={placeholder} />
        </React.Suspense>
      ) : (
        placeholder
      )}
    </PageStack>
  )
}

/** loading.jsx body: same top + the module's skeleton. */
export function ModuleLoadingView() {
  const moduleKey = useModuleKey()
  const mod = MODULES[moduleKey]
  return (
    <PageStack>
      <RouteTop primaryOnly={Boolean(mod?.statesPrimaryOnly)} />
      <StateSkeleton kind={mod?.skeleton} />
    </PageStack>
  )
}

/** error.jsx body: same top + the module's Error card; retry = the error boundary's retry(). */
export function ModuleErrorView({ retry }) {
  const moduleKey = useModuleKey()
  const mod = MODULES[moduleKey]
  return (
    <PageStack>
      <RouteTop primaryOnly={Boolean(mod?.statesPrimaryOnly)} />
      {mod && <ModuleError moduleKey={moduleKey} onRetry={() => retry?.()} />}
    </PageStack>
  )
}
