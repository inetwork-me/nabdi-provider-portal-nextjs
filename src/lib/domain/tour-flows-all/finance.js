// V1.4 every-flow tours · finance (ids 500–599). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// The core finance tours (settlement, invoices, refund, reports) stay in tour-flows/finance.js; these cover the rest of
// the Finance tabs (inventory: docs/tours-inventory/finance.md).

// The invoices filter bar is the shared FilterBar (no extra props): its search field and Reset button by selector.
const INVOICE_SEARCH = '[data-slot="filter-bar"] input'
const FILTER_RESET = '[data-slot="filter-bar"] [data-slot="button"][data-variant="outline"]'
// A session row of the settlement detail that opens its invoice (both layouts; the visible one is used).
const SETTLE_LINE = '[data-tour="settle-lines"] a[href*="/finance/invoices/"]'

export const TOURS = [
  {
    id: 500,
    key: 'settlement-overview',
    module: 'finance',
    flow: 'settlement',
    pages: ['/finance'],
    // Read only: the four numbers, how patients pay, then every week («كل التسويات») and back to the last 6.
    steps: [
      { key: 'stats', route: '/finance', target: 'settle-stats', advanceOn: 'manual' },
      { key: 'collect', target: 'settle-collect', advanceOn: 'manual' },
      { key: 'all', target: 'settle-all', advanceOn: 'route', path: '/finance?all=1' },
      { key: 'weeks', target: 'settle-weeks', advanceOn: 'manual' },
      { key: 'recent', target: 'settle-all', advanceOn: 'click' },
    ],
  },
  {
    id: 501,
    key: 'settlement-detail',
    module: 'finance',
    flow: 'settlement',
    pages: ['/finance/settlements/:id'],
    // Opens a closed week, reads its numbers, downloads its PDF, then opens one session's invoice.
    steps: [
      { key: 'open', route: '/finance', target: 'settle-week', advanceOn: 'click' },
      { key: 'stats', target: 'settle-detail-stats', advanceOn: 'manual' },
      { key: 'lines', target: 'settle-lines', advanceOn: 'manual' },
      { key: 'breakdown', target: 'settle-breakdown', advanceOn: 'manual' },
      { key: 'transfer', target: 'settle-transfer', advanceOn: 'manual' },
      { key: 'pdf', target: 'page-primary', advanceOn: 'click' },
      { key: 'invoice', target: SETTLE_LINE, advanceOn: 'click', needs: 'invoices', optional: true },
    ],
  },
  {
    id: 502,
    key: 'invoices-search',
    module: 'finance',
    flow: 'invoices',
    pages: ['/finance/invoices'],
    // Search and filters only change the list (the URL), nothing is written.
    steps: [
      { key: 'search', route: '/finance/invoices', target: INVOICE_SEARCH, advanceOn: 'input' },
      { key: 'range', target: 'invoices-range', advanceOn: 'input' },
      { key: 'status', target: 'invoices-status', advanceOn: 'input' },
      // Hidden below 1024 (in the Filters sheet there): skipped then.
      { key: 'method', target: 'invoices-method', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'reset', target: FILTER_RESET, advanceOn: 'click' },
    ],
  },
  {
    id: 503,
    key: 'invoice-send-row',
    module: 'finance',
    flow: 'invoices',
    pages: ['/finance/invoices'],
    // Sends the newest invoice to the patient straight from the list (a send is recorded).
    steps: [
      { key: 'send', route: '/finance/invoices', target: 'invoice-send', advanceOn: 'click' },
      // Ticks are the user's: channels already used start unticked (Send stays off until one is ticked).
      { key: 'channels', target: 'send-dialog-channels', advanceOn: 'input', optional: true },
      { key: 'confirm', target: 'send-dialog-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 504,
    key: 'invoice-pdf-row',
    module: 'finance',
    flow: 'invoices',
    pages: ['/finance/invoices'],
    // Downloads an invoice PDF from the row's ⋯ menu (opens the A4 print view), then opens the invoice from the same menu.
    steps: [
      { key: 'more', route: '/finance/invoices', target: 'invoice-more', advanceOn: 'click' },
      { key: 'pdf', target: 'invoice-menu-pdf', advanceOn: 'click' },
      { key: 'again', target: 'invoice-more', advanceOn: 'click' },
      { key: 'open', target: 'invoice-menu-open', advanceOn: 'route', path: '/finance/invoices/:invoice' },
    ],
  },
  {
    id: 505,
    key: 'invoice-detail',
    module: 'finance',
    flow: 'invoices',
    pages: ['/finance/invoices/:id'],
    // Opens an invoice, reads the payment card, prints it and downloads it as PDF (nothing is written).
    steps: [
      { key: 'open', route: '/finance/invoices', target: 'invoice-row', advanceOn: 'route', path: '/finance/invoices/:invoice' },
      { key: 'payment', target: 'invoice-payment', advanceOn: 'manual' },
      { key: 'print', target: 'invoice-print', advanceOn: 'click' },
      { key: 'pdf', target: 'invoice-pdf', advanceOn: 'click' },
    ],
  },
  {
    id: 506,
    key: 'invoice-send-dialog',
    module: 'finance',
    flow: 'invoices',
    pages: ['/finance/invoices/:id'],
    // From an open invoice: «أرسل للمريض» at the top opens the send dialog (a send is recorded).
    steps: [
      { key: 'open', route: '/finance/invoices', target: 'invoice-row', advanceOn: 'route', path: '/finance/invoices/:invoice' },
      { key: 'send', target: 'page-primary', advanceOn: 'click' },
      // Ticks are the user's: channels already used start unticked (Send stays off until one is ticked).
      { key: 'channels', target: 'send-dialog-channels', advanceOn: 'input', optional: true },
      { key: 'confirm', target: 'send-dialog-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 507,
    key: 'refund-full-row',
    module: 'finance',
    flow: 'refund',
    pages: ['/finance/invoices'],
    // Refunds the whole of the newest invoice from the row's ⋯ menu (a credit note; the patient is told).
    steps: [
      { key: 'more', route: '/finance/invoices', target: 'invoice-more', advanceOn: 'click' },
      { key: 'refund', target: 'invoice-menu-refund', advanceOn: 'click' },
      // «المبلغ كامل» (picked by default unless the invoice was partly refunded before).
      { key: 'kind', target: 'refund-kind', advanceOn: 'manual' },
      { key: 'reason', target: 'refund-reason', advanceOn: 'input' },
      { key: 'confirm', target: 'refund-confirm', advanceOn: 'gone' },
    ],
  },
  {
    id: 508,
    key: 'refund-decline',
    module: 'finance',
    flow: 'refund',
    pages: ['/finance/payments'],
    // Declines a waiting refund request with a reason and a message to the patient.
    steps: [
      { key: 'request', route: '/finance/payments', target: 'refund-request', advanceOn: 'manual' },
      { key: 'decline', target: 'refund-decline', advanceOn: 'click' },
      { key: 'reason', target: 'decline-reason', advanceOn: 'input' },
      { key: 'message', target: 'decline-message', advanceOn: 'input' },
      { key: 'confirm', target: 'decline-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 509,
    key: 'payments-list',
    module: 'finance',
    flow: 'refund',
    pages: ['/finance/payments'],
    // Read only: the payment transactions, another period, and the invoice behind a payment.
    steps: [
      { key: 'table', route: '/finance/payments', target: 'payments-table', advanceOn: 'manual' },
      { key: 'range', target: 'payments-range', advanceOn: 'input' },
      { key: 'open', target: '[data-tour="payments-table"] a[href*="/finance/invoices/"]', advanceOn: 'click', optional: true },
    ],
  },
  {
    id: 510,
    key: 'statement-card',
    module: 'finance',
    flow: 'reports',
    pages: ['/finance/statements'],
    // Downloads a one-format statement at once, then a two-format one as Excel through the dialog.
    steps: [
      { key: 'direct', route: '/finance/statements', target: 'statement-card-direct', advanceOn: 'click' },
      { key: 'dialog', target: 'statement-card-dialog', advanceOn: 'click' },
      { key: 'format', target: 'statement-format', advanceOn: 'manual' },
      { key: 'download', target: 'statement-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 511,
    key: 'statement-custom',
    module: 'finance',
    flow: 'reports',
    pages: ['/finance', '/finance/invoices', '/finance/payments'],
    // «حمّل كشف» from any Finance tab: a type, the period, one branch and the format.
    steps: [
      { key: 'open', route: '/finance', target: 'page-primary', advanceOn: 'click' },
      { key: 'type', target: 'statement-type', advanceOn: 'input' },
      { key: 'period', target: 'statement-from', advanceOn: 'manual' },
      { key: 'branch', target: 'statement-branch', advanceOn: 'input' },
      { key: 'format', target: 'statement-format', advanceOn: 'manual' },
      { key: 'download', target: 'statement-submit', advanceOn: 'gone' },
    ],
  },
  {
    id: 512,
    key: 'revenue-charts',
    module: 'finance',
    flow: 'reports',
    pages: ['/finance/statements'],
    // Read only: revenue by service and by booking channel, for another month (the URL only).
    steps: [
      { key: 'services', route: '/finance/statements', target: 'report-services', advanceOn: 'manual' },
      { key: 'month', target: 'report-services', advanceOn: 'input' },
      { key: 'channels', target: 'report-channels', advanceOn: 'manual' },
    ],
  },
]
