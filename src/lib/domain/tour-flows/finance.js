// Guided tours v2 · finance tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const FINANCE_TOURS = [
  {
    id: 22,
    key: 'settlement',
    module: 'finance',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/finance', target: 'tab-settlements', advanceOn: 'manual' },
      { key: '2', route: '/finance', target: 'settle-weeks', advanceOn: 'manual' },
      { key: '3', route: '/finance', target: 'settle-bank', advanceOn: 'manual' },
      { key: '4', route: '/finance', target: 'settle-pdf', advanceOn: 'manual' },
      { key: '5', route: '/finance/settlements/:week', target: 'page-secondary', advanceOn: 'manual' },
    ],
  },
  {
    id: 23,
    key: 'invoices',
    module: 'finance',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/finance/invoices', target: 'tab-invoices', advanceOn: 'manual' },
      { key: '2', route: '/finance/invoices', target: 'invoice-row', advanceOn: 'manual' },
      { key: '3', route: '/finance/invoices', target: 'invoice-actions', advanceOn: 'manual' },
      { key: '4', route: '/finance/invoices/:invoice', target: 'page-primary', advanceOn: 'manual' },
      { key: '5', route: '/finance/invoices/:invoice', target: 'send-channels', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 24,
    key: 'refund',
    module: 'finance',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/finance/payments', target: 'tab-payments', advanceOn: 'manual' },
      { key: '2', route: '/finance/payments', target: 'refund-request', advanceOn: 'manual' },
      { key: '3', route: '/finance/payments', target: 'refund-approve', advanceOn: 'manual' },
      { key: '4', route: '/finance/payments', target: 'refund-form', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
  {
    id: 25,
    key: 'reports',
    module: 'finance',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/finance/statements', target: 'tab-statements', advanceOn: 'manual' },
      { key: '2', route: '/finance/statements', target: 'report-range', advanceOn: 'manual' },
      { key: '3', route: '/finance/statements', target: 'report-channels', advanceOn: 'manual' },
      { key: '4', route: '/finance/statements', target: 'page-primary', advanceOn: 'manual' },
      { key: '5', route: '/finance/statements', target: 'statement-format', advanceOn: 'manual', optional: true, waitFor: 1500 },
    ],
  },
]
