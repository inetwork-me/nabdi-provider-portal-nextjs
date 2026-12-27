// V1.4 every-flow tours · settings (ids 700–799). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// The core settings tours (facility, users-permissions, contract-bank, booking-channels, notification-prefs) stay in
// tour-flows/settings.js; these cover the rest of «بيانات المنشأة» (inventory: docs/tours-inventory/settings.md).

// Shared components without extra props, reached by selector inside a hooked wrapper.
const PERM_CELL = '[data-tour="permissions-matrix"] td button'
const METHOD_SWITCH = '[data-tour="bank-methods"] [role="switch"]:not([disabled])'
const CHANNEL_SWITCH = '[data-tour="channel-card"] [role="switch"]:not([disabled])'
const SCOPE_FACILITY = '[data-tour="prefs-scope"] [role="tab"]:nth-child(2)'
const SCOPE_MINE = '[data-tour="prefs-scope"] [role="tab"]:nth-child(1)'
const CLINIC_STATUS = '[data-tour="clinics-filters"] > :nth-child(2)'

export const TOURS = [
  {
    id: 700,
    key: 'facility-read',
    module: 'settings',
    flow: null,
    pages: ['/settings'],
    // Everyone can read the facility info; only the admin edits it (the fields stay disabled for the others).
    steps: [
      { key: 'preview', route: '/settings', target: 'facility-preview', advanceOn: 'manual' },
      { key: 'profile', target: 'facility-profile', advanceOn: 'manual' },
      { key: 'basic', target: 'facility-basic', advanceOn: 'manual' },
      { key: 'contact', target: 'facility-contact', advanceOn: 'manual' },
    ],
  },
  {
    id: 701,
    key: 'facility-contact-edit',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings'],
    // Saves the facility type and the website (org.lastEdit).
    steps: [
      { key: 'type', route: '/settings', target: 'facility-type', advanceOn: 'input' },
      { key: 'website', target: 'facility-website', advanceOn: 'input' },
      { key: 'save', target: 'facility-save', advanceOn: 'click' },
    ],
  },
  {
    id: 702,
    key: 'facility-undo',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings'],
    // Types in «نبذة عنكم» and takes it back with «تراجع» (nothing is saved).
    steps: [
      { key: 'about', route: '/settings', target: 'facility-about', advanceOn: 'input' },
      { key: 'undo', target: 'facility-undo', advanceOn: 'click' },
    ],
  },
  {
    id: 703,
    key: 'branch-add',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings/branches'],
    // Adds a branch (status «بانتظار تحقق نبضي من الترخيص»).
    steps: [
      { key: 'add', route: '/settings/branches', target: 'page-primary', advanceOn: 'click' },
      { key: 'name', target: 'branch-name', advanceOn: 'input' },
      { key: 'nameEn', target: 'branch-name-en', advanceOn: 'input' },
      { key: 'city', target: 'branch-city', advanceOn: 'input' },
      { key: 'district', target: 'branch-district', advanceOn: 'input' },
      { key: 'phone', target: 'branch-phone', advanceOn: 'input', match: '^\\s*01[1-7]' },
      { key: 'licence', target: 'branch-licence', advanceOn: 'input', match: '^\\s*\\d{4}-' },
      { key: 'modules', target: 'branch-modules', advanceOn: 'manual' },
      { key: 'submit', target: 'branch-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 704,
    key: 'branch-edit',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings/branches'],
    // Edits a branch's district from the row's ⋯ menu.
    steps: [
      { key: 'menu', route: '/settings/branches', target: 'branch-menu', advanceOn: 'click' },
      { key: 'edit', target: 'branch-menu-edit', advanceOn: 'click' },
      { key: 'district', target: 'branch-district', advanceOn: 'input' },
      { key: 'save', target: 'branch-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 705,
    key: 'branch-pause',
    module: 'settings',
    flow: 'pause-bookings',
    pages: ['/settings/branches'],
    // Pauses Nabdi bookings for one branch from its ⋯ menu, then resumes them.
    steps: [
      { key: 'menu', route: '/settings/branches', target: 'branch-menu', advanceOn: 'click' },
      { key: 'pause', target: 'branch-menu-pause', advanceOn: 'click' },
      { key: 'confirm', target: 'pause-confirm', advanceOn: 'gone', avoid: 'pause-options' },
      { key: 'again', target: 'branch-menu', advanceOn: 'click' },
      { key: 'resume', target: 'branch-menu-resume', advanceOn: 'click' },
    ],
  },
  {
    id: 706,
    key: 'branch-hours',
    module: 'settings',
    flow: 'working-days',
    pages: ['/settings/branches'],
    // From a branch's ⋯ menu to its working hours in Schedule.
    steps: [
      { key: 'menu', route: '/settings/branches', target: 'branch-menu', advanceOn: 'click' },
      { key: 'hours', target: 'branch-menu-hours', advanceOn: 'route', path: '/schedule' },
      { key: 'week', target: 'tab-workingDays', advanceOn: 'manual', optional: true },
    ],
  },
  {
    id: 707,
    key: 'clinic-add',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings/clinics'],
    // Adds a clinic to the working branch (shown on Nabdi when it meets Nabdi's rules).
    steps: [
      { key: 'add', route: '/settings/clinics', target: 'page-primary', advanceOn: 'click' },
      { key: 'specialty', target: 'clinic-specialty', advanceOn: 'input' },
      { key: 'name', target: 'clinic-name', advanceOn: 'input' },
      { key: 'doctors', target: 'clinic-doctors', advanceOn: 'manual' },
      { key: 'submit', target: 'clinic-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 708,
    key: 'clinic-edit',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings/clinics'],
    // Renames a clinic from its ⋯ menu.
    steps: [
      { key: 'menu', route: '/settings/clinics', target: 'clinic-menu', advanceOn: 'click' },
      { key: 'edit', target: 'clinic-menu-edit', advanceOn: 'click' },
      { key: 'name', target: 'clinic-name', advanceOn: 'input' },
      { key: 'save', target: 'clinic-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 709,
    key: 'clinics-filter',
    module: 'settings',
    flow: null,
    pages: ['/settings/clinics'],
    // Everyone: another branch, a status, then «اعرض الكل» when there are more clinics (the URL only).
    steps: [
      { key: 'branch', route: '/settings/clinics', target: 'clinics-filters', advanceOn: 'input' },
      { key: 'status', target: CLINIC_STATUS, advanceOn: 'input' },
      { key: 'all', target: 'clinics-all', advanceOn: 'click', optional: true, waitFor: 2500 },
    ],
  },
  {
    id: 710,
    key: 'clinic-services',
    module: 'settings',
    flow: 'edit-service',
    pages: ['/settings/clinics'],
    // From a clinic's ⋯ menu to its services and prices.
    steps: [
      { key: 'menu', route: '/settings/clinics', target: 'clinic-menu', advanceOn: 'click' },
      { key: 'services', target: 'clinic-menu-services', advanceOn: 'route', path: '/services' },
    ],
  },
  {
    id: 711,
    key: 'user-invited',
    module: 'settings',
    flow: 'users-permissions',
    pages: ['/settings/users'],
    // An invited user: changes their role, then sends the invite again.
    steps: [
      { key: 'menu', route: '/settings/users', target: 'staff-invited-menu', advanceOn: 'click' },
      { key: 'edit', target: 'staff-edit', advanceOn: 'click' },
      { key: 'role', target: 'invite-role', advanceOn: 'input' },
      { key: 'save', target: 'staff-save', advanceOn: 'gone' },
      { key: 'again', target: 'staff-invited-menu', advanceOn: 'click' },
      { key: 'resend', target: 'staff-resend', advanceOn: 'click' },
    ],
  },
  {
    id: 712,
    key: 'user-pause-restore',
    module: 'settings',
    flow: 'users-permissions',
    pages: ['/settings/users'],
    // Pauses a user's access, then restores a paused one.
    steps: [
      { key: 'menu', route: '/settings/users', target: 'staff-active-menu', advanceOn: 'click' },
      { key: 'pause', target: 'staff-pause', advanceOn: 'click' },
      { key: 'confirm', target: 'staff-pause-confirm', advanceOn: 'gone' },
      { key: 'paused', target: 'staff-paused-menu', advanceOn: 'click' },
      { key: 'restore', target: 'staff-restore', advanceOn: 'click' },
    ],
  },
  {
    id: 713,
    key: 'permissions-edit',
    module: 'settings',
    flow: 'users-permissions',
    pages: ['/settings/users/permissions'],
    // Changes a cell of the matrix and takes it back with «رجّع الافتراضي» (nothing is saved).
    steps: [
      { key: 'cell', route: '/settings/users/permissions', target: PERM_CELL, advanceOn: 'click' },
      { key: 'reset', target: 'page-secondary', advanceOn: 'click' },
      { key: 'save', target: 'page-primary', advanceOn: 'manual' },
    ],
  },
  {
    id: 714,
    key: 'contract-read',
    module: 'settings',
    flow: 'contract-bank',
    read: true,
    pages: ['/settings/contract'],
    // Reads the contract and downloads it (the print view); messaging the account manager is explained.
    steps: [
      { key: 'card', route: '/settings/contract', target: 'contract-card', advanceOn: 'manual' },
      { key: 'manager', target: 'contract-manager', advanceOn: 'manual' },
      { key: 'download', target: 'page-secondary', advanceOn: 'click' },
    ],
  },
  {
    id: 715,
    key: 'contract-request',
    module: 'settings',
    flow: 'contract-bank',
    pages: ['/settings/contract'],
    // «اطلب تعديل» opens a support ticket to the account manager (a ticket is created).
    steps: [
      { key: 'request', route: '/settings/contract', target: 'contract-request', advanceOn: 'click' },
      { key: 'text', target: 'support-text', advanceOn: 'input' },
      { key: 'send', target: 'support-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 716,
    key: 'bank-read',
    module: 'settings',
    flow: 'contract-bank',
    read: true,
    pages: ['/settings/bank'],
    // Read only: the settlement account, its change steps and how patients pay.
    steps: [
      { key: 'account', route: '/settings/bank', target: 'bank-account', advanceOn: 'manual' },
      { key: 'methods', target: 'bank-methods', advanceOn: 'manual' },
    ],
  },
  {
    id: 717,
    key: 'payment-methods',
    module: 'settings',
    flow: 'contract-bank',
    pages: ['/settings/bank'],
    // Switches a payment method off for patients and on again.
    steps: [
      { key: 'methods', route: '/settings/bank', target: 'bank-methods', advanceOn: 'manual' },
      { key: 'off', target: METHOD_SWITCH, advanceOn: 'click' },
      { key: 'on', target: METHOD_SWITCH, advanceOn: 'click' },
    ],
  },
  {
    id: 718,
    key: 'channel-master',
    module: 'settings',
    flow: 'booking-channels',
    pages: ['/settings/channels'],
    // Switches a whole booking channel off in every branch and on again.
    steps: [
      { key: 'card', route: '/settings/channels', target: 'channel-card', advanceOn: 'manual' },
      { key: 'off', target: CHANNEL_SWITCH, advanceOn: 'click' },
      { key: 'on', target: CHANNEL_SWITCH, advanceOn: 'click' },
    ],
  },
  {
    id: 719,
    key: 'prefs-facility',
    module: 'settings',
    flow: 'facility',
    pages: ['/settings/notifications'],
    // The admin sets notifications for the whole facility, then goes back to their own.
    steps: [
      { key: 'facility', route: '/settings/notifications', target: SCOPE_FACILITY, advanceOn: 'click' },
      { key: 'matrix', target: 'prefs-matrix', advanceOn: 'manual' },
      { key: 'mine', target: SCOPE_MINE, advanceOn: 'click' },
    ],
  },
  {
    id: 720,
    key: 'prefs-quiet-contact',
    module: 'settings',
    flow: 'notification-prefs',
    pages: ['/settings/notifications'],
    // Everyone (their own prefs): when quiet hours end, and where the notices reach you.
    steps: [
      { key: 'to', route: '/settings/notifications', target: 'prefs-quiet-to', advanceOn: 'input' },
      { key: 'contact', target: 'prefs-contact', advanceOn: 'manual' },
    ],
  },
]
