// Guided tours v2 · schedule tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const SCHEDULE_TOURS = [
  {
    id: 9,
    key: 'working-days',
    module: 'schedule',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/schedule', target: 'tab-workingDays', advanceOn: 'manual' },
      { key: '2', route: '/schedule', target: 'hours-day', advanceOn: 'manual' },
      { key: '3', route: '/schedule', target: 'hours-special', advanceOn: 'manual' },
      { key: '4', route: '/schedule', target: 'page-primary', advanceOn: 'manual' },
    ],
  },
  {
    id: 10,
    key: 'staff-schedules',
    module: 'schedule',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/schedule/staff', target: 'tab-staff', advanceOn: 'manual' },
      { key: '2', route: '/schedule/staff', target: 'staff-grid', advanceOn: 'manual' },
      { key: '3', route: '/schedule/staff', target: 'page-primary', advanceOn: 'manual' },
      { key: '4', route: '/schedule/staff', target: 'shift-form', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '5', route: '/schedule/staff', target: 'page-secondary', advanceOn: 'manual' },
    ],
  },
  {
    id: 11,
    key: 'slot-rules',
    module: 'schedule',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/schedule/rules', target: 'tab-rules', advanceOn: 'manual' },
      { key: '2', route: '/schedule/rules', target: 'rule-card', advanceOn: 'manual' },
      { key: '3', route: '/schedule/rules', target: 'rule-slot-add', advanceOn: 'manual' },
      { key: '4', route: '/schedule/rules', target: 'page-primary', advanceOn: 'manual' },
    ],
  },
  {
    id: 12,
    key: 'leave-holidays',
    module: 'schedule',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/schedule/leave', target: 'tab-leave', advanceOn: 'manual' },
      { key: '2', route: '/schedule/leave', target: 'page-primary', advanceOn: 'manual' },
      { key: '3', route: '/schedule/leave', target: 'leave-table', advanceOn: 'manual' },
      { key: '4', route: '/schedule/leave', target: 'leave-approve', advanceOn: 'manual', needs: 'full' },
      { key: '5', route: '/schedule/leave', target: 'page-secondary', advanceOn: 'manual', needs: 'full' },
      { key: '6', route: '/schedule/leave', target: 'holidays', advanceOn: 'manual', needs: 'full' },
    ],
  },
  {
    id: 13,
    key: 'schedule-conflict',
    module: 'schedule',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/schedule/staff?week=:conflictWeek', target: 'staff-conflict', advanceOn: 'manual' },
      { key: '2', route: '/schedule/staff?week=:conflictWeek', target: 'conflict-options', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '3', route: '/schedule/staff?week=:conflictWeek', target: 'conflict-confirm', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
]
