// V1.4 every-flow tours · general (ids 800–899). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// Dashboard, notifications and Help have no tour module of their own: their tours use module 'shell' (never hidden).
// The Dashboard tours name the flow of the card they open (a field user has no Dashboard: `/` sends them to their
// visits). Inventory: docs/tours-inventory/general.md.

// Dashboard cards (data-slot only; links by href).
const AWAITING_ALL = '[data-slot="dashboard-awaiting"] a[href$="/bookings"]'
const TODAY_CALENDAR = '[data-slot="dashboard-today"] a[href*="/bookings/calendar"]'
const HOME_CARE = '[data-slot="dashboard-home-care"] a[data-slot="button"][href$="/home-care"]'
const MONEY_OPEN = '[data-slot="dashboard-money"] a[href$="/finance"]'
const REVIEWS_OPEN = '[data-slot="dashboard-reviews"] a[href*="/reviews"]'
const CHART_REPORT = '[data-slot="chart-card"] a[href$="/finance/statements"]'
const ALERT_ROW = '[data-slot="dashboard-alerts"] a[data-kind]'
// Notifications: a row's title link.
const NOTE_ROW = '[data-slot="notification-row"] a'
// Help: the article sheet (list rows), the Help search field and the top questions' rows.
const SHEET = '[role="dialog"]'
const SHEET_ROW = '[role="dialog"] [data-slot="link-rows"] button'
const HELP_SEARCH = '[data-tour="help-search"] input'
const FAQ_ROW = '[data-tour="help-faq"] [data-slot="link-rows"] button'
// Shell: the sidebar's collapse / the rail's expand buttons, the breadcrumb, the language switch, the header search.
const COLLAPSE = '[data-shell-nav] [data-slot="portal-sidebar"] [data-shell-toggle]'
// Only the rail a collapse left behind on a wide screen (below 1024 the rail is always there, `lg:hidden`, and its
// button opens the menu as an overlay instead).
const EXPAND = '[data-shell-nav] [data-slot="portal-rail"]:not(.lg\\:hidden) [data-shell-toggle]'
const CRUMBS = '[data-slot="breadcrumb"]'
const LANGUAGE = '[data-slot="language-switch"]'
const HEADER_SEARCH = '[data-tour="header-search"] input'
const COMMAND_ITEM = '[cmdk-item]'

