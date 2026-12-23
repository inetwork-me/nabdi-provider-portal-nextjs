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
    pages: ['/bookings/new'],
    // v2 authored: books a walk-in for a patient through the 5-step form, for real on the demo data (a new booking).
    steps: [
      { key: 'new', route: '/bookings', target: 'page-primary', advanceOn: 'route', path: '/bookings/new' },
      { key: 'patient', target: 'booking-patient-list', advanceOn: 'click' },
      { key: 'toService', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'service', target: 'booking-service-list', advanceOn: 'click' },
      { key: 'toDoctor', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'doctor', target: 'booking-doctor-list', advanceOn: 'click' },
      { key: 'toTime', target: 'booking-confirm', advanceOn: 'click' },
      // A free time slot (booked ones are aria-disabled and stay clickable, so they must not count); the ring sits on the
      // first free one, a click on any free one ends the step.
      { key: 'slot', target: '[data-tour="booking-time"] [data-slot="time-slot"]:not([aria-disabled="true"])', advanceOn: 'click' },
      { key: 'toConfirm', target: 'booking-confirm', advanceOn: 'click' },
      { key: 'book', target: 'booking-confirm', advanceOn: 'gone' },
      { key: 'booked', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
  {
    id: 4,
    key: 'reschedule-cancel',
    module: 'bookings',
    pages: ['/bookings/list', '/bookings/:id'],
    // v2 authored: opens the first confirmed booking, moves it to another slot, then cancels it (real changes).
    steps: [
      // The row is a stretched link over the cells, so the click lands on the link, not on the ringed cell: the step ends
      // when the booking page shows.
      { key: 'open', route: '/bookings/list?status=confirmed', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      // Below 1024 «غيّر الموعد» sits in the ⋯ menu: the step ends when the dialog's slots show, however it was opened.
      { key: 'reschedule', target: 'page-secondary', advanceOn: 'open', selector: '[data-tour="reschedule-slots"]' },
      { key: 'slot', target: '[data-tour="reschedule-slots"] [data-slot="time-slot"]:not([aria-disabled="true"])', advanceOn: 'click' },
      { key: 'save', target: 'reschedule-save', advanceOn: 'gone' },
      { key: 'cancel', target: 'booking-cancel', advanceOn: 'click' },
      // v1.3: «ألغِ الحجز» opens «Cancel with options» on «اقترح موعد ثاني»; the user picks «ألغِ الموعد» (already picked when
      // it is too late to suggest, so optional).
      { key: 'choose', target: 'offer-choice-cancel', advanceOn: 'click', optional: true },
      { key: 'confirm', target: 'cancel-confirm', advanceOn: 'gone' },
    ],
  },
  {
    id: 5,
    key: 'check-in',
    module: 'bookings',
    // v2 authored: checks in the first expected patient (the booking code is prefilled on the demo) → Waiting.
    steps: [
      { key: 'checkin', route: '/bookings/check-ins', target: 'board-checkin', advanceOn: 'click' },
      { key: 'confirm', target: 'checkin-confirm', advanceOn: 'gone', avoid: 'checkin-code' },
      { key: 'waiting', target: 'board-waiting', advanceOn: 'manual' },
    ],
  },
  {
    id: 6,
    key: 'no-show',
    module: 'bookings',
    // v2 authored: marks the first patient who is 15+ minutes late as a no-show (a real change).
    steps: [
      { key: 'late', route: '/bookings/check-ins', target: 'board-noshow', advanceOn: 'click' },
      { key: 'confirm', target: 'noshow-confirm', advanceOn: 'gone' },
    ],
  },
  {
    id: 7,
    key: 'case-plan',
    module: 'bookings',
    pages: ['/bookings/cases/:id'],
    // v2 authored: opens the in-session patient's case, adds a service to the plan and sends it (real changes).
    // Front desk (open-case-only) gets the first two steps: open the case and see the plan.
    steps: [
      { key: 'case', route: '/bookings/check-ins', target: 'board-case', advanceOn: 'click' },
      { key: 'plan', target: 'plan-table', advanceOn: 'manual' },
      { key: 'add', target: 'plan-add', advanceOn: 'click', needs: 'full' },
      { key: 'service', target: 'addservice-list', advanceOn: 'click', needs: 'full' },
      { key: 'addLine', target: 'addservice-confirm', advanceOn: 'gone', needs: 'full' },
      { key: 'send', target: 'page-primary', advanceOn: 'click', needs: 'full' },
      { key: 'sendConfirm', target: 'sendplan-confirm', advanceOn: 'gone', needs: 'full' },
    ],
  },
  {
    id: 8,
    key: 'pay-at-clinic',
    module: 'bookings',
    pages: ['/bookings/cases/:id/pay'],
    // v2 authored: from a case to its pay page, then records a cash payment (the case turns paid).
    steps: [
      { key: 'pay', route: '/bookings/cases/:payCase', target: 'case-pay', advanceOn: 'click' },
      // Routed too, so an explained first step (no plan to pay yet) still lands on the pay page.
      { key: 'code', route: '/bookings/cases/:payCase/pay', target: 'pay-code', advanceOn: 'manual' },
      { key: 'cash', target: 'pay-cash', advanceOn: 'click' },
      { key: 'record', target: 'cash-confirm', advanceOn: 'gone', avoid: 'cash-amount' },
    ],
  },
  {
    id: 36,
    key: 'offer-time-booking',
    module: 'bookings',
    // v1.3 «اقترح موعد ثاني» (brief §12): on NB-B-4813 (Amal Al-Zahrani, Mon 1:00 PM, paid online) the user suggests two
    // other times, sees the booking wait for the patient (countdown + held times), then answers as the patient with the
    // demo «جرّب رد المريض» (demo build only, so optional) and the booking moves. Real changes on the demo data.
    // The booking page's «ألغِ الحجز» is used (not the List row ⋯): the List row menu is hidden below 1024.
    steps: [
      { key: 'open', route: '/bookings/list?q=NB-B-4813', target: 'booking-row', advanceOn: 'open', selector: '[data-tour="booking-status"]' },
      { key: 'cancel', target: 'booking-cancel', advanceOn: 'open', selector: '[data-tour="offer-choice-suggest"]' },
      { key: 'suggest', target: 'offer-choice-suggest', advanceOn: 'manual' },
      // Free slots only (booked ones are aria-disabled; a picked one is data-state="selected", so the second step rings another).
      { key: 'time1', target: '[data-tour="offer-times"] [data-slot="time-slot"][data-state="available"]', advanceOn: 'click' },
      { key: 'time2', target: '[data-tour="offer-times"] [data-slot="time-slot"][data-state="available"]', advanceOn: 'click' },
      { key: 'note', target: 'offer-note', advanceOn: 'input', optional: true },
      { key: 'destination', target: 'offer-destination-wallet', advanceOn: 'click', optional: true },
      { key: 'send', target: 'offer-send', advanceOn: 'gone' },
      { key: 'waiting', target: 'offer-countdown', advanceOn: 'manual' },
      { key: 'held', target: 'offer-held-times', advanceOn: 'manual' },
      { key: 'reply', target: 'offer-demo-pick-0', advanceOn: 'click', optional: true },
      { key: 'moved', target: 'booking-status', advanceOn: 'manual' },
    ],
  },
]
