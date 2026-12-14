import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from '@/i18n/navigation'
import { getSession } from '@/lib/server/session'
import { access } from '@/lib/domain/roles'
import { SettingsNav } from './settings-nav'
import { ModuleLoadingView } from '../module-page'
import { SETTINGS_SECTIONS } from './sections'

/**
 * Server: a Settings section the role can't view (sections.js `view`) goes back to /settings (facility).
 * cacheComponents: the session read sits in this segment's own Suspense (instant navigation).
 */
export function SectionGate({ section, params, children }) {
  return (
    <Suspense fallback={<ModuleLoadingView />}>
      <CheckSection section={section} params={params}>
        {children}
      </CheckSection>
    </Suspense>
  )
}

async function CheckSection({ section, params, children }) {
  const spec = SETTINGS_SECTIONS.find((s) => s.key === section)
  if (spec?.view) {
    await connection()
    const [{ locale }, s] = await Promise.all([params, getSession()])
    if (access(s.role, spec.view) === 'none') redirect({ href: '/settings', locale })
  }
  return children
}

/** The side nav filtered by the session role; while the session loads it shows every section. */
export function RoleSettingsNav({ className }) {
  return (
    <Suspense fallback={<SettingsNav className={className} />}>
      <NavForRole className={className} />
    </Suspense>
  )
}

async function NavForRole({ className }) {
  await connection()
  const s = await getSession()
  return <SettingsNav role={s.role ?? null} className={className} />
}
