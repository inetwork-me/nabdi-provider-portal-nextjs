// Guided tours v2 · reviews tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2, builder C): both tours write on the demo data (a published reply, a report sent to Nabdi).

export const REVIEWS_TOURS = [
  {
    id: 26,
    key: 'reply-review',
    module: 'reviews',
    pages: ['/reviews'],
    // Publishes a real reply on the first awaiting review (the composer is open on it).
    steps: [
      { key: 'awaiting', route: '/reviews', target: 'tab-awaiting', advanceOn: 'route', path: '/reviews?tab=awaiting' },
      { key: 'review', target: 'review-card', advanceOn: 'manual' },
      { key: 'write', target: 'review-composer', advanceOn: 'input' },
      { key: 'send', target: 'review-send', advanceOn: 'click' },
    ],
  },
  {
    id: 27,
    key: 'report-review',
    module: 'reviews',
    // Reports the first review in «الكل» to Nabdi for real, then opens «المُبلّغ عنها».
    steps: [
      { key: 'review', route: '/reviews', target: 'review-card', advanceOn: 'manual' },
      { key: 'report', target: 'review-report', advanceOn: 'click' },
      { key: 'reason', target: 'report-reason', advanceOn: 'manual', optional: true },
      { key: 'send', target: 'report-send', advanceOn: 'gone', optional: true },
      { key: 'reported', target: 'tab-reported', advanceOn: 'route', path: '/reviews?tab=reported' },
    ],
  },
]
