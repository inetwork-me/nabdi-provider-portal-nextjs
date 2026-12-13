// Provider Portal navigation (Portal Sidebar 7:5419 / Rail 7:5420, file A; DESIGN_LOG "Sidebar groups + icons").
// The Sidebar and the Rail are built ONLY from this list. Each item has a `module` key so a branch or role can hide it
// (hiddenModules): a hidden module simply isn't rendered and an empty group disappears with it. No flow breaks.
// Labels word for word from Figma: AR 7:3779, EN = the shell frames (13:7524 «Home», «Services & finance», «Settings»;
// the EN master 7:4916 still says "Dashboard"). Branch menu EN says "Al Aziziyah branch", the sidebar line "Aziziyah branch"
// (both as drawn). Logout lives in the user menu, not here.

export const NAV_GROUPS = [
  {
    key: 'daily',
    label: { ar: 'العمل اليومي', en: 'Daily work' },
    items: [
      { module: 'dashboard', href: '/', icon: 'category', label: { ar: 'الرئيسية', en: 'Home' } },
      { module: 'bookings', href: '/bookings', icon: 'calendar-2', label: { ar: 'الحجوزات', en: 'Bookings' } },
      { module: 'schedule', href: '/schedule', icon: 'calendar-tick', label: { ar: 'الجدول والتوفر', en: 'Schedule & availability' } },
      { module: 'home-care', href: '/home-care', icon: 'routing-2', label: { ar: 'الرعاية المنزلية', en: 'Home care' } },
    ],
  },
  {
    key: 'services-money',
    label: { ar: 'الخدمات والمال', en: 'Services & finance' },
    items: [
      { module: 'services', href: '/services', icon: 'tag', label: { ar: 'الخدمات والأسعار', en: 'Services & prices' } },
      { module: 'finance', href: '/finance', icon: 'wallet-money', label: { ar: 'المالية والتسويات', en: 'Finance & settlements' } },
      { module: 'reviews', href: '/reviews', icon: 'star-1', label: { ar: 'التقييمات', en: 'Reviews' } },
    ],
  },
  {
    key: 'system',
    label: { ar: 'النظام', en: 'System' },
    items: [
      { module: 'notifications', href: '/notifications', icon: 'notification', label: { ar: 'الإشعارات', en: 'Notifications' } },
      { module: 'settings', href: '/settings', icon: 'setting-2', label: { ar: 'بيانات المنشأة', en: 'Settings' } },
      { module: 'help', href: '/help', icon: 'message-question', label: { ar: 'المساعدة', en: 'Help' } },
    ],
  },
]

/** Modules that can never be switched off (the shell needs them). */
export const ALWAYS_ON = ['dashboard', 'notifications', 'settings', 'help']

/** Counts drawn in the Figma shell (Badge primary soft). Real counts come from the store in Wave 1. */
export const DEMO_COUNTS = { bookings: 4, 'home-care': 3, reviews: 2, notifications: 5 }

/** Provider + branches + signed-in user as drawn (DESIGN_LOG "Demo identity"). */
export const DEMO_PROVIDER = {
  name: { ar: 'مستشفى طيبة', en: 'Taiba Hospital' },
  initial: { ar: 'ط', en: 'T' },
  branch: { ar: 'فرع العزيزية', en: 'Aziziyah branch' },
}
export const DEMO_BRANCHES = [
  // short = the sidebar line under the provider name (Figma: "Aziziyah branch"; the branch menu says "Al Aziziyah branch").
  { id: 'aziziyah', name: { ar: 'فرع العزيزية', en: 'Al Aziziyah branch' }, short: { ar: 'فرع العزيزية', en: 'Aziziyah branch' }, main: true },
  { id: 'naseem', name: { ar: 'فرع النسيم', en: 'Al Naseem branch' } },
  { id: 'sharaie', name: { ar: 'فرع الشرائع', en: 'Al Sharaie branch' }, paused: true },
]
export const DEMO_USER = {
  initials: { ar: 'سع', en: 'SA' },
  name: { ar: 'سارة العتيبي', en: 'Sarah Al-Otaibi' },
  role: { ar: 'مديرة النظام', en: 'System admin' },
}

/** Groups with hidden modules removed (and empty groups dropped). */
export function visibleGroups(hiddenModules = []) {
  const hidden = new Set(hiddenModules.filter((m) => !ALWAYS_ON.includes(m)))
  return NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !hidden.has(i.module)) })).filter((g) => g.items.length > 0)
}

/** Active when the pathname (locale stripped by next-intl usePathname) is the href or below it. Home is exact. */
export function isActive(pathname, href) {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** The nav item for a pathname (for breadcrumbs). */
export function findNavItem(pathname) {
  for (const g of NAV_GROUPS) for (const i of g.items) if (isActive(pathname, i.href)) return i
  return null
}

/**
 * Sub-route crumbs: a tab that is its own route adds one level («الرئيسية › الحجوزات › الطلبات الجديدة»).
 * Filled per wave from the Figma breadcrumbs. Detail pages with a record name set their own crumbs.
 */
export const SUB_CRUMBS = {}
