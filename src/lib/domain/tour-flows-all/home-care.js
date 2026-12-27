// V1.4 every-flow tours · home-care (ids 400–499). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// What each tour covers (and what stays with the core tours 16–21, 33–35, 37): docs/tours-inventory/home-care.md.
//
// Home care has no «يشوف بس» partials in roles.js, so no tour here is `read`. Every role of a tour may walk it at the same
// time on one data set: tours that flip a state (pause / resume, out of service / back in service) press whichever of
// the two the row offers, so they work from either state.

// The Filter Bar's search box (FilterBar takes no data-tour; one Filter Bar per page).
const SEARCH = '[data-slot="filter-bar"] input[type="search"]'
// Steps right after a click that opens another page: the dev server may compile it first.
const PAGE_WAIT = 15000

export const TOURS = [
  // ── Daily dispatch ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 400,
    key: 'auto-assign',
    module: 'home-care',
    flow: 'dispatch',
    pages: ['/home-care'],
    // «وزّع تلقائي» → the preview → «وزّع الكل» (real assignments). With nothing waiting the button is off (tooltip): that
    // step is explained and the dialog steps are skipped.
    steps: [
      { key: 'awaiting', route: '/home-care', target: 'dispatch-awaiting', advanceOn: 'manual' },
      { key: 'open', target: 'page-primary', advanceOn: 'click' },
      { key: 'preview', target: 'auto-assign-preview', advanceOn: 'manual', optional: true, waitFor: 3000 },
      { key: 'confirm', target: 'auto-assign-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'assigned', target: 'dispatch-assigned', advanceOn: 'manual' },
    ],
  },
  {
    id: 401,
    key: 'coverage-gaps',
    module: 'home-care',
    flow: 'vehicle-change',
    pages: ['/home-care'],
    // The «ناقصها تغطية» stat card (vehicle roles) opens Visits filtered on coverage gaps. Read-only.
    steps: [
      { key: 'card', route: '/home-care', target: 'dispatch-gaps', advanceOn: 'route', path: '/home-care/visits?coverage=gaps' },
      { key: 'filter', target: 'visits-coverage', advanceOn: 'manual', waitFor: PAGE_WAIT },
      { key: 'badge', target: 'visit-coverage', advanceOn: 'manual' },
    ],
  },
  {
    id: 402,
    key: 'dispatch-vehicles',
    module: 'home-care',
    flow: 'vehicle-add',
    pages: ['/home-care'],
    // «المركبات اليوم» (vehicle roles) → a vehicle's page. Read-only.
    steps: [
      { key: 'card', route: '/home-care', target: 'dispatch-vehicles', advanceOn: 'manual' },
      { key: 'open', target: '[data-tour="dispatch-vehicles"] a[data-vehicle]', advanceOn: 'click' },
      { key: 'route', target: 'vehicle-route', advanceOn: 'manual', waitFor: PAGE_WAIT },
    ],
  },

  // ── Visits list ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 403,
    key: 'visits-search',
    module: 'home-care',
    flow: 'track-visit',
    pages: ['/home-care/visits'],
    steps: [
      { key: 'search', route: '/home-care/visits', target: SEARCH, advanceOn: 'input' },
      { key: 'results', target: 'visit-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 404,
    key: 'visits-filter',
    module: 'home-care',
    flow: 'track-visit',
    pages: ['/home-care/visits'],
    // Coverage + vehicle filters: vehicle roles only. No practitioner filter for a field user (own visits) or below 1024.
    steps: [
      { key: 'range', route: '/home-care/visits', target: 'visits-range', advanceOn: 'input' },
      { key: 'status', target: 'visits-status', advanceOn: 'input' },
      { key: 'coverage', target: 'visits-coverage', advanceOn: 'input', needs: 'vehicle-change', optional: true, waitFor: 1500 },
      { key: 'vehicle', target: 'visits-vehicle', advanceOn: 'input', needs: 'vehicle-change', optional: true, waitFor: 1500 },
      { key: 'practitioner', target: 'visits-practitioner', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'chips', target: '[data-slot="filter-bar"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 405,
    key: 'visits-export',
    module: 'home-care',
    // «صدّر» is for the roles with full visit access (= the dispatch roles; never the field user).
    flow: 'dispatch',
    pages: ['/home-care/visits'],
    steps: [
      { key: 'range', route: '/home-care/visits', target: 'visits-range', advanceOn: 'input' },
      { key: 'export', target: 'page-export', advanceOn: 'click' },
    ],
  },
  {
    id: 406,
    key: 'visit-link-row',
    module: 'home-care',
    flow: 'track-visit',
    pages: ['/home-care/visits'],
    // Row ⋯ «أرسل رابط التتبع»: sends the link on every channel in the patient's profile at once (real send).
    steps: [
      { key: 'menu', route: '/home-care/visits', target: 'visit-row-menu', advanceOn: 'click' },
      { key: 'link', target: 'hv-link-item', advanceOn: 'click' },
    ],
  },
  {
    id: 407,
    key: 'visit-assign-row',
    module: 'home-care',
    flow: 'dispatch',
    pages: ['/home-care/visits'],
    // A waiting visit assigned from the Visits list (row ⋯ «وزّعها»: the Daily dispatch Assign dialog). Real change.
    steps: [
      { key: 'menu', route: '/home-care/visits?status=awaiting', target: 'visit-row-menu', advanceOn: 'click' },
      { key: 'assign', target: 'hv-assign-item', advanceOn: 'click', optional: true, waitFor: 1500 },
      { key: 'confirm', target: 'assign-confirm', advanceOn: 'gone', optional: true, waitFor: 3000 },
      { key: 'list', target: '[data-slot="filter-bar"]', advanceOn: 'manual' },
    ],
  },

  // ── Visit page ────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 408,
    key: 'visit-contact',
    module: 'home-care',
    // Call / message are for the roles with full visit access (visitDetail rights: can(track-visit)) = the dispatch roles.
    flow: 'dispatch',
    pages: ['/home-care/visits/:id'],
    // «اتصل فيه» (masked bridge call: a toast) and «راسله» (a message in the practitioner app: real send).
    steps: [
      { key: 'open', route: '/home-care/visits', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-practitioner"]' },
      { key: 'call', target: 'visit-call', advanceOn: 'click' },
      { key: 'message', target: 'visit-message', advanceOn: 'click' },
      { key: 'text', target: 'message-text', advanceOn: 'input', optional: true },
      { key: 'send', target: 'message-send', advanceOn: 'gone', optional: true },
    ],
  },
  {
    id: 409,
    key: 'visit-cancel',
    module: 'home-care',
    flow: 'offer-time-visit',
    pages: ['/home-care/visits/:id'],
    // Cancels NB-HV-4816 (Majed · HC-03, 12:30 today) for real: «ألغِ الزيارة» → the «ألغِ الزيارة» choice → reason (→ refund
    // destination when paid online) → confirm. Already cancelled: the button is off, the dialog steps are skipped.
    steps: [
      { key: 'open', route: '/home-care/visits/NB-HV-4816', target: 'page-secondary', advanceOn: 'click' },
      { key: 'choice', target: 'visit-offer-choice-cancel', advanceOn: 'click', optional: true, waitFor: 3000 },
      { key: 'reason', target: 'visit-cancel-reason', advanceOn: 'input', optional: true, waitFor: 3000 },
      { key: 'dest', target: 'visit-offer-destination', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'confirm', target: 'visit-offer-cancel-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'timeline', target: 'visit-timeline', advanceOn: 'manual' },
    ],
  },
  {
    id: 410,
    key: 'visit-vehicle-card',
    module: 'home-care',
    flow: 'vehicle-change',
    pages: ['/home-care/visits/:id'],
    // The visit page's «المركبة» card → «غيّر المركبة» (core tour 34 starts from the list's coverage badge).
    steps: [
      { key: 'open', route: '/home-care/visits', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-vehicle"]' },
      { key: 'vehicle', target: 'visit-vehicle', advanceOn: 'manual' },
      { key: 'change', target: 'visit-change-vehicle', advanceOn: 'click' },
      { key: 'pick', target: 'change-vehicle-option', advanceOn: 'input', optional: true },
      { key: 'move', target: 'change-vehicle-submit', advanceOn: 'gone', optional: true },
      { key: 'moved', target: 'visit-vehicle', advanceOn: 'manual' },
    ],
  },

  // ── Care plans ────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 411,
    key: 'new-plan',
    module: 'home-care',
    flow: 'care-plans',
    pages: ['/home-care/plans'],
    // A real new plan. Closing down: «خطة جديدة» is off, the form steps are skipped.
    steps: [
      { key: 'new', route: '/home-care/plans', target: 'page-primary', advanceOn: 'click' },
      { key: 'patient', target: 'plan-patient', advanceOn: 'input', optional: true },
      { key: 'type', target: 'plan-type', advanceOn: 'input', optional: true },
      { key: 'sessions', target: 'plan-sessions-count', advanceOn: 'input', match: '^\\d{1,2}$', optional: true },
      { key: 'practitioner', target: 'plan-practitioner', advanceOn: 'input', optional: true },
      { key: 'start', target: 'plan-start', advanceOn: 'manual', optional: true },
      { key: 'price', target: 'plan-price', advanceOn: 'input', optional: true },
      { key: 'goals', target: 'plan-goals', advanceOn: 'input', optional: true },
      { key: 'save', target: 'plan-save', advanceOn: 'gone', optional: true },
      { key: 'list', target: 'plan-card', advanceOn: 'manual' },
    ],
  },
  {
    id: 412,
    key: 'edit-plan',
    module: 'home-care',
    flow: 'care-plans',
    pages: ['/home-care/plans/:id'],
    // «عدّل الخطة» on the first plan: sessions + goals → «احفظ التعديل». A paused / done plan: the button is off (explained).
    steps: [
      { key: 'open', route: '/home-care/plans', target: 'plan-card', advanceOn: 'open', selector: '[data-tour="plan-sessions"]' },
      { key: 'edit', target: 'page-primary', advanceOn: 'click' },
      { key: 'sessions', target: 'plan-sessions-count', advanceOn: 'input', match: '^\\d{1,2}$', optional: true },
      { key: 'goals', target: 'plan-goals', advanceOn: 'input', optional: true },
      { key: 'save', target: 'plan-save', advanceOn: 'gone', optional: true },
      { key: 'sessionsList', target: 'plan-sessions', advanceOn: 'manual' },
    ],
  },
  {
    id: 413,
    key: 'pause-plan',
    module: 'home-care',
    flow: 'care-plans',
    pages: ['/home-care/plans/:id'],
    // «وقّف الخطة» → confirm, then «رجّع الخطة» (no confirm), so the plan ends as it was. The same page button toggles: a
    // plan found paused is resumed, then paused (the confirm steps are skipped where there's none).
    steps: [
      { key: 'open', route: '/home-care/plans', target: 'plan-card', advanceOn: 'open', selector: '[data-tour="plan-sessions"]' },
      { key: 'pause', target: 'page-secondary', advanceOn: 'click' },
      { key: 'confirm', target: 'plan-pause-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'resume', target: 'page-secondary', advanceOn: 'click' },
      { key: 'confirm2', target: 'plan-pause-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'sessions', target: 'plan-sessions', advanceOn: 'manual' },
    ],
  },
  {
    id: 414,
    key: 'plans-filter',
    module: 'home-care',
    flow: 'care-plans',
    pages: ['/home-care/plans'],
    steps: [
      { key: 'search', route: '/home-care/plans', target: 'plans-search', advanceOn: 'input' },
      { key: 'status', target: 'plans-status', advanceOn: 'input' },
      { key: 'results', target: 'plan-card', advanceOn: 'manual' },
    ],
  },
  {
    id: 415,
    key: 'plan-overview',
    module: 'home-care',
    flow: 'care-plans',
    pages: ['/home-care/plans/:id'],
    // Read-only: what a plan page shows.
    steps: [
      { key: 'open', route: '/home-care/plans', target: 'plan-card', advanceOn: 'open', selector: '[data-tour="plan-stats"]' },
      { key: 'stats', target: 'plan-stats', advanceOn: 'manual' },
      { key: 'goals', target: 'plan-goals-card', advanceOn: 'manual' },
      { key: 'sessions', target: 'plan-sessions', advanceOn: 'manual' },
      { key: 'patient', target: 'plan-patient-card', advanceOn: 'manual' },
    ],
  },

  // ── Practitioners ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 416,
    key: 'practitioner-profile',
    module: 'home-care',
    flow: 'practitioners',
    pages: ['/home-care/practitioners'],
    // The row (also ⋯ «افتح الملف» and the Daily dispatch practitioner rows) opens the profile sheet. Read-only.
    steps: [
      { key: 'open', route: '/home-care/practitioners', target: 'practitioner-row', advanceOn: 'open', selector: '[data-tour="prac-sheet"]' },
      { key: 'sheet', target: 'prac-sheet', advanceOn: 'manual' },
      { key: 'assign', target: 'prac-sheet-assign', advanceOn: 'manual', optional: true },
    ],
  },
  {
    id: 417,
    key: 'edit-practitioner',
    module: 'home-care',
    flow: 'practitioners',
    pages: ['/home-care/practitioners'],
    // Row ⋯ «عدّل البيانات» → the filled form → save. An empty mobile keeps the saved one.
    steps: [
      { key: 'menu', route: '/home-care/practitioners', target: 'prac-row-menu', advanceOn: 'click' },
      { key: 'edit', target: 'prac-edit-item', advanceOn: 'click' },
      { key: 'name', target: 'prac-name', advanceOn: 'input', optional: true, waitFor: 8000 },
      { key: 'mobile', target: 'prac-mobile', advanceOn: 'manual', optional: true },
      { key: 'save', target: 'prac-edit-save', advanceOn: 'gone', optional: true },
      { key: 'row', target: 'practitioner-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 418,
    key: 'pause-practitioner',
    module: 'home-care',
    flow: 'practitioners',
    pages: ['/home-care/practitioners'],
    // Row ⋯ «وقّف الاستقبال» → confirm, then ⋯ «رجّع الاستقبال». The row offers one of the two, so either order works.
    steps: [
      { key: 'menu', route: '/home-care/practitioners', target: 'prac-row-menu', advanceOn: 'click' },
      { key: 'pause', target: '[data-tour="prac-pause-item"], [data-tour="prac-resume-item"]', advanceOn: 'click' },
      { key: 'confirm', target: 'prac-pause-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'menu2', target: 'prac-row-menu', advanceOn: 'click' },
      { key: 'resume', target: '[data-tour="prac-resume-item"], [data-tour="prac-pause-item"]', advanceOn: 'click' },
      { key: 'confirm2', target: 'prac-pause-confirm', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'row', target: 'practitioner-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 419,
    key: 'practitioners-filter',
    module: 'home-care',
    flow: 'practitioners',
    pages: ['/home-care/practitioners'],
    steps: [
      { key: 'search', route: '/home-care/practitioners', target: SEARCH, advanceOn: 'input' },
      { key: 'role', target: 'prac-role-filter', advanceOn: 'input' },
      { key: 'results', target: 'practitioner-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 420,
    key: 'practitioner-schedule',
    module: 'home-care',
    // Row ⋯ «شوف الجدول» opens the staff schedule (Schedule › staff, admin only = flow staff-schedules).
    flow: 'staff-schedules',
    pages: ['/home-care/practitioners'],
    steps: [
      { key: 'menu', route: '/home-care/practitioners', target: 'prac-row-menu', advanceOn: 'click' },
      { key: 'schedule', target: 'prac-schedule-item', advanceOn: 'click' },
      { key: 'page', advanceOn: 'manual' },
    ],
  },

  // ── Vehicles ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    id: 421,
    key: 'vehicles-filter',
    module: 'home-care',
    flow: 'vehicle-add',
    pages: ['/home-care/vehicles'],
    // No service filter below 1024 (as drawn).
    steps: [
      { key: 'search', route: '/home-care/vehicles', target: SEARCH, advanceOn: 'input' },
      { key: 'status', target: 'vehicles-status', advanceOn: 'input' },
      { key: 'type', target: 'vehicles-type', advanceOn: 'input' },
      { key: 'service', target: 'vehicles-service', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'chips', target: '[data-slot="filter-bar"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 422,
    key: 'vehicle-edit',
    module: 'home-care',
    flow: 'vehicle-add',
    pages: ['/home-care/vehicles/:id'],
    // «عدّل البيانات» on the first vehicle in service (:vehicle = HC-01) → visits per day → save.
    steps: [
      { key: 'edit', route: '/home-care/vehicles/:vehicle', target: 'page-secondary', advanceOn: 'click' },
      { key: 'perDay', target: 'vehicle-per-day', advanceOn: 'input', optional: true, waitFor: 8000 },
      { key: 'save', target: 'vehicle-save', advanceOn: 'gone', optional: true },
      { key: 'header', target: 'vehicle-header', advanceOn: 'manual' },
    ],
  },
  {
    id: 423,
    key: 'vehicle-service',
    module: 'home-care',
    flow: 'vehicle-add',
    pages: ['/home-care/vehicles'],
    // HC-05 (ambulance, in maintenance in the seed): ⋯ «رجّعها للخدمة», then ⋯ «وقّفها عن الخدمة» → date + reason →
    // «وقّفها». The row offers one of the two, so the tour also works from the other state: the dialog steps follow both
    // presses and are skipped where no dialog opened.
    steps: [
      { key: 'menu', route: '/home-care/vehicles', target: '[data-tour="vehicle-row-menu"][data-vehicle="HC-05"]', advanceOn: 'click' },
      { key: 'back', target: '[data-tour="vehicle-back-item"], [data-tour="vehicle-oos-item"]', advanceOn: 'click' },
      { key: 'until', target: 'oos-until', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'reason', target: 'oos-reason', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'submit', target: 'oos-submit', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'menu2', target: '[data-tour="vehicle-row-menu"][data-vehicle="HC-05"]', advanceOn: 'click' },
      { key: 'oos', target: '[data-tour="vehicle-oos-item"], [data-tour="vehicle-back-item"]', advanceOn: 'click' },
      { key: 'until2', target: 'oos-until', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'reason2', target: 'oos-reason', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'submit2', target: 'oos-submit', advanceOn: 'gone', optional: true, waitFor: 1500 },
      { key: 'status', advanceOn: 'manual' },
    ],
  },
  {
    id: 424,
    key: 'vehicle-reorder',
    module: 'home-care',
    flow: 'vehicle-add',
    pages: ['/home-care/vehicles/:id'],
    // «رتّب الجولة» on HC-01: drag a stop (or ↑ / ↓ on its handle), then «احفظ الترتيب».
    steps: [
      { key: 'route', route: '/home-care/vehicles/:vehicle', target: 'vehicle-route', advanceOn: 'manual' },
      { key: 'open', target: 'vehicle-reorder', advanceOn: 'click' },
      { key: 'move', target: 'reorder-list', advanceOn: 'manual' },
      { key: 'save', target: 'reorder-save', advanceOn: 'gone', optional: true },
      { key: 'done', target: 'vehicle-route', advanceOn: 'manual' },
    ],
  },
  {
    id: 425,
    key: 'vehicle-page',
    module: 'home-care',
    flow: 'vehicle-kit-check',
    pages: ['/home-care/vehicles/:id'],
    // Read-only: a vehicle's page (field: their own vehicle today, via :vehicle).
    steps: [
      { key: 'header', route: '/home-care/vehicles/:vehicle', target: 'vehicle-header', advanceOn: 'manual' },
      { key: 'route', target: 'vehicle-route', advanceOn: 'manual' },
      { key: 'map', target: 'vehicle-map', advanceOn: 'manual' },
      { key: 'kits', target: 'vehicle-kits', advanceOn: 'manual' },
      { key: 'info', target: 'vehicle-info', advanceOn: 'manual' },
    ],
  },
]
