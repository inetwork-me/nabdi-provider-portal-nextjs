// Guided tours v2 · schedule tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2, builder B): every tour makes real changes on the demo data, done with the real controls.

export const SCHEDULE_TOURS = [
  {
    id: 9,
    key: 'working-days',
    module: 'schedule',
    pages: ['/schedule'],
    // Opens the branch's first closed day (Friday in the seed), saves, then adds a special-hours period from today.
    steps: [
      { key: 'week', route: '/schedule', target: 'hours-day', advanceOn: 'manual' },
      { key: 'open', target: 'hours-closed', advanceOn: 'input' },
      { key: 'save', target: 'page-primary', advanceOn: 'click' },
      { key: 'special', target: 'hours-special-add', advanceOn: 'click' },
      { key: 'dates', target: 'date-range', advanceOn: 'input' },
      { key: 'specialSave', target: 'special-save', advanceOn: 'gone' },
      { key: 'periods', target: 'hours-special', advanceOn: 'manual' },
    ],
  },
  {
    id: 10,
    key: 'staff-schedules',
    module: 'schedule',
    pages: ['/schedule/staff'],
    // Adds a shift on the first «راحة» cell (staff + day prefilled by the cell), then points at «انسخ الأسبوع اللي قبل».
    steps: [
      { key: 'grid', route: '/schedule/staff', target: 'staff-grid', advanceOn: 'manual' },
      { key: 'off', target: '[data-slot="staff-week-grid"] button[data-kind="off"]', advanceOn: 'click' },
      { key: 'type', target: 'shift-type', advanceOn: 'click' },
      { key: 'save', target: 'shift-save', advanceOn: 'gone' },
      { key: 'copy', target: 'page-secondary', advanceOn: 'manual' },
    ],
  },
  {
    id: 11,
    key: 'slot-rules',
    module: 'schedule',
    pages: ['/schedule/rules'],
    // Changes the branch slot length and saves the rules, then gives one clinic its own length (saved by its dialog).
    steps: [
      { key: 'rules', route: '/schedule/rules', target: 'rule-card', advanceOn: 'manual' },
      { key: 'slot', target: 'rule-slot-length', advanceOn: 'input' },
      { key: 'save', target: 'page-primary', advanceOn: 'click' },
      { key: 'clinic', target: 'rule-slot-add', advanceOn: 'click' },
      { key: 'pick', target: 'slot-clinic', advanceOn: 'input' },
      { key: 'length', target: 'slot-length', advanceOn: 'input' },
      { key: 'clinicSave', target: 'slot-save', advanceOn: 'gone' },
      { key: 'overrides', target: 'rule-card', advanceOn: 'manual' },
    ],
  },
  {
    id: 12,
    key: 'leave-holidays',
    module: 'schedule',
    pages: ['/schedule/leave'],
    // Full access: approves the first waiting request, then adds a leave for someone. Request-only roles ask for their
    // own leave (it waits for approval). Full access ends on the public holidays.
    steps: [
      { key: 'leave', route: '/schedule/leave', target: 'leave-table', advanceOn: 'manual' },
      { key: 'approve', target: 'leave-approve', advanceOn: 'click', needs: 'full' },
      { key: 'handling', target: 'leave-handling', advanceOn: 'manual', optional: true, waitFor: 4000, needs: 'full' },
      { key: 'approveConfirm', target: 'leave-approve-confirm', advanceOn: 'gone', needs: 'full' },
      { key: 'add', target: 'page-primary', advanceOn: 'click' },
      { key: 'staff', target: 'leave-staff', advanceOn: 'input', needs: 'full' },
      { key: 'type', target: 'leave-type', advanceOn: 'input' },
      { key: 'dates', target: 'date-range', advanceOn: 'input' },
      { key: 'save', target: 'leave-save', advanceOn: 'gone' },
      { key: 'list', target: 'leave-table', advanceOn: 'manual' },
      { key: 'holidays', target: 'holidays', advanceOn: 'manual', needs: 'full' },
    ],
  },
  {
    id: 13,
    key: 'schedule-conflict',
    module: 'schedule',
    // Resolves the first conflict of the week that has one (:conflictWeek), for real.
    steps: [
      { key: 'alert', route: '/schedule/staff?week=:conflictWeek', target: 'staff-conflict', advanceOn: 'click' },
      { key: 'options', target: 'conflict-options', advanceOn: 'manual' },
      { key: 'resolve', target: 'conflict-confirm', advanceOn: 'gone' },
      { key: 'grid', target: 'staff-grid', advanceOn: 'manual' },
    ],
  },
]