export const TOURS = [
  // ── Dashboard «الرئيسية» ──────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 800,
    key: 'dashboard-read',
    module: 'shell',
    flow: 'no-show',
    pages: ['/'],
    // Read only: the greeting, the KPI row and today's appointments, then the calendar.
    steps: [
      { key: 'greeting', route: '/', target: '[data-slot="greeting-row"]', advanceOn: 'manual' },
      { key: 'kpis', target: 'dashboard-kpis', advanceOn: 'manual' },
      { key: 'today', target: '[data-slot="dashboard-today"]', advanceOn: 'manual' },
      { key: 'calendar', target: TODAY_CALENDAR, advanceOn: 'route', path: '/bookings/calendar' },
    ],
  },
  {
    id: 801,
    key: 'dashboard-new-booking',
    module: 'shell',
    flow: 'new-booking',
    pages: ['/'],
    // The «حجز جديد» shortcut on the greeting row opens the booking form (nothing is booked here).
    steps: [
      { key: 'new', route: '/', target: 'greeting-secondary', advanceOn: 'route', path: '/bookings/new' },
      { key: 'form', target: 'booking-patient-list', advanceOn: 'manual' },
    ],
  },
  {
    id: 802,
    key: 'dashboard-check-in',
    module: 'shell',
    flow: 'check-in',
    pages: ['/'],
    // «سجّل حضور مريض» opens the code dialog. The code is the patient's own, so the tour shows the field and goes back.
    steps: [
      { key: 'open', route: '/', target: 'greeting-primary', advanceOn: 'click' },
      { key: 'code', target: 'checkin-code', advanceOn: 'manual' },
      { key: 'back', target: 'checkin-back', advanceOn: 'gone' },
    ],
  },
  {
    id: 803,
    key: 'dashboard-awaiting',
    module: 'shell',
    flow: 'reply-request',
    pages: ['/'],
    // Read only: the requests waiting for a reply (nearest deadline first), then all of them in Bookings.
    steps: [
      { key: 'card', route: '/', target: '[data-slot="dashboard-awaiting"]', advanceOn: 'manual' },
      { key: 'all', target: AWAITING_ALL, advanceOn: 'route', path: '/bookings' },
    ],
  },
  {
    id: 804,
    key: 'dashboard-home-care',
    module: 'shell',
    flow: 'dispatch',
    pages: ['/'],
    // Read only: today's home visits, then dispatch.
    steps: [
      { key: 'card', route: '/', target: '[data-slot="dashboard-home-care"]', advanceOn: 'manual' },
      { key: 'dispatch', target: HOME_CARE, advanceOn: 'route', path: '/home-care' },
    ],
  },
  {
    id: 805,
    key: 'dashboard-money',
    module: 'shell',
    flow: 'settlement',
    pages: ['/'],
    // Read only: this week's money, then the settlements.
    steps: [
      { key: 'card', route: '/', target: '[data-slot="dashboard-money"]', advanceOn: 'manual' },
      { key: 'open', target: MONEY_OPEN, advanceOn: 'route', path: '/finance' },
    ],
  },
  {
    id: 806,
    key: 'dashboard-reviews',
    module: 'shell',
    flow: 'reply-review',
    pages: ['/'],
    // Read only: the rating and the reviews waiting for a reply, then the reviews.
    steps: [
      { key: 'card', route: '/', target: '[data-slot="dashboard-reviews"]', advanceOn: 'manual' },
      { key: 'open', target: REVIEWS_OPEN, advanceOn: 'route', path: '/reviews' },
    ],
  },
  {
    id: 807,
    key: 'dashboard-chart',
    module: 'shell',
    flow: 'reports',
    pages: ['/'],
    // Read only: bookings of the last 7 days by channel, then the channels report.
    steps: [
      { key: 'chart', route: '/', target: '[data-slot="chart-card"]', advanceOn: 'manual' },
      { key: 'report', target: CHART_REPORT, advanceOn: 'route', path: '/finance/statements' },
    ],
  },
  {
    id: 808,
    key: 'dashboard-alerts',
    module: 'shell',
    flow: 'schedule-conflict',
    pages: ['/'],
    // Read only: «يحتاج انتباهك», then the first alert's page (when there is one).
    steps: [
      { key: 'card', route: '/', target: '[data-slot="dashboard-alerts"]', advanceOn: 'manual' },
      { key: 'open', target: ALERT_ROW, advanceOn: 'click', optional: true },
    ],
  },

  // ── Notifications «الإشعارات» ─────────────────────────────────────────────────────────────────────────────────────
  {
    id: 810,
    key: 'notifications-read',
    module: 'shell',
    flow: null,
    pages: ['/notifications'],
    // Unread / All tabs, then one notification opened (that marks it read).
    steps: [
      { key: 'unread', route: '/notifications', target: 'tab-unread', advanceOn: 'click' },
      { key: 'all', target: 'tab-all', advanceOn: 'click' },
      { key: 'row', target: NOTE_ROW, advanceOn: 'click', optional: true },
    ],
  },
  {
    id: 811,
    key: 'notifications-mark-read',
    module: 'shell',
    flow: null,
    pages: ['/notifications'],
    // «علّم الكل مقروء» marks every notification read (hidden when nothing is unread).
    steps: [
      { key: 'list', route: '/notifications', target: '[data-slot="notification-row"]', advanceOn: 'manual' },
      { key: 'mark', target: 'page-primary', advanceOn: 'click', optional: true },
    ],
  },
  {
    id: 812,
    key: 'notifications-settings',
    module: 'shell',
    flow: 'notification-prefs',
    pages: ['/notifications'],
    // «إعدادات الإشعارات» opens what you get and how.
    steps: [
      { key: 'settings', route: '/notifications', target: 'page-secondary', advanceOn: 'route', path: '/settings/notifications' },
      { key: 'prefs', target: 'prefs-contact', advanceOn: 'manual', optional: true },
    ],
  },

  // ── Help «المساعدة» ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 820,
    key: 'help-search',
    module: 'shell',
    flow: null,
    pages: ['/help'],
    // Search the articles (Enter), open a result, then close.
    steps: [
      { key: 'search', route: '/help', target: HELP_SEARCH, advanceOn: 'open', selector: SHEET },
      { key: 'result', target: SHEET_ROW, advanceOn: 'click', optional: true },
      { key: 'close', target: 'article-close', advanceOn: 'click' },
    ],
  },
  {
    id: 821,
    key: 'help-topic',
    module: 'shell',
    flow: null,
    pages: ['/help'],
    // A topic's articles, one article, back to the list, then close.
    steps: [
      { key: 'topic', route: '/help', target: 'help-topic', advanceOn: 'open', selector: SHEET_ROW },
      { key: 'article', target: SHEET_ROW, advanceOn: 'open', selector: '[data-tour="article-back"]' },
      { key: 'back', target: 'article-back', advanceOn: 'open', selector: SHEET_ROW },
      { key: 'close', target: 'article-close', advanceOn: 'click' },
    ],
  },
  {
    id: 822,
    key: 'help-faq',
    module: 'shell',
    flow: null,
    pages: ['/help'],
    // A top question, the «أفادك المقال؟» vote (once per user), then «كلّم الدعم» about it: a ticket is sent.
    steps: [
      { key: 'question', route: '/help', target: FAQ_ROW, advanceOn: 'open', selector: '[data-tour="article-contact"]' },
      { key: 'vote', target: 'article-yes', advanceOn: 'click', optional: true },
      { key: 'contact', target: 'article-contact', advanceOn: 'click' },
      { key: 'text', target: 'support-text', advanceOn: 'input' },
      { key: 'send', target: 'support-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 823,
    key: 'help-ticket',
    module: 'shell',
    flow: null,
    pages: ['/help'],
    // «افتح تذكرة»: topic, branch and the problem, then send. A ticket is sent; it tops «تذاكركم».
    steps: [
      { key: 'contact', route: '/help', target: 'help-contact', advanceOn: 'manual' },
      { key: 'open', target: 'help-ticket', advanceOn: 'click' },
      { key: 'topic', target: 'support-topic', advanceOn: 'input' },
      { key: 'branch', target: 'support-branch', advanceOn: 'manual', optional: true },
      { key: 'text', target: 'support-text', advanceOn: 'input' },
      { key: 'send', target: 'support-submit', advanceOn: 'gone' },
    ],
  },

  // ── App-wide (shell) tours: «جولات عامة» ────────────────────────────────────────────────────────────────────────
  {
    id: 830,
    key: 'shell-nav',
    module: 'shell',
    flow: null,
    shell: true,
    pages: ['/help'],
    // The menu: fold it and open it again (wide screens), move to another page, then the breadcrumb.
    steps: [
      { key: 'nav', route: '/help', target: 'nav', advanceOn: 'manual', placement: 'end' },
      { key: 'collapse', target: COLLAPSE, advanceOn: 'click', optional: true, waitFor: 1500 },
      { key: 'expand', target: EXPAND, advanceOn: 'click', optional: true, waitFor: 1500 },
      { key: 'go', target: 'nav-notifications', advanceOn: 'route', path: '/notifications' },
      { key: 'crumbs', target: CRUMBS, advanceOn: 'manual', optional: true },
    ],
  },
  {
    id: 831,
    key: 'shell-branch',
    module: 'shell',
    flow: null,
    shell: true,
    pages: ['/help'],
    // Which branch you work in: all branches (when you have more than one), then back to the first one.
    steps: [
      { key: 'open', route: '/help', target: 'branch-switcher', advanceOn: 'click' },
      { key: 'all', target: 'branch-all', advanceOn: 'click', optional: true },
      { key: 'reopen', target: 'branch-switcher', advanceOn: 'click' },
      { key: 'pick', target: 'branch-option', advanceOn: 'click' },
    ],
  },
  {
    id: 832,
    key: 'shell-branch-manage',
    module: 'shell',
    flow: 'facility',
    shell: true,
    pages: ['/help'],
    // «إدارة الفروع» from the branch menu opens Settings › Branches.
    steps: [
      { key: 'open', route: '/help', target: 'branch-switcher', advanceOn: 'click' },
      { key: 'manage', target: 'branch-manage', advanceOn: 'route', path: '/settings/branches' },
    ],
  },
  {
    id: 833,
    key: 'shell-language',
    module: 'shell',
    flow: null,
    shell: true,
    pages: ['/help'],
    // Arabic ↔ English and back (the page stays where it is).
    steps: [
      { key: 'switch', route: '/help', target: LANGUAGE, advanceOn: 'click' },
      // A read step between the two switches: the first switch's page must finish loading before the second press.
      { key: 'look', target: 'nav', advanceOn: 'manual', placement: 'end' },
      { key: 'back', target: LANGUAGE, advanceOn: 'click' },
    ],
  },
  {
    id: 834,
    key: 'shell-search',
    module: 'shell',
    flow: null,
    shell: true,
    pages: ['/help'],
    // The header search jumps to a page by name (wide screens; explained below 1024, where it is hidden).
    steps: [
      { key: 'type', route: '/help', target: HEADER_SEARCH, advanceOn: 'open', selector: COMMAND_ITEM },
      { key: 'go', target: COMMAND_ITEM, advanceOn: 'click' },
    ],
  },
  {
    id: 835,
    key: 'shell-account',
    module: 'shell',
    flow: null,
    shell: true,
    pages: ['/help'],
    // The account menu: notification preferences, Help, then «جولة سريعة» and «تسجيل الخروج» (explained, never pressed).
    steps: [
      { key: 'menu', route: '/help', target: 'user-menu', advanceOn: 'click' },
      { key: 'prefs', target: 'user-menu-notificationPrefs', advanceOn: 'route', path: '/settings/notifications' },
      { key: 'menuAgain', target: 'user-menu', advanceOn: 'click' },
      { key: 'help', target: 'user-menu-help', advanceOn: 'route', path: '/help' },
      { key: 'more', target: 'user-menu', advanceOn: 'manual' },
    ],
  },
]
