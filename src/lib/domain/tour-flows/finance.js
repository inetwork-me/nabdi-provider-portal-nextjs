// Guided tours v2 · finance tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2): every step where the user acts waits for the real control; writes land on the demo data.

// The shared Send-to-patient block takes no extra props: its Send button is reached through the wrapper (raw selector).
const SEND_NOW = '[data-tour="send-channels"] [data-slot="send-to-patient"] [data-slot="button"]'

export const FINANCE_TOURS = [
  {
    id: 22,
    key: 'settlement',
    module: 'finance',
    pages: ['/finance', '/finance/settlements/:id'],
    // Downloads a week's PDF, opens a closed week and sends Nabdi a note on it (settlementIssues).
    steps: [
      { key: 'weeks', route: '/finance', target: 'settle-weeks', advanceOn: 'manual' },
      // A branch-scoped admin has no whole-hospital bank card: skipped for them.
      { key: 'bank', target: 'settle-bank', advanceOn: 'manual', optional: true },
      { key: 'pdf', target: 'settle-pdf', advanceOn: 'click' },
      { key: 'week', target: 'settle-week', advanceOn: 'click' },
      // Below 1024 the button sits in the ⋯ menu: the step ends when the dialog opens, whichever way it was opened.
      { key: 'issue', target: 'page-secondary', advanceOn: 'open', selector: '[data-tour="issue-type"]' },
      { key: 'type', target: 'issue-type', advanceOn: 'input' },
      { key: 'details', target: 'issue-details', advanceOn: 'input' },
      { key: 'send', target: 'issue-send', advanceOn: 'gone' },
    ],
  },
  {
    id: 23,
    key: 'invoices',
    module: 'finance',
    pages: ['/finance/invoices', '/finance/invoices/:id'],
    // Opens the newest invoice and sends it to the patient through the Send-to-patient block (a send is recorded).
    steps: [
      { key: 'open', route: '/finance/invoices', target: 'invoice-row', advanceOn: 'route', path: '/finance/invoices/:invoice' },
      { key: 'channels', target: 'send-channels', advanceOn: 'manual' },
      { key: 'send', target: SEND_NOW, advanceOn: 'click' },
    ],
  },
  {
    id: 24,
    key: 'refund',
    module: 'finance',
    pages: ['/finance/payments'],
    // Approves the first waiting refund request, then refunds part of the newest invoice.
    steps: [
      { key: 'requests', route: '/finance/payments', target: 'refund-request', advanceOn: 'manual' },
      { key: 'approve', target: 'refund-approve', advanceOn: 'click' },
      { key: 'approveConfirm', target: 'refund-approve-confirm', advanceOn: 'gone' },
      { key: 'invoices', target: 'tab-invoices', advanceOn: 'route', path: '/finance/invoices' },
      { key: 'open', target: 'invoice-row', advanceOn: 'route', path: '/finance/invoices/:invoice' },
      { key: 'refund', target: 'page-secondary', advanceOn: 'open', selector: '[data-tour="refund-amount"]' },
      { key: 'amount', target: 'refund-amount', advanceOn: 'input', match: '\\d' },
      { key: 'reason', target: 'refund-reason', advanceOn: 'input' },
      { key: 'confirm', target: 'refund-confirm', advanceOn: 'gone' },
    ],
  },
  {
    id: 25,
    key: 'reports',
    module: 'finance',
    pages: ['/finance/statements'],
    // Reads the statements and the channel chart, then downloads a statement (PDF print view or Excel file).
    steps: [
      { key: 'docs', route: '/finance/statements', target: 'report-range', advanceOn: 'manual' },
      { key: 'channels', target: 'report-channels', advanceOn: 'manual' },
      { key: 'export', target: 'page-primary', advanceOn: 'click' },
      { key: 'type', target: 'statement-type', advanceOn: 'input' },
      { key: 'format', target: 'statement-format', advanceOn: 'manual' },
      { key: 'download', target: 'statement-submit', advanceOn: 'gone' },
    ],
  },
]
