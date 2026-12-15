import { Suspense } from 'react'
import { connection } from 'next/server'
import { redirect } from '@/i18n/navigation'
import { getSession } from '@/lib/server/session'
import { PageContextProvider } from './page-context'

/**
 * Module visibility (brief §6g, WAVE1_MAP §5): a module in session.hiddenModules (switched off for the branch, or no
 * flow for the role) can't be reached — a direct URL goes to the Dashboard. Figma draws no "module off" state.
 * cacheComponents: the session (cookies + store) is read inside <Suspense>; `fallback` = the module's loading state.
 * Also hands the role / hidden modules / closing modules / counts to the page's client parts.
 * Wave 6 review M3: a module switched off for the branch but still «closing down» (open visits / plans left) is not in
 * hiddenModules, so its pages load; `closingModules` lets the page disable its create controls (tooltip `<ns>.closingTip`).
 * v1.1 #10: `closingBranches` ({ [module]: [{ id, name, openVisits }] }) feeds the Home care closing alert
 * (useClosingBranches).
 */
export function ModuleGate({ module, params, fallback = null, children }) {
  return (
    <Suspense fallback={fallback}>
      <Gate module={module} params={params}>
        {children}
      </Gate>
    </Suspense>
  )
}

async function Gate({ module, params, children }) {
  await connection()
  const [{ locale }, s] = await Promise.all([params, getSession()])
  if (s.hiddenModules.includes(module)) redirect({ href: '/', locale })
  return (
    <PageContextProvider value={{ role: s.role, hiddenModules: s.hiddenModules, closingModules: s.closingModules ?? [], closingBranches: s.closingBranches ?? {}, counts: s.counts }}>
      {children}
    </PageContextProvider>
  )
}
