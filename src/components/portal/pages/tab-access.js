// Role gating shared by the client page tops and the server pages (no 'use client': server pages call it to redirect
// routes of tabs the role can't open). spec = a routes.js action or tab ({ flow?, need? }).
import { access } from '@/lib/domain/roles'
import { MODULES } from './routes'

/** Role check for one action / tab spec. role undefined (no session yet) = not gated. */
export function allowed(role, spec) {
  if (role === undefined || !spec?.flow) return true
  const a = access(role, spec.flow)
  return spec.need === 'any' ? a !== 'none' : a === 'full'
}

/** The module's tabs the role can open (a tab without `flow` always shows). */
export function tabsFor(mod, role) {
  return (mod?.tabs ?? []).filter((tab) => allowed(role, tab))
}

/** Can `role` open the `tab` of `moduleKey`? */
export function canOpenTab(role, moduleKey, tab) {
  return tabsFor(MODULES[moduleKey], role).some((x) => x.value === tab)
}
