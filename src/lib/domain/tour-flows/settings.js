// Guided tours v2 · settings tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const SETTINGS_TOURS = [
  {
    id: 28,
    key: 'facility',
    module: 'settings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/settings', target: 'settings-nav', advanceOn: 'manual' },
      { key: '2', route: '/settings', target: 'facility-preview', advanceOn: 'manual' },
      { key: '3', route: '/settings/branches', target: 'branch-menu', advanceOn: 'manual' },
      { key: '4', route: '/settings/clinics', target: 'clinic-visible', advanceOn: 'manual' },
    ],
  },
  {
    id: 29,
    key: 'users-permissions',
    module: 'settings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/settings/users', target: 'page-primary', advanceOn: 'manual' },
      { key: '2', route: '/settings/users', target: 'users-table', advanceOn: 'manual' },
      { key: '3', route: '/settings/users', target: 'page-secondary', advanceOn: 'manual' },
      { key: '4', route: '/settings/users/permissions', target: 'permissions-matrix', advanceOn: 'manual' },
    ],
  },
  {
    id: 30,
    key: 'contract-bank',
    module: 'settings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/settings/contract', target: 'contract-rates', advanceOn: 'manual' },
      { key: '2', route: '/settings/bank', target: 'bank-account', advanceOn: 'manual' },
      { key: '3', route: '/settings/bank', target: 'bank-change', advanceOn: 'manual' },
      { key: '4', route: '/settings/bank', target: 'bank-methods', advanceOn: 'manual' },
    ],
  },
  {
    id: 31,
    key: 'booking-channels',
    module: 'settings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/settings/channels', target: 'channel-card', advanceOn: 'manual' },
      { key: '2', route: '/settings/channels', target: 'channel-branch', advanceOn: 'manual' },
      { key: '3', route: '/settings/channels', target: 'channel-copy', advanceOn: 'manual' },
    ],
  },
  {
    id: 32,
    key: 'notification-prefs',
    module: 'settings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/settings/notifications', target: 'prefs-scope', advanceOn: 'manual', needs: 'full' },
      { key: '2', route: '/settings/notifications', target: 'prefs-matrix', advanceOn: 'manual' },
      { key: '3', route: '/settings/notifications', target: 'prefs-quiet', advanceOn: 'manual' },
    ],
  },
]
