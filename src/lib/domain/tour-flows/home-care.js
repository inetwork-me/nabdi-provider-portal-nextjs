// Guided tours v2 · home-care tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2, builder C): the user does each task on the real controls; writing tours change the demo data.

export const HOME_CARE_TOURS = [
  {
    id: 16,
    key: 'dispatch',
    module: 'home-care',
    pages: ['/home-care'],
    // Assigns the first waiting visit for real («اختر ممارس» → «وزّعها», or «عيّنها» straight to the nearest).
    // Closing down: assigning stays allowed. «وزّع تلقائي» is explained (it is off when nothing else waits).
    steps: [
      { key: 'awaiting', route: '/home-care', target: 'dispatch-awaiting', advanceOn: 'manual' },
      { key: 'assign', target: 'dispatch-assign', advanceOn: 'click' },
      { key: 'confirm', target: 'assign-confirm', advanceOn: 'gone' },
      { key: 'assigned', target: 'dispatch-assigned', advanceOn: 'manual' },
      { key: 'auto', target: 'page-primary', advanceOn: 'manual' },
      { key: 'team', target: 'dispatch-practitioners', advanceOn: 'manual' },
    ],
  },
  {
    id: 17,
    key: 'substitute',
    module: 'home-care',
    pages: ['/home-care/visits/:id'],
    // Sends a real substitute request on the visit the user opens from the list (the first row: an assigned visit in the
    // seed). Not the :assignedVisit token: today's first assigned visit has no free substitute in the seed. The visit stays
    // with its practitioner until the patient agrees (the pending Alert shows it). Dialog steps are optional: skipped
    // when «بدّل الممارس» is blocked.
    steps: [
      { key: 'open', route: '/home-care/visits', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-practitioner"]' },
      { key: 'current', target: 'visit-practitioner', advanceOn: 'manual' },
      { key: 'change', target: 'page-primary', advanceOn: 'click' },
      { key: 'who', target: 'substitute-practitioner', advanceOn: 'manual', optional: true },
      { key: 'reason', target: 'substitute-reason', advanceOn: 'input', optional: true },
      { key: 'send', target: 'substitute-send', advanceOn: 'gone', optional: true },
      { key: 'pending', target: 'visit-pending', advanceOn: 'manual' },
    ],
  },
  {
    id: 18,
    key: 'track-visit',
    module: 'home-care',
    pages: ['/home-care/visits'],
    // Opens the first visit from the list (any way the user opens it) and sends the tracking link for real.
    steps: [
      { key: 'visits', route: '/home-care/visits', target: 'tab-visits', advanceOn: 'manual' },
      { key: 'open', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-timeline"]' },
      { key: 'timeline', target: 'visit-timeline', advanceOn: 'manual' },
      { key: 'send', target: '[data-tour="visit-sendlink"] button:not([role])', advanceOn: 'click' },
    ],
  },
  {
    id: 19,
    key: 'visit-status',
    module: 'home-care',
    // Read-only: status changes happen in the field app (Q17). The user opens their visit and reads where it shows.
    steps: [
      { key: 'visits', route: '/home-care/visits', target: 'tab-visits', advanceOn: 'manual' },
      { key: 'open', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-timeline"]' },
      { key: 'timeline', target: 'visit-timeline', advanceOn: 'manual' },
      { key: 'link', target: 'visit-sendlink', advanceOn: 'manual' },
      { key: 'code', advanceOn: 'manual' },
    ],
  },
  {
    id: 20,
    key: 'care-plans',
    module: 'home-care',
    pages: ['/home-care/plans', '/home-care/plans/:id'],
    // Opens the first plan and adds a real session to it. Closing down: adding is blocked (the step is explained).
    steps: [
      { key: 'plans', route: '/home-care/plans', target: 'tab-plans', advanceOn: 'manual' },
      { key: 'open', target: 'plan-card', advanceOn: 'open', selector: '[data-tour="plan-sessions"]' },
      { key: 'sessions', target: 'plan-sessions', advanceOn: 'manual' },
      { key: 'add', target: 'plan-add-session', advanceOn: 'click' },
      { key: 'save', target: 'session-save', advanceOn: 'gone', optional: true },
      { key: 'pause', target: 'page-secondary', advanceOn: 'manual' },
    ],
  },
  {
    id: 21,
    key: 'practitioners',
    module: 'home-care',
    pages: ['/home-care/practitioners'],
    // Adds a real practitioner (licence check pending). Closing down: adding is blocked, the form steps are skipped.
    steps: [
      { key: 'licence', route: '/home-care/practitioners', target: 'practitioner-licence', advanceOn: 'manual' },
      { key: 'add', target: 'page-primary', advanceOn: 'click' },
      { key: 'name', target: 'prac-name', advanceOn: 'input', optional: true },
      { key: 'nameOther', target: 'prac-name-other', advanceOn: 'input', optional: true },
      { key: 'scfhs', target: 'prac-scfhs', advanceOn: 'input', match: '^\\d{2}-[A-Z]{2}-\\d{5}$', optional: true },
      { key: 'mobile', target: 'prac-mobile', advanceOn: 'input', optional: true },
      { key: 'areas', target: 'prac-areas', advanceOn: 'input', optional: true },
      { key: 'services', target: 'prac-services', advanceOn: 'input', optional: true },
      { key: 'save', target: 'prac-save', advanceOn: 'gone', optional: true },
    ],
  },
  // v1.2 vehicles (brief §10, map §4.7; ids = flows 33–35 in roles.js). Targets are on the real controls of the Vehicles
  // tab (builder A) and the Visits coverage badge / Change vehicle dialog (builders A + B).
  {
    id: 33,
    key: 'vehicle-add',
    module: 'home-care',
    pages: ['/home-care/vehicles'],
    // Adds a real vehicle (HC-06 on the seed). Closing down: adding is blocked, so the form steps are optional (skipped).
    steps: [
      { key: 'vehicles', route: '/home-care/vehicles', target: 'tab-vehicles', advanceOn: 'manual' },
      { key: 'add', target: 'page-primary', advanceOn: 'click' },
      { key: 'letters', target: 'vehicle-plate-letters', advanceOn: 'input', optional: true },
      { key: 'number', target: 'vehicle-plate-number', advanceOn: 'input', match: '^\\d{1,4}$', optional: true },
      { key: 'preview', target: 'vehicle-plate-preview', advanceOn: 'manual', optional: true },
      { key: 'services', target: 'vehicle-services', advanceOn: 'input', optional: true },
      { key: 'kits', target: 'vehicle-kits', advanceOn: 'manual', optional: true },
      { key: 'insurance', target: 'vehicle-doc-insurance', advanceOn: 'input', optional: true },
      { key: 'save', target: 'vehicle-save', advanceOn: 'gone', optional: true },
      // Closes on the newest row (vehicle-row = highest code, the one just added).
      { key: 'added', target: 'vehicle-row', advanceOn: 'manual' },
    ],
  },
  {
    id: 34,
    key: 'vehicle-change',
    module: 'home-care',
    pages: ['/home-care/visits', '/home-care/visits/:id'],
    // Moves the visit that is missing a kit (NB-HV-4826, IV kit on HC-04 flagged) to a vehicle that covers it (HC-01).
    // The badge carries data-state = the coverage state (visits-view.jsx), so the tour finds the row with a gap.
    steps: [
      { key: 'gap', route: '/home-care/visits', target: '[data-tour="visit-coverage"][data-state="missing"]', advanceOn: 'click' },
      { key: 'checks', target: 'coverage-popover', advanceOn: 'manual', optional: true },
      { key: 'change', target: 'coverage-change-vehicle', advanceOn: 'click', optional: true },
      { key: 'pick', target: 'change-vehicle-option', advanceOn: 'input', optional: true },
      { key: 'move', target: 'change-vehicle-submit', advanceOn: 'gone', optional: true },
      { key: 'covered', target: '[data-tour="visit-coverage"][data-state="covered"]', advanceOn: 'manual' },
    ],
  },
  {
    id: 35,
    key: 'vehicle-kit-check',
    module: 'home-care',
    pages: ['/home-care/vehicles/:id'],
    // :vehicle = HC-01 for admin / coordinator, the field user's own vehicle today (help.js tokenValues). Saves a real
    // kit check: «الشنطة كاملة», or «فيه شي ناقص» → note → «بلّغ عن النقص» (the flag step is a choice, so it's manual).
    steps: [
      { key: 'kits', route: '/home-care/vehicles/:vehicle', target: 'vehicle-kits', advanceOn: 'manual' },
      { key: 'open', target: 'page-primary', advanceOn: 'click' },
      { key: 'list', target: 'kit-check-list', advanceOn: 'manual' },
      // Pressing «فيه شي ناقص» (or unticking a kit) swaps that button for «رجوع»; the ring then moves to «بلّغ عن النقص».
      { key: 'flag', target: '[data-tour="kit-check-flag"], [data-tour="kit-check-submit"]', advanceOn: 'manual', optional: true },
      { key: 'note', target: 'kit-check-note', advanceOn: 'input', optional: true, waitFor: 1500 },
      { key: 'submit', target: 'kit-check-submit', advanceOn: 'gone' },
      { key: 'last', target: 'vehicle-kit-last', advanceOn: 'manual' },
    ],
  },
  {
    id: 37,
    key: 'offer-time-visit',
    module: 'home-care',
    // v1.3 «اقترح موعد ثاني للزيارة» (brief §12): on NB-HV-4862 (Mon 5 Rajab 12:00, Nawaf · HC-02, more than 2 h away) the
    // user sends the 3 best times (each with a practitioner and a vehicle that cover it), opens the waiting visit, then
    // withdraws the suggestion so the visit is back as it was. Real changes on the demo data.
    // Visits list ?range=all: the default range (today + yesterday) hides tomorrow's visit.
    steps: [
      // The row's ⋯ (Radix trigger, aria-haspopup; a Bottom Sheet below 768). The row link's label ends with the id too,
      // hence aria-haspopup.
      { key: 'menu', route: '/home-care/visits?q=NB-HV-4862&range=all', target: '[aria-haspopup][aria-label$="NB-HV-4862"]', advanceOn: 'click' },
      { key: 'cancel', target: 'hv-cancel-item', advanceOn: 'open', selector: '[data-tour="visit-offer-choice-suggest"]' },
      { key: 'suggest', target: 'visit-offer-choice-suggest', advanceOn: 'manual' },
      { key: 'options', target: 'visit-offer-options', advanceOn: 'manual' },
      { key: 'send', target: 'visit-offer-send', advanceOn: 'gone' },
      { key: 'open', target: 'visit-row', advanceOn: 'open', selector: '[data-tour="visit-offer-held-times"]' },
      { key: 'held', target: 'visit-offer-held-times', advanceOn: 'manual' },
      { key: 'withdraw', target: 'visit-offer-withdraw', advanceOn: 'click' },
      { key: 'confirm', target: 'visit-offer-withdraw-confirm', advanceOn: 'gone' },
      { key: 'back', target: 'visit-timeline', advanceOn: 'manual' },
    ],
  },
]
