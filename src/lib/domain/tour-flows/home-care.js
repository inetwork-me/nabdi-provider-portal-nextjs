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
      { key: 'save', target: 'prac-save', advanceOn: 'gone', optional: true },
    ],
  },
]
