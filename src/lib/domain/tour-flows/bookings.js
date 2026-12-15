// Guided tours v2 · bookings tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const BOOKINGS_TOURS = [
  {
    id: 2,
    key: 'reply-request',
    module: 'bookings',
    pages: ['/bookings'],
    // Pilot (v2, authored): accepts the first waiting request and declines the next one, for real on the demo data.
    steps: [
      { key: 'requests', route: '/bookings', target: 'tab-requests', advanceOn: 'manual' },
      { key: 'countdown', target: 'request-countdown', advanceOn: 'manual' },
      { key: 'accept', target: 'request-accept', advanceOn: 'click' },
      { key: 'decline', target: 'request-decline', advanceOn: 'click' },
      { key: 'reason', target: 'decline-reasons', advanceOn: 'manual' },
      { key: 'confirm', target: 'decline-confirm', advanceOn: 'gone' },
      { key: 'list', target: 'tab-list', advanceOn: 'route', path: '/bookings/list' },
    ],
  },
  {
    id: 3,
    key: 'new-booking',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings', target: 'page-primary', advanceOn: 'manual' },
      { key: '2', route: '/bookings/new', target: 'booking-patient', advanceOn: 'manual' },
      { key: '3', route: '/bookings/new', target: 'booking-service', advanceOn: 'manual' },
      { key: '4', route: '/bookings/new', target: 'booking-doctor', advanceOn: 'manual' },
      { key: '5', route: '/bookings/new', target: 'booking-time', advanceOn: 'manual' },
      { key: '6', route: '/bookings/new', target: 'booking-confirm', advanceOn: 'manual' },
    ],
  },
  {
    id: 4,
    key: 'reschedule-cancel',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings/list', target: 'tab-list', advanceOn: 'manual' },
      { key: '2', route: '/bookings/list', target: 'booking-row', advanceOn: 'manual' },
      { key: '3', route: '/bookings/:booking', target: 'page-secondary', advanceOn: 'manual' },
      { key: '4', route: '/bookings/:booking', target: 'booking-cancel', advanceOn: 'manual' },
      { key: '5', route: '/bookings/:booking', target: 'cancel-confirm', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 5,
    key: 'check-in',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings/check-ins', target: 'tab-checkIns', advanceOn: 'manual' },
      { key: '2', route: '/bookings/check-ins', target: 'board-expected', advanceOn: 'manual' },
      { key: '3', route: '/bookings/check-ins', target: 'board-checkin', advanceOn: 'manual' },
      { key: '4', route: '/bookings/check-ins', target: 'checkin-code', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '5', route: '/bookings/check-ins', target: 'board-waiting', advanceOn: 'manual' },
    ],
  },
  {
    id: 6,
    key: 'no-show',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings/check-ins', target: 'board-expected', advanceOn: 'manual' },
      { key: '2', route: '/bookings/check-ins', target: 'board-noshow', advanceOn: 'manual' },
      { key: '3', route: '/bookings/check-ins', target: 'noshow-confirm', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 7,
    key: 'case-plan',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings/check-ins', target: 'board-insession', advanceOn: 'manual' },
      { key: '2', route: '/bookings/check-ins', target: 'board-case', advanceOn: 'manual' },
      { key: '3', route: '/bookings/cases/:case', target: 'plan-add', advanceOn: 'manual', needs: 'full' },
      { key: '4', route: '/bookings/cases/:case', target: 'plan-table', advanceOn: 'manual', needs: 'full' },
      { key: '5', route: '/bookings/cases/:case', target: 'page-secondary', advanceOn: 'manual', needs: 'full' },
      { key: '6', route: '/bookings/cases/:case', target: 'page-primary', advanceOn: 'manual', needs: 'full' },
    ],
  },
  {
    id: 8,
    key: 'pay-at-clinic',
    module: 'bookings',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/bookings/cases/:payCase/pay', target: 'pay-code', advanceOn: 'manual' },
      { key: '2', route: '/bookings/cases/:payCase/pay', target: 'pay-newcode', advanceOn: 'manual' },
      { key: '3', route: '/bookings/cases/:payCase/pay', target: 'pay-cash', advanceOn: 'manual' },
      { key: '4', route: '/bookings/cases/:payCase/pay', target: 'cash-amount', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
]
