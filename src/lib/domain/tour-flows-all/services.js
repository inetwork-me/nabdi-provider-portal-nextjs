// V1.4 every-flow tours · services (ids 300–399). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// Inventory (what exists in the module, and which tour covers it): docs/tours-inventory/services.md.
// edit-service: admin full · coordinator home services only · doctor / accountant «يشوف بس». hide-service: admin, coordinator.

const SEARCH = '[data-slot="filter-bar"] input'
const ROW = '[data-slot="data-table"] a[href*="/services/"]'

export const TOURS = [
  {
    id: 300,
    key: 'find-service',
    module: 'services',
    flow: 'edit-service',
    read: true,
    pages: ['/services'],
    // Filters the catalogue by category and visit type, searches it, then opens «بانتظار المراجعة» from its stat card.
    steps: [
      { key: 'category', route: '/services', target: 'service-category', advanceOn: 'input' },
      { key: 'visit', target: 'service-visit-filter', advanceOn: 'input' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'chips', target: '[data-slot="filter-bar"]', advanceOn: 'manual' },
      { key: 'waiting', target: 'stat-waiting', advanceOn: 'route', path: '/services/pending' },
    ],
  },
  {
    id: 301,
    key: 'service-detail',
    module: 'services',
    flow: 'edit-service',
    read: true,
    pages: ['/services/:id'],
    // Opens the first service of the list: its numbers, price breakdown, who it can be booked with, recent changes.
    steps: [
      { key: 'row', route: '/services', target: ROW, advanceOn: 'click' },
      { key: 'stats', target: 'service-stats', advanceOn: 'manual' },
      { key: 'pricing', target: 'service-pricing', advanceOn: 'manual' },
      { key: 'when', target: 'service-when', advanceOn: 'manual' },
      { key: 'recent', target: 'service-recent', advanceOn: 'manual' },
      { key: 'log', target: 'service-log-link', advanceOn: 'click' },
    ],
  },
  {
    id: 302,
    key: 'detail-edit-price',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services/:id'],
    // Home visits list, so the coordinator (home services only) can do it too: opens the first one, «عدّل الخدمة».
    steps: [
      { key: 'row', route: '/services?visit=home', target: ROW, advanceOn: 'click' },
      { key: 'edit', target: 'page-primary', advanceOn: 'click' },
      { key: 'price', target: 'price-field', advanceOn: 'input', match: '\\d' },
      { key: 'save', target: 'price-save', advanceOn: 'gone' },
      { key: 'recent', target: 'service-recent', advanceOn: 'manual' },
    ],
  },
  {
    id: 303,
    key: 'detail-hide',
    module: 'services',
    flow: 'hide-service',
    pages: ['/services/:id'],
    // From the service page: «اخفِ الخدمة» → confirm, then «رجّعها للمرضى» shows it again.
    steps: [
      { key: 'row', route: '/services?visit=home', target: ROW, advanceOn: 'click' },
      { key: 'hide', target: 'page-secondary', advanceOn: 'click' },
      { key: 'confirm', target: 'hide-confirm', advanceOn: 'gone' },
      { key: 'show', target: 'page-secondary', advanceOn: 'click' },
    ],
  },
  {
    id: 304,
    key: 'withdraw-request',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services/pending'],
    // Withdraws the first request still waiting for Nabdi (a new home service in the seed), then opens the log.
    steps: [
      { key: 'card', route: '/services/pending', target: 'request-card-new', advanceOn: 'manual' },
      { key: 'withdraw', target: 'request-withdraw', advanceOn: 'click' },
      { key: 'confirm', target: 'withdraw-confirm', advanceOn: 'gone' },
      { key: 'log', target: 'tab-log', advanceOn: 'route', path: '/services/log' },
    ],
  },
  {
    id: 305,
    key: 'edit-request',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services/pending'],
    // «عدّل الطلب» on the first waiting new service: change its price and send it again (same request, same reply-by).
    steps: [
      { key: 'card', route: '/services/pending', target: 'request-card-new', advanceOn: 'manual' },
      { key: 'edit', target: 'request-edit', advanceOn: 'click' },
      { key: 'price', target: 'service-price', advanceOn: 'input', match: '\\d' },
      { key: 'send', target: 'service-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 306,
    key: 'resend-declined',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services/pending'],
    // A service Nabdi declined: read the reason, «عدّل وأرسل من جديد», fix the price and send it for review again.
    steps: [
      { key: 'card', route: '/services/pending', target: 'request-card-declined', advanceOn: 'manual' },
      { key: 'resend', target: 'request-resend', advanceOn: 'click' },
      { key: 'price', target: 'service-price', advanceOn: 'input', match: '\\d' },
      { key: 'send', target: 'service-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 307,
    key: 'delete-declined',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services/pending'],
    // «احذفها» on a declined service: it leaves the list for good (the log keeps the record).
    steps: [
      { key: 'card', route: '/services/pending', target: 'request-card-declined', advanceOn: 'manual' },
      { key: 'delete', target: 'request-delete', advanceOn: 'click' },
      { key: 'confirm', target: 'delete-confirm', advanceOn: 'gone' },
      { key: 'log', target: 'tab-log', advanceOn: 'route', path: '/services/log' },
    ],
  },
  {
    id: 308,
    key: 'change-log',
    module: 'services',
    flow: 'edit-service',
    read: true,
    pages: ['/services/log'],
    // Filters the change log by result and period, searches it, opens the service of the first row.
    steps: [
      { key: 'result', route: '/services/log', target: 'log-result', advanceOn: 'input' },
      { key: 'period', target: 'log-period', advanceOn: 'input' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'row', target: ROW, advanceOn: 'click' },
    ],
  },
  {
    id: 309,
    key: 'export-lists',
    module: 'services',
    flow: 'edit-service',
    read: true,
    pages: ['/services', '/services/log'],
    // Downloads the service list and the change log as CSV (same filters as on screen).
    steps: [
      { key: 'list', route: '/services', target: 'page-export', advanceOn: 'click' },
      { key: 'log', target: 'tab-log', advanceOn: 'route', path: '/services/log' },
      { key: 'logExport', target: 'page-export', advanceOn: 'click' },
    ],
  },
  {
    id: 310,
    key: 'add-home-service',
    module: 'services',
    flow: 'edit-service',
    pages: ['/services'],
    // A home-visit service with the kit it needs («العدة المطلوبة»), sent to Nabdi for review.
    steps: [
      { key: 'add', route: '/services', target: 'page-primary', advanceOn: 'click' },
      { key: 'visit', target: '[data-tour="service-visit-type"] [role=radio][value="home"]', advanceOn: 'click' },
      { key: 'kits', target: 'service-kits', advanceOn: 'input' },
      { key: 'name', target: 'service-name', advanceOn: 'input' },
      { key: 'nameOther', target: 'service-name-other', advanceOn: 'input' },
      { key: 'price', target: 'service-price', advanceOn: 'input', match: '\\d' },
      { key: 'branches', target: 'service-branches', advanceOn: 'input' },
      { key: 'send', target: 'service-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 311,
    key: 'service-row-menu',
    module: 'services',
    flow: 'edit-service',
    read: true,
    pages: ['/services'],
    // The row ⋯: «سجل التغييرات» opens the log filtered to that one service.
    steps: [
      { key: 'menu', route: '/services', target: 'service-menu', advanceOn: 'click' },
      { key: 'log', target: 'service-menu-log', advanceOn: 'click' },
      { key: 'chip', target: '[data-slot="filter-bar"]', advanceOn: 'manual' },
    ],
  },
]
