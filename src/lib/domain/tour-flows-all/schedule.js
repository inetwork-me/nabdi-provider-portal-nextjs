// V1.4 every-flow tours · schedule (ids 200–299). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// Inventory (what exists in the module, and which tour covers it): docs/tours-inventory/schedule.md.

// A Select inside a row / card: the DS Select from 768 up (combobox), the Bottom Sheet button below.
const selectIn = (hook) => `[data-tour="${hook}"] [role=combobox], [data-tour="${hook}"] [aria-haspopup=dialog]`
const SHIFT_CHIP = '[data-tour="staff-grid"] button[data-kind="morning"], [data-tour="staff-grid"] button[data-kind="evening"]'

export const TOURS = [
  // ── Working days (admin; doctors «يشوف بس») ──
  {
    id: 200,
    key: 'day-hours',
    module: 'schedule',
    flow: 'working-days',
    read: true,
    pages: ['/schedule'],
    // Changes the first day's opening time and capacity, saves the week. Doctors read the week and the summary.
    steps: [
      { key: 'week', route: '/schedule', target: 'hours-day', advanceOn: 'manual' },
      { key: 'from', target: selectIn('hours-day'), advanceOn: 'input', needs: 'full' },
      { key: 'capacity', target: 'hours-capacity', advanceOn: 'input', match: '\\d', needs: 'full' },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
      { key: 'summary', target: 'hours-summary', advanceOn: 'manual' },
    ],
  },
  {
    id: 201,
    key: 'hours-branch',
    module: 'schedule',
    flow: 'working-days',
    read: true,
    pages: ['/schedule'],
    // Switches the branch the tab shows (no change to the data), then reads that branch's week and summary.
    steps: [
      { key: 'branch', route: '/schedule', target: 'hours-branch', advanceOn: 'input' },
      { key: 'week', target: 'hours-day', advanceOn: 'manual' },
      { key: 'summary', target: 'hours-summary', advanceOn: 'manual' },
    ],
  },
  {
    id: 202,
    key: 'edit-special-hours',
    module: 'schedule',
    flow: 'working-days',
    read: true,
    pages: ['/schedule'],
    // Opens the first special-hours period («ساعات رمضان» in the seed), changes its opening time and saves it.
    steps: [
      { key: 'special', route: '/schedule', target: 'hours-special', advanceOn: 'manual' },
      { key: 'edit', target: 'hours-special-edit', advanceOn: 'click', needs: 'full' },
      { key: 'times', target: 'special-times', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'special-save', advanceOn: 'gone', needs: 'full' },
      { key: 'periods', target: 'hours-special', advanceOn: 'manual', needs: 'full' },
    ],
  },

  // ── Staff schedules (admin) ──
  {
    id: 203,
    key: 'add-shift-form',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff'],
    // «أضف دوام» from the page top (no cell picked): choose the staff member and the shift type, save.
    steps: [
      { key: 'add', route: '/schedule/staff', target: 'page-primary', advanceOn: 'click' },
      { key: 'staff', target: 'shift-staff', advanceOn: 'input' },
      { key: 'type', target: 'shift-type', advanceOn: 'click' },
      { key: 'save', target: 'shift-save', advanceOn: 'gone' },
      { key: 'grid', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
  {
    id: 204,
    key: 'edit-shift',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff'],
    // Opens the first morning / evening shift in the grid, switches its type and saves it.
    steps: [
      { key: 'chip', route: '/schedule/staff', target: SHIFT_CHIP, advanceOn: 'click' },
      { key: 'type', target: 'shift-type', advanceOn: 'click' },
      { key: 'save', target: 'shift-save', advanceOn: 'gone' },
      { key: 'grid', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
  {
    id: 205,
    key: 'delete-shift',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff'],
    // Opens the first shift in the grid and deletes it («احذف الدوام»); the cell turns «راحة».
    steps: [
      { key: 'chip', route: '/schedule/staff', target: SHIFT_CHIP, advanceOn: 'click' },
      { key: 'delete', target: 'shift-delete', advanceOn: 'gone' },
      { key: 'grid', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
  {
    id: 206,
    key: 'copy-week',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff'],
    // «انسخ الأسبوع اللي قبل» → «انسخ»: last week's shifts fill the empty days of this week.
    steps: [
      { key: 'grid', route: '/schedule/staff', target: 'staff-grid', advanceOn: 'manual' },
      { key: 'copy', target: 'page-secondary', advanceOn: 'click' },
      { key: 'confirm', target: 'copy-confirm', advanceOn: 'gone' },
      { key: 'done', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
  {
    id: 207,
    key: 'week-navigate',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff'],
    // Next week, back to this week, then another branch (reading only).
    steps: [
      { key: 'next', route: '/schedule/staff', target: 'week-next', advanceOn: 'click' },
      { key: 'today', target: 'week-today', advanceOn: 'click' },
      { key: 'branch', target: 'staff-toolbar', advanceOn: 'input' },
      { key: 'grid', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
  {
    id: 208,
    key: 'staff-page',
    module: 'schedule',
    flow: 'staff-schedules',
    pages: ['/schedule/staff/:id'],
    // Opens a staff member's page from the grid (numbers, week, leave) and goes back to the grid with «عدّل الدوام».
    steps: [
      { key: 'name', route: '/schedule/staff', target: '[data-tour="staff-grid"] tbody th a', advanceOn: 'click' },
      { key: 'stats', target: 'staff-stats', advanceOn: 'manual' },
      { key: 'weekly', target: 'staff-weekly', advanceOn: 'manual' },
      { key: 'leaves', target: 'staff-leaves', advanceOn: 'manual' },
      { key: 'shifts', target: 'page-primary', advanceOn: 'click' },
    ],
  },

  // ── Booking rules (admin; doctors «يشوف بس») ──
  {
    id: 209,
    key: 'booking-window',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    steps: [
      { key: 'card', route: '/schedule/rules', target: 'rule-window', advanceOn: 'manual' },
      { key: 'days', target: 'rule-window-days', advanceOn: 'input', needs: 'full' },
      { key: 'sameDay', target: '[data-tour="rule-window"] [role=switch]', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 210,
    key: 'no-show-rules',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    steps: [
      { key: 'card', route: '/schedule/rules', target: 'rule-noshow', advanceOn: 'manual' },
      { key: 'after', target: 'rule-noshow-after', advanceOn: 'input', needs: 'full' },
      { key: 'release', target: '[data-tour="rule-noshow"] [role=switch]', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 211,
    key: 'cancel-policy',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    steps: [
      { key: 'card', route: '/schedule/rules', target: 'rule-cancel', advanceOn: 'manual' },
      { key: 'free', target: 'rule-free-cancel', advanceOn: 'input', needs: 'full' },
      { key: 'fee', target: 'rule-late-fee', advanceOn: 'input', match: '\\d', needs: 'full' },
      { key: 'policy', target: 'rule-policy', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 212,
    key: 'rules-channels',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    // Turns «حضور بدون موعد» (the last channel) off or on for the branch and saves.
    steps: [
      { key: 'card', route: '/schedule/rules', target: 'rule-channels', advanceOn: 'manual' },
      { key: 'walkin', target: '[data-tour="rule-channels"] > :last-child [role=switch]', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 213,
    key: 'confirm-mode',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    steps: [
      { key: 'card', route: '/schedule/rules', target: 'rule-confirm', advanceOn: 'manual' },
      { key: 'mode', target: 'rule-confirm-mode', advanceOn: 'click', needs: 'full' },
      { key: 'reminders', target: 'rule-reminders', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: 'save', target: 'page-primary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 214,
    key: 'edit-clinic-slot',
    module: 'schedule',
    flow: 'slot-rules',
    read: true,
    pages: ['/schedule/rules'],
    // Changes the length of the first clinic that has its own slot length (dental 40 min in the seed).
    steps: [
      { key: 'overrides', route: '/schedule/rules', target: 'rule-card', advanceOn: 'manual' },
      { key: 'edit', target: 'rule-slot-edit', advanceOn: 'click', needs: 'full' },
      { key: 'length', target: 'slot-length', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'slot-save', advanceOn: 'gone', needs: 'full' },
    ],
  },

  // ── Leave & holidays (admin approves / declines; every other role asks for their own leave) ──
  {
    id: 215,
    key: 'leave-requests',
    module: 'schedule',
    flow: 'leave-holidays',
    pages: ['/schedule/leave'],
    // Reads the numbers, filters by status; full access then declines the first waiting request with a reason.
    steps: [
      { key: 'stats', route: '/schedule/leave', target: 'leave-stats', advanceOn: 'manual' },
      { key: 'status', target: 'leave-status', advanceOn: 'input' },
      { key: 'decline', target: 'leave-decline', advanceOn: 'click', needs: 'full' },
      { key: 'reason', target: 'decline-reason', advanceOn: 'input', needs: 'full' },
      { key: 'confirm', target: 'decline-confirm', advanceOn: 'gone', needs: 'full' },
      { key: 'list', target: 'leave-table', advanceOn: 'manual' },
    ],
  },
  {
    id: 216,
    key: 'public-holidays',
    module: 'schedule',
    flow: 'leave-holidays',
    pages: ['/schedule/leave'],
    // Full access adds a holiday («أضف عطلة») and then edits the first one; everyone else reads the holidays.
    steps: [
      { key: 'holidays', route: '/schedule/leave', target: 'holidays', advanceOn: 'manual' },
      { key: 'add', target: 'page-secondary', advanceOn: 'click', needs: 'full' },
      { key: 'name', target: 'holiday-name', advanceOn: 'input', needs: 'full' },
      { key: 'dates', target: 'date-range', advanceOn: 'input', needs: 'full' },
      { key: 'save', target: 'holiday-save', advanceOn: 'gone', needs: 'full' },
      { key: 'edit', target: 'holiday-edit', advanceOn: 'click', needs: 'full' },
      { key: 'mode', target: 'holiday-mode', advanceOn: 'click', needs: 'full' },
      { key: 'editSave', target: 'holiday-save', advanceOn: 'gone', needs: 'full' },
      { key: 'list', target: 'holidays', advanceOn: 'manual', needs: 'full' },
    ],
  },
]
