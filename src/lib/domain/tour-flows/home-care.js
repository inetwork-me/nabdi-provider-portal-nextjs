// Guided tours v2 · home-care tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.

export const HOME_CARE_TOURS = [
  {
    id: 16,
    key: 'dispatch',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care', target: 'tab-dispatch', advanceOn: 'manual' },
      { key: '2', route: '/home-care', target: 'dispatch-awaiting', advanceOn: 'manual' },
      { key: '3', route: '/home-care', target: 'dispatch-assign', advanceOn: 'manual' },
      { key: '4', route: '/home-care', target: 'page-primary', advanceOn: 'manual' },
      { key: '5', route: '/home-care', target: 'dispatch-map', advanceOn: 'manual' },
      { key: '6', route: '/home-care', target: 'dispatch-practitioners', advanceOn: 'manual' },
    ],
  },
  {
    id: 17,
    key: 'substitute',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care/visits/:assignedVisit', target: 'visit-practitioner', advanceOn: 'manual' },
      { key: '2', route: '/home-care/visits/:assignedVisit', target: 'page-primary', advanceOn: 'manual' },
      { key: '3', route: '/home-care/visits/:assignedVisit', target: 'substitute-channels', advanceOn: 'manual', optional: true, waitFor: 1500 },
      { key: '4', route: '/home-care/visits/:assignedVisit', target: 'visit-timeline', advanceOn: 'manual' },
    ],
  },
  {
    id: 18,
    key: 'track-visit',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care/visits', target: 'tab-visits', advanceOn: 'manual' },
      { key: '2', route: '/home-care/visits', target: 'visit-row', advanceOn: 'manual' },
      { key: '3', route: '/home-care/visits/:ownVisit', target: 'visit-timeline', advanceOn: 'manual' },
      { key: '4', route: '/home-care/visits/:ownVisit', target: 'visit-sendlink', advanceOn: 'manual' },
    ],
  },
  {
    id: 19,
    key: 'visit-status',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care/visits', target: 'tab-visits', advanceOn: 'manual' },
      { key: '2', route: '/home-care/visits', target: 'visit-row', advanceOn: 'manual' },
      { key: '3', route: '/home-care/visits/:ownVisit', target: 'visit-timeline', advanceOn: 'manual' },
      { key: '4', route: '/home-care/visits/:ownVisit', target: 'visit-sendlink', advanceOn: 'manual' },
      { key: '5', route: '/home-care/visits/:ownVisit', advanceOn: 'manual' },
    ],
  },
  {
    id: 20,
    key: 'care-plans',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care/plans', target: 'tab-plans', advanceOn: 'manual' },
      { key: '2', route: '/home-care/plans', target: 'plan-card', advanceOn: 'manual' },
      { key: '3', route: '/home-care/plans', target: 'page-primary', advanceOn: 'manual' },
      { key: '4', route: '/home-care/plans/:plan', target: 'plan-sessions', advanceOn: 'manual' },
      { key: '5', route: '/home-care/plans/:plan', target: 'page-secondary', advanceOn: 'manual' },
    ],
  },
  {
    id: 21,
    key: 'practitioners',
    module: 'home-care',
    // v2 mechanical conversion: every step is a read-only 'manual' step with its Wave 7 copy. Re-author (docs/TOURS.md).
    steps: [
      { key: '1', route: '/home-care/practitioners', target: 'tab-practitioners', advanceOn: 'manual' },
      { key: '2', route: '/home-care/practitioners', target: 'practitioner-row', advanceOn: 'manual' },
      { key: '3', route: '/home-care/practitioners', target: 'practitioner-licence', advanceOn: 'manual' },
      { key: '4', route: '/home-care/practitioners', target: 'page-primary', advanceOn: 'manual' },
    ],
  },
]
