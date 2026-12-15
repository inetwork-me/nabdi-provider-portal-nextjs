// Guided tours v2 · settings tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2): every step where the user acts waits for the real control; writes land on the demo data.
// Sections are reached by `route` steps on the side nav (a Select below 1024), so the user learns the way there.

export const SETTINGS_TOURS = [
  {
    id: 28,
    key: 'facility',
    module: 'settings',
    pages: ['/settings', '/settings/branches', '/settings/clinics'],
    // Saves an edited «نبذة عنكم», then hides a clinic from Nabdi and shows it again.
    steps: [
      { key: 'preview', route: '/settings', target: 'facility-preview', advanceOn: 'manual' },
      { key: 'about', target: 'facility-about', advanceOn: 'input' },
      { key: 'save', target: 'facility-save', advanceOn: 'click' },
      { key: 'branches', target: 'settings-nav', advanceOn: 'route', path: '/settings/branches' },
      { key: 'branchMenu', target: 'branch-menu', advanceOn: 'manual' },
      { key: 'clinics', target: 'settings-nav', advanceOn: 'route', path: '/settings/clinics' },
      { key: 'hide', target: 'clinic-visible', advanceOn: 'click' },
      // Showing it again can be refused (the clinic no longer meets Nabdi's rules): skipped then.
      { key: 'show', target: 'clinic-visible', advanceOn: 'click', optional: true },
    ],
  },
  {
    id: 29,
    key: 'users-permissions',
    module: 'settings',
    pages: ['/settings/users', '/settings/users/permissions'],
    // Invites a user (status «دعوة مرسلة»), then opens the permissions matrix (nothing saved there).
    steps: [
      { key: 'users', route: '/settings/users', target: 'users-table', advanceOn: 'manual' },
      { key: 'invite', target: 'page-primary', advanceOn: 'click' },
      { key: 'name', target: 'invite-name', advanceOn: 'input' },
      { key: 'mobile', target: 'invite-mobile', advanceOn: 'input' },
      { key: 'email', target: 'invite-email', advanceOn: 'input', match: '@' },
      { key: 'role', target: 'invite-role', advanceOn: 'input' },
      { key: 'branches', target: 'invite-branches', advanceOn: 'manual' },
      { key: 'send', target: 'invite-submit', advanceOn: 'gone' },
      { key: 'permissions', target: 'page-secondary', advanceOn: 'route', path: '/settings/users/permissions' },
      { key: 'matrix', target: 'permissions-matrix', advanceOn: 'manual' },
    ],
  },
  {
    id: 30,
    key: 'contract-bank',
    module: 'settings',
    pages: ['/settings/contract', '/settings/bank'],
    // Sends a settlement-account change for Nabdi's check (bank change «pending», with the demo code).
    steps: [
      { key: 'rates', route: '/settings/contract', target: 'contract-rates', advanceOn: 'manual' },
      { key: 'bank', target: 'settings-nav', advanceOn: 'route', path: '/settings/bank' },
      { key: 'account', target: 'bank-account', advanceOn: 'manual' },
      { key: 'change', target: 'bank-change', advanceOn: 'click' },
      { key: 'iban', target: 'bank-iban', advanceOn: 'input', match: '^\\s*SA' },
      { key: 'holder', target: 'bank-holder', advanceOn: 'input' },
      { key: 'letter', target: 'bank-letter', advanceOn: 'manual' },
      { key: 'otp', target: 'bank-otp', advanceOn: 'input', match: '^\\d{6}$' },
      { key: 'submit', target: 'bank-submit', advanceOn: 'gone' },
      { key: 'methods', target: 'bank-methods', advanceOn: 'manual' },
    ],
  },
  {
    id: 31,
    key: 'booking-channels',
    module: 'settings',
    pages: ['/settings/channels'],
    // Switches a branch's online booking off and on again, then copies the booking link.
    steps: [
      { key: 'cards', route: '/settings/channels', target: 'channel-card', advanceOn: 'manual' },
      { key: 'off', target: 'channel-online', advanceOn: 'click' },
      { key: 'on', target: 'channel-online', advanceOn: 'click' },
      { key: 'copy', target: 'channel-copy', advanceOn: 'click' },
    ],
  },
  {
    id: 32,
    key: 'notification-prefs',
    module: 'settings',
    pages: ['/settings/notifications'],
    // Switches one notification channel off and on again, and sets quiet hours (the user's own prefs).
    steps: [
      { key: 'scope', route: '/settings/notifications', target: 'prefs-scope', advanceOn: 'manual', needs: 'full' },
      { key: 'matrix', route: '/settings/notifications', target: 'prefs-matrix', advanceOn: 'manual' },
      { key: 'off', target: 'prefs-cell', advanceOn: 'click' },
      { key: 'on', target: 'prefs-cell', advanceOn: 'click' },
      { key: 'quiet', target: 'prefs-quiet-on', advanceOn: 'click' },
      { key: 'from', target: 'prefs-quiet-from', advanceOn: 'input' },
    ],
  },
]
