// V1.4 every-flow tours · reviews (ids 600–699). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// Inventory (what exists in the module, and which tour covers it): docs/tours-inventory/reviews.md.
// reply-review: admin (all reviews) · doctor (own reviews). report-review (Reported tab): admin.

export const TOURS = [
  {
    id: 600,
    key: 'review-filters',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // Reads the summary, filters by stars (and doctor / sort where shown), searches, ends on «حسب الطبيب والممارس».
    steps: [
      { key: 'summary', route: '/reviews', target: 'reviews-summary', advanceOn: 'manual' },
      { key: 'rating', target: 'review-rating', advanceOn: 'input' },
      { key: 'doctor', target: 'review-doctor', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'sort', target: 'review-sort', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'search', target: '[data-slot="filter-bar"] input', advanceOn: 'input' },
      { key: 'byDoctor', target: 'reviews-by-doctor', advanceOn: 'manual' },
    ],
  },
  {
    id: 601,
    key: 'reply-from-list',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // «رد» on the first review in «الكل» that has no reply yet: writes the reply in the dialog and publishes it.
    steps: [
      { key: 'reply', route: '/reviews', target: 'review-reply', advanceOn: 'click' },
      { key: 'text', target: 'reply-text', advanceOn: 'input' },
      { key: 'post', target: 'reply-post', advanceOn: 'gone' },
    ],
  },
  {
    id: 602,
    key: 'edit-reply',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // «عدّل الرد» on the first review that has a reply: changes the text and saves it.
    steps: [
      { key: 'edit', route: '/reviews', target: 'review-edit', advanceOn: 'click' },
      { key: 'text', target: 'reply-text', advanceOn: 'input' },
      { key: 'save', target: 'reply-post', advanceOn: 'gone' },
    ],
  },
  {
    id: 603,
    key: 'delete-reply',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // ⋯ → «احذف الرد» on the first review with a reply; the review stays, the reply goes.
    steps: [
      { key: 'more', route: '/reviews', target: 'review-more', advanceOn: 'click' },
      { key: 'delete', target: 'review-delete', advanceOn: 'click' },
      { key: 'confirm', target: 'delete-reply-confirm', advanceOn: 'gone' },
    ],
  },
  {
    id: 604,
    key: 'copy-review-link',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // ⋯ → «انسخ الرابط»: the link opens this review on the Nabdi profile.
    steps: [
      { key: 'more', route: '/reviews', target: 'review-more', advanceOn: 'click' },
      { key: 'copy', target: 'review-copy-link', advanceOn: 'click' },
      { key: 'done', target: 'reviews-summary', advanceOn: 'manual' },
    ],
  },
  {
    id: 605,
    key: 'quick-reply',
    module: 'reviews',
    flow: 'reply-review',
    pages: ['/reviews'],
    // Awaiting tab: fills the open composer from a ready reply («شكر»), chooses whether to tell the patient, publishes.
    steps: [
      { key: 'awaiting', route: '/reviews?tab=awaiting', target: 'review-composer', advanceOn: 'manual' },
      { key: 'quick', target: 'composer-quick', advanceOn: 'click' },
      { key: 'notify', target: '[data-tour="review-composer"] [role=checkbox]', advanceOn: 'input' },
      { key: 'post', target: 'review-send', advanceOn: 'click' },
    ],
  },
  {
    id: 606,
    key: 'withdraw-report',
    module: 'reviews',
    flow: 'report-review',
    pages: ['/reviews'],
    // Reported tab: what Nabdi removes, then «اسحب البلاغ» on a report still under review.
    steps: [
      { key: 'policy', route: '/reviews?tab=reported', target: 'reviews-policy', advanceOn: 'manual' },
      { key: 'withdraw', target: 'report-withdraw', advanceOn: 'click' },
      { key: 'all', target: 'tab-all', advanceOn: 'click' },
    ],
  },
  {
    id: 607,
    key: 'reply-reported',
    module: 'reviews',
    flow: 'report-review',
    pages: ['/reviews'],
    // A report Nabdi declined (the review stays): reply to it publicly instead.
    steps: [
      { key: 'reply', route: '/reviews?tab=reported', target: 'reported-reply', advanceOn: 'click' },
      { key: 'text', target: 'reply-text', advanceOn: 'input' },
      { key: 'post', target: 'reply-post', advanceOn: 'gone' },
    ],
  },
]
