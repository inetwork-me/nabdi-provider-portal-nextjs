// Guided tours v2 · shell tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const SHELL_TOURS = [
  {
    id: 0,
    key: 'firstDay',
    module: 'shell',
    pages: ['/'],
    // Pilot (v2, authored): a walk round the shell. Nothing is written except the branch the user may pick.
    steps: [
      { key: 'nav', route: '/', target: 'nav', advanceOn: 'manual', placement: 'end' },
      { key: 'branch', target: 'branch-switcher', advanceOn: 'click' },
      { key: 'status', target: 'bookings-status', advanceOn: 'manual', needs: 'pause-bookings' },
      { key: 'bell', target: 'notifications-bell', advanceOn: 'route', path: '/notifications' },
      { key: 'account', target: 'user-menu', advanceOn: 'click' },
      { key: 'help', target: 'nav-help', advanceOn: 'route', path: '/help' },
      { key: 'tours', route: '/help', target: 'help-tours', advanceOn: 'manual' },
    ],
  },
  {
    id: 1,
    key: 'pause-bookings',
    module: 'shell',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/', target: 'bookings-status', advanceOn: 'manual' },
      { key: '2', route: '/', target: 'pause-options', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '3', route: '/', target: 'pause-confirm', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '4', route: '/', target: 'paused-banner', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
]
