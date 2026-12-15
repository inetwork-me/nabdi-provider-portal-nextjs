// Guided tours v2 · services tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const SERVICES_TOURS = [
  {
    id: 14,
    key: 'edit-service',
    module: 'services',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/services', target: 'tab-mine', advanceOn: 'manual' },
      { key: '2', route: '/services', target: 'page-primary', advanceOn: 'manual' },
      { key: '3', route: '/services', target: 'service-sheet', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '4', route: '/services', target: 'service-menu', advanceOn: 'manual' },
      { key: '5', route: '/services', target: 'tab-pending', advanceOn: 'manual' },
    ],
  },
  {
    id: 15,
    key: 'hide-service',
    module: 'services',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/services', target: 'service-visible', advanceOn: 'manual' },
      { key: '2', route: '/services', target: 'service-menu', advanceOn: 'manual' },
      { key: '3', route: '/services', target: 'tab-log', advanceOn: 'manual' },
    ],
  },
]
