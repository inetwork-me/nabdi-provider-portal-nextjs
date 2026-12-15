// Guided tours v2 · reviews tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const REVIEWS_TOURS = [
  {
    id: 26,
    key: 'reply-review',
    module: 'reviews',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/reviews?tab=awaiting', target: 'tab-awaiting', advanceOn: 'manual' },
      { key: '2', route: '/reviews?tab=awaiting', target: 'review-card', advanceOn: 'manual' },
      { key: '3', route: '/reviews?tab=awaiting', target: 'review-composer', advanceOn: 'manual' },
      { key: '4', route: '/reviews?tab=awaiting', target: 'review-send', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 27,
    key: 'report-review',
    module: 'reviews',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/reviews', target: 'review-card', advanceOn: 'manual' },
      { key: '2', route: '/reviews', target: 'review-report', advanceOn: 'manual' },
      { key: '3', route: '/reviews', target: 'report-reason', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '4', route: '/reviews', target: 'tab-reported', advanceOn: 'manual' },
    ],
  },
]
