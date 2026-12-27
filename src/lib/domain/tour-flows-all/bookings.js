// V1.4 every-flow tours · bookings (ids 100–199). Format, access and rules: docs/TOURS.md › "Every-flow tours (V1.4)".
// Each entry: { id, key (unique, kebab-case), module, flow (an existing roles.js FLOWS key: who may run it), read? (true =
// a 'read' partial of that flow may run it too, as a read walk-through), shell? (true = an app-wide tour), pages?, steps }.
// What each tour covers (and what stays with the core tours): docs/tours-inventory/bookings.md.
//
// Browsing tours (List filters, Calendar) use the `no-show` flow: admin, front desk and doctors, the three roles that
// work the bookings pages day to day. No bookings flow has a «يشوف بس» partial, so none of these tours is `read`.

// Compact Filter bar (below 1024): the filters sit in a Bottom Sheet behind the filter icon button and the sheet's own
// «اعرض النتائج» closes it. Both steps are optional: at 1440 neither shows, so they are skipped.
const FILTERS_BUTTON = '[data-slot="filter-bar"] button[aria-haspopup="dialog"]'
// (The show button sits in the sheet's Close, which renames its data-slot to sheet-close / drawer-close.)
const SHEET_SHOW = '[role="dialog"] [data-slot$="footer"] button:not([data-variant="outline"])'
const SEARCH = '[data-slot="filter-bar"] input[type="search"]'
const CHIP = '[data-slot="filter-bar"] [data-slot="filter-chip"]'
// The shared Send-to-patient card (booking page, new booking confirm step): its channel rows and its send button.
const SEND_ROWS = '[data-slot="send-to-patient"] fieldset'
const SEND_BUTTON = '[data-slot="send-to-patient"] [data-slot="button"]:not([data-variant="outline"])'

