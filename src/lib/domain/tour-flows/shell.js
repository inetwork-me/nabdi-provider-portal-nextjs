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
    // v2 authored: pauses Nabdi bookings for the branch, then resumes them (the demo branch ends accepting again).
    // The duration choice and the confirm are one step (the card keeps off the options): a press on a `gone` button
    // straight from a Next-able step happens before that step starts listening for it.
    steps: [
      { key: 'status', route: '/', target: 'bookings-status', advanceOn: 'click' },
      { key: 'confirm', target: 'pause-confirm', advanceOn: 'gone', avoid: 'pause-options' },
      { key: 'banner', target: 'paused-banner', advanceOn: 'manual' },
      { key: 'resume', target: 'paused-resume', advanceOn: 'click' },
    ],
  },
]
