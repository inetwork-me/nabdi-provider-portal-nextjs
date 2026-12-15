// Settings «بيانات المنشأة» sections (WAVE1_MAP §2.8, C 2002:4): side nav card (248) at ≥1024, «القسم» Select below.
// The crumb is «الرئيسية › بيانات المنشأة» on every section (the section name is NOT in it); the Permissions sub-page
// adds «› الصلاحيات». Each section starts with an in-content Section head: title + description + section actions.
// Action specs as in routes.js (label = key in the `settings` namespace).
// `view` = the roles.js flow a role needs (any access) to see the section at all: users, contract, bank and channels
// hold staff emails, commission and the IBAN, so they leave the nav and their URL goes back to /settings.
// Facility, branches, clinics and own notification prefs stay readable for every role.

export const SETTINGS_SECTIONS = [
  { key: 'facility', href: '/settings', icon: 'hospital' },
  { key: 'branches', href: '/settings/branches', icon: 'location', actions: { primary: { label: 'actions.addBranch', flow: 'facility' } } },
  { key: 'clinics', href: '/settings/clinics', icon: 'health', actions: { primary: { label: 'actions.addClinic', flow: 'facility' } } },
  {
    key: 'users',
    href: '/settings/users',
    view: 'users-permissions',
    icon: 'profile-2-user',
    actions: {
      secondary: { label: 'actions.permissions', icon: 'shield-tick', href: '/settings/users/permissions', flow: 'users-permissions' },
      primary: { label: 'actions.inviteUser', icon: 'user-add', flow: 'users-permissions' },
    },
  },
  {
    key: 'contract',
    href: '/settings/contract',
    view: 'contract-bank',
    icon: 'document-text',
    // Map §8.1-8: «حمّل العقد» is drawn Outline (secondary) → the print view (Q36).
    actions: { secondary: { label: 'actions.downloadContract', icon: 'document-download', flow: 'contract-bank', need: 'any' } },
  },
  { key: 'bank', href: '/settings/bank', icon: 'wallet-money', view: 'contract-bank' },
  { key: 'notifications', href: '/settings/notifications', icon: 'notification' },
  { key: 'channels', href: '/settings/channels', icon: 'calendar-1', view: 'booking-channels' },
]

/** The Permissions sub-page head (not in the side nav; «المستخدمون والصلاحيات» stays active). */
export const PERMISSIONS_HEAD = {
  key: 'permissions',
  nav: 'users',
  actions: {
    secondary: { label: 'actions.resetDefault', flow: 'users-permissions' },
    primary: { label: 'actions.save', flow: 'users-permissions' },
  },
}

/** pathname → the active nav key. */
export function activeSection(pathname) {
  if (pathname?.startsWith('/settings/users')) return 'users'
  const s = SETTINGS_SECTIONS.find((x) => x.href !== '/settings' && pathname?.startsWith(x.href))
  return s?.key ?? 'facility'
}

/** Sections this role may open (no role yet = all, the loading fallback). */
export function visibleSections(role, access) {
  if (role === undefined) return SETTINGS_SECTIONS
  return SETTINGS_SECTIONS.filter((s) => !s.view || access(role, s.view) !== 'none')
}