export const TOURS = [
  {
    id: 100,
    key: 'list-filters',
    module: 'bookings',
    flow: 'no-show',
    pages: ['/bookings/list'],
    // Filters the List by status and period, removes a filter from its chip, searches, then exports what is on screen.
    steps: [
      { key: 'filters', route: '/bookings/list', target: FILTERS_BUTTON, advanceOn: 'click', optional: true, waitFor: 1500 },
      { key: 'status', target: 'bk-filter-status', advanceOn: 'input' },
      { key: 'range', target: 'bk-filter-range', advanceOn: 'input' },
      { key: 'show', target: SHEET_SHOW, advanceOn: 'click', optional: true, waitFor: 1500 },
      { key: 'chips', target: CHIP, advanceOn: 'manual' },
      { key: 'remove', target: `${CHIP} button`, advanceOn: 'click' },
      { key: 'search', target: SEARCH, advanceOn: 'input' },
      { key: 'export', target: 'page-export', advanceOn: 'click' },
    ],
  },
  {
    id: 101,
    key: 'calendar-views',
    module: 'bookings',
    flow: 'no-show',
    pages: ['/bookings/calendar'],
    // Pages the Day view, groups it, switches to Week and Month, opens today from the Month grid, then one booking.
    steps: [
      { key: 'next', route: '/bookings/calendar', target: 'cal-next', advanceOn: 'click' },
      { key: 'today', target: 'cal-today', advanceOn: 'click' },
      // Hidden in a narrow container (the 768 frame draws no Group-by).
      { key: 'group', target: 'cal-group', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'week', target: 'cal-view-week', advanceOn: 'click' },
      { key: 'month', target: 'cal-view-month', advanceOn: 'click' },
      { key: 'day', target: '[role="gridcell"][aria-current="date"] button', advanceOn: 'click' },
      { key: 'block', target: '[data-slot="booking-block"][data-status="confirmed"]', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'detail', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 102,
    key: 'checkin-by-code',
    module: 'bookings',
    flow: 'check-in',
    pages: ['/bookings/check-ins'],
    // The action bar's «سجّل حضور برمز المريض»: no card picked, the code alone finds today's booking (Dana Al-Faifi,
    // 5:00 PM, code 670542 on the demo data) → Waiting. A real change.
    steps: [
      { key: 'open', route: '/bookings/check-ins', target: 'checkins-code', advanceOn: 'click' },
      { key: 'code', target: 'checkin-code', advanceOn: 'input', match: '^\\d{6}$' },
      { key: 'confirm', target: 'checkin-confirm', advanceOn: 'gone' },
      { key: 'waiting', target: 'board-waiting', advanceOn: 'manual' },
    ],
  },
  {
    id: 103,
    key: 'send-in-finish',
    module: 'bookings',
    flow: 'check-in',
    pages: ['/bookings/check-ins'],
    // Sends the first waiting patient in to the doctor, then finishes the newest session (that same patient). Real changes.
    steps: [
      { key: 'sendIn', route: '/bookings/check-ins', target: 'board-sendin', advanceOn: 'click' },
      { key: 'inSession', target: 'board-insession', advanceOn: 'manual' },
      { key: 'finish', target: 'board-finish', advanceOn: 'click' },
      { key: 'done', target: 'board-insession', advanceOn: 'manual' },
    ],
  },
  {
    id: 104,
    key: 'checkin-from-detail',
    module: 'bookings',
    flow: 'check-in',
    pages: ['/bookings/:id'],
    // From the board, opens the first expected patient's booking and checks them in from its page top. A real change.
    steps: [
      { key: 'patient', route: '/bookings/check-ins', target: 'board-patient', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'checkIn', target: 'page-primary', advanceOn: 'click' },
      { key: 'confirm', target: 'checkin-confirm', advanceOn: 'gone', avoid: 'checkin-code' },
      { key: 'status', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 105,
    key: 'open-case-code',
    module: 'bookings',
    flow: 'case-plan',
    pages: ['/bookings/check-ins'],
    // «افتح حالة» with the patient's Nabdi code (Rahaf Al-Sulami, in session, code 850529 on the demo data) → a new
    // draft case. Front desk (open-case-only) may open cases too. A real change.
    steps: [
      { key: 'open', route: '/bookings/check-ins', target: 'checkins-opencase', advanceOn: 'click' },
      { key: 'code', target: 'opencase-code', advanceOn: 'input', match: '^\\d{6}$' },
      { key: 'confirm', target: 'opencase-confirm', advanceOn: 'gone' },
      { key: 'case', target: 'plan-table', advanceOn: 'manual' },
    ],
  },
  {
    id: 106,
    key: 'case-notes-lines',
    module: 'bookings',
    flow: 'case-plan',
    pages: ['/bookings/cases/:id'],
    // On the open case: complaint + diagnosis, a line's sessions, remove a line, save the draft (real changes). Front desk
    // (open-case-only) sees the case only: the first step.
    steps: [
      { key: 'case', route: '/bookings/cases/:case', target: '[data-slot="case-status"]', advanceOn: 'manual' },
      { key: 'complaint', target: 'case-complaint', advanceOn: 'input', needs: 'full' },
      { key: 'diagnosis', target: 'case-diagnosis', advanceOn: 'input', needs: 'full' },
      { key: 'qty', target: 'plan-qty', advanceOn: 'input', match: '^[1-9]\\d*$', needs: 'full' },
      { key: 'remove', target: 'plan-remove', advanceOn: 'click', needs: 'full' },
      { key: 'removeConfirm', target: 'removeservice-confirm', advanceOn: 'gone', needs: 'full' },
      { key: 'save', target: 'page-secondary', advanceOn: 'click', needs: 'full' },
    ],
  },
  {
    id: 107,
    key: 'plan-follow-up',
    module: 'bookings',
    flow: 'case-plan',
    pages: ['/bookings/cases/:id'],
    // After the plan goes to the patient: where it is, «ذكّر المريض», then «عدّل الخطة» (a new version to send). Real
    // changes. Front desk (open-case-only) gets the first step.
    steps: [
      { key: 'plan', route: '/bookings/cases/:case', target: 'plan-table', advanceOn: 'manual' },
      { key: 'send', target: 'page-primary', advanceOn: 'click', needs: 'full' },
      { key: 'sendConfirm', target: 'sendplan-confirm', advanceOn: 'gone', needs: 'full' },
      { key: 'track', target: 'case-track', advanceOn: 'manual', needs: 'full' },
      { key: 'remind', target: 'page-primary', advanceOn: 'click', needs: 'full' },
      { key: 'edit', target: 'page-secondary', advanceOn: 'click', needs: 'full' },
      { key: 'editing', target: 'plan-table', advanceOn: 'manual', needs: 'full' },
    ],
  },
  {
    id: 108,
    key: 'pay-by-code',
    module: 'bookings',
    flow: 'pay-at-clinic',
    pages: ['/bookings/cases/:id/pay'],
    // The QR payment code: a new code, then (demo only: explained elsewhere) «المريض دفع (مدى)» → the case turns paid.
    steps: [
      { key: 'code', route: '/bookings/cases/:payCase/pay', target: 'pay-code', advanceOn: 'manual' },
      { key: 'newCode', target: 'pay-code-new', advanceOn: 'click' },
      { key: 'simulate', target: 'pay-simulate', advanceOn: 'click' },
      { key: 'paid', target: '[data-slot="case-status"]', advanceOn: 'manual', waitFor: 10000 },
    ],
  },
  {
    id: 109,
    key: 'send-booking-details',
    module: 'bookings',
    flow: 'new-booking',
    pages: ['/bookings/:id'],
    // Booking page «أرسل للمريض»: pick the channels, «أرسل التفاصيل», the activity log shows it (the server checks
    // send-details on the new-booking flow). A real send on the demo data.
    steps: [
      { key: 'open', route: '/bookings/list?status=confirmed', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'channels', target: SEND_ROWS, advanceOn: 'manual' },
      { key: 'send', target: SEND_BUTTON, advanceOn: 'click' },
      { key: 'activity', target: 'booking-activity', advanceOn: 'manual' },
    ],
  },
  {
    id: 110,
    key: 'withdraw-offer',
    module: 'bookings',
    flow: 'offer-time-booking',
    pages: ['/bookings/:id'],
    // v1.3: NB-B-4810 waits for the patient to pick a suggested time; the user withdraws the suggestion and the booking
    // keeps its old time. A real change.
    steps: [
      { key: 'open', route: '/bookings/list?q=NB-B-4810', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'card', target: 'offer-card', advanceOn: 'manual' },
      { key: 'withdraw', target: 'offer-withdraw', advanceOn: 'click' },
      { key: 'confirm', target: 'offer-withdraw-confirm', advanceOn: 'gone' },
      { key: 'status', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 111,
    key: 'cancel-waiting',
    module: 'bookings',
    flow: 'reschedule-cancel',
    pages: ['/bookings/:id'],
    // v1.3: NB-B-4810 waits for the patient; «ألغِ الحين» cancels without waiting, the refund goes where the offer said.
    steps: [
      { key: 'open', route: '/bookings/list?q=NB-B-4810', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'cancelNow', target: 'offer-cancel-now', advanceOn: 'click' },
      { key: 'reason', target: 'cancel-reason', advanceOn: 'input' },
      { key: 'destination', target: 'offer-destination', advanceOn: 'manual', optional: true },
      { key: 'confirm', target: 'cancel-confirm', advanceOn: 'gone' },
      { key: 'status', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 112,
    key: 'cancel-refund',
    module: 'bookings',
    flow: 'reschedule-cancel',
    pages: ['/bookings/:id'],
    // Cancels a booking paid online (NB-B-4581, Turki Al-Otaibi, paid by mada) with a reason and a note, the money back
    // to the card; the payment card turns «مسترجع». A real change.
    steps: [
      { key: 'open', route: '/bookings/list?q=NB-B-4581', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'cancel', target: 'booking-cancel', advanceOn: 'open', selector: '[data-tour="offer-choice-cancel"]' },
      { key: 'choose', target: 'offer-choice-cancel', advanceOn: 'click' },
      { key: 'reason', target: 'cancel-reason', advanceOn: 'input' },
      { key: 'note', target: 'cancel-note', advanceOn: 'input', optional: true },
      // Optional: a booking with nothing paid online has no destination to pick (and an explained step under an open
      // dialog folds the card to a pill with no Next).
      { key: 'card', target: 'offer-destination-original', advanceOn: 'click', optional: true },
      { key: 'confirm', target: 'cancel-confirm', advanceOn: 'gone' },
      { key: 'refund', target: 'booking-payment', advanceOn: 'manual' },
    ],
  },
  {
    id: 113,
    key: 'new-booking-search',
    module: 'bookings',
    flow: 'new-booking',
    pages: ['/bookings/new'],
    // The New booking form beyond the core tour: search the patient, set «طريقة الحجز» and a note for the doctor, choose
    // where the details go. Writes a booking.
    steps: [
      { key: 'search', route: '/bookings/new', target: 'booking-patient-search', advanceOn: 'input' },
      // The cards, not the list: the list is a two-column grid, and a press between the cards picks nobody (with one
      // search result the list's middle is that gap). The ring sits on the first card; any card ends the step.
      { key: 'patient', target: '[data-tour="booking-patient-list"] [role="radio"]', advanceOn: 'click' },
      { key: 'toService', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'service', target: '[data-tour="booking-service-list"] [role="radio"]', advanceOn: 'click' },
      { key: 'toDoctor', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'doctor', target: '[data-tour="booking-doctor-list"] [role="radio"]', advanceOn: 'click' },
      { key: 'toTime', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'slot', target: '[data-tour="booking-time"] [data-slot="time-slot"]:not([aria-disabled="true"])', advanceOn: 'click' },
      // Explained, not pressed: the time slots are worked out for walk-in, and the server refuses a slot once the
      // channel is switched to online / Nabdi (slotUnavailable) -- so the tour keeps «حضوري».
      { key: 'channel', target: 'booking-channel', advanceOn: 'manual' },
      { key: 'note', target: 'booking-note', advanceOn: 'input', optional: true },
      { key: 'toConfirm', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'notify', target: SEND_ROWS, advanceOn: 'manual' },
      { key: 'book', target: 'booking-confirm', advanceOn: 'gone' },
      { key: 'booked', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
]
