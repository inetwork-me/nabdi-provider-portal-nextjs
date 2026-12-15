// Guided tours v2 · services tours. Step format and rules: docs/TOURS.md. Registry: src/lib/domain/tours.js.
// Authored (v2, builder B): every tour makes real changes on the demo data, done with the real controls.

export const SERVICES_TOURS = [
  {
    id: 14,
    key: 'edit-service',
    module: 'services',
    pages: ['/services'],
    // Sends a new service for Nabdi review; full access also changes the first service's price (within 15% it applies
    // at once, over 15% it goes to review). Home-services roles add a home service only.
    steps: [
      { key: 'services', route: '/services', target: 'tab-mine', advanceOn: 'manual' },
      { key: 'add', target: 'page-primary', advanceOn: 'click' },
      { key: 'name', target: 'service-name', advanceOn: 'input' },
      { key: 'nameOther', target: 'service-name-other', advanceOn: 'input' },
      { key: 'price', target: 'service-price', advanceOn: 'input', match: '\\d' },
      { key: 'branches', target: 'service-branches', advanceOn: 'input' },
      { key: 'send', target: 'service-submit', advanceOn: 'gone' },
      { key: 'menu', target: 'service-menu', advanceOn: 'open', selector: '[data-tour="price-field"]', needs: 'full' },
      { key: 'newPrice', target: 'price-field', advanceOn: 'input', match: '\\d', needs: 'full' },
      { key: 'priceSave', target: 'price-save', advanceOn: 'gone', needs: 'full' },
      { key: 'pending', target: 'tab-pending', advanceOn: 'route', path: '/services/pending' },
    ],
  },
  {
    id: 15,
    key: 'hide-service',
    module: 'services',
    // Home visits list, so every role that can run it can toggle the first row: hides it, shows it again, opens the log.
    steps: [
      { key: 'hide', route: '/services?visit=home', target: 'service-visible', advanceOn: 'click' },
      { key: 'confirm', target: 'hide-confirm', advanceOn: 'gone' },
      { key: 'show', target: 'service-visible', advanceOn: 'click' },
      { key: 'log', target: 'tab-log', advanceOn: 'route', path: '/services/log' },
    ],
  },
]
