# Guided tours v2: authoring guide

A guided tour walks someone through one real task on the real screens. It highlights the next control (a ring with the
page dimmed around it), says what to do, **waits until the user has done it** («ننتظرك تسويها…»), then moves on by itself.
It takes the user to each step's page, never stops half-way (a step it can't show is explained and Next carries on),
and saves progress per user. Tours run on the demo data and make real changes: the user presses the real buttons, the
tour never presses anything itself.

The engine is ported from Nabdi Supply v1.2 (`nabdi-supply-web/docs/tours.md`, live at
https://inetwork-me.github.io/nabdi-supply-next/ar/dashboard/). There is no tour library. It replaced the Wave 7
read-only popover engine (`docs/WAVE7_*`): ids, keys, modules, roles, progress storage, Help lists and the tours sheet
are unchanged.

## Pieces

| Piece | File |
|---|---|
| Pure logic: advancing, quick-tour pick, runs, placement, registry checks (unit-tested) | `src/components/portal/tours/logic.js` · `tests/unit/tours-logic.test.js` |
| Runner (ring + dim + card) and context: `useTours()`, `useTourText()`, `useRoleBadges()` | `src/components/portal/tours/tour-host.jsx` (mounted once by `src/app/[locale]/(app)/layout.jsx` as `<TourProvider>`) |
| «جولة سريعة» in the account menu (every page: the module's flows, ✓ done, «كل الجولات» in place; Dashboard = suggested) | `src/components/portal/tours/quick-tour-menu.jsx` (`useQuickTours`, used by `user-menu.jsx`; `sectionTours` in tours.js) |
| `useTourStart()` (Dashboard «ابدأ الجولة», Help «جولة سريعة», tours card) | `src/components/portal/tours/use-tour-start.js` |
| Help tours card rows + «كل الجولات (N)» Sheet | `src/components/portal/tours/tours-sheet.jsx`, `components/portal/help/help-view.jsx` |
| Registry: ids, access, tokens, progress helpers | `src/lib/domain/tours.js` |
| A module's tours (one file per module, so builders work in parallel) | `src/lib/domain/tour-flows/<module>.js` |
| Tour copy (`tours` namespace) | `messages/{ar,en}/tours/clinic.json` (ui + shell, bookings, schedule, services, `dispatch`) and `tours/operations.json` (the rest of home care, finance, reviews, settings) |
| Server: plan per role (tokens), start / step / end, resume | `src/lib/server/help.js` (`tourPlan`, `activeTourFor`, `startTour`, `stepTour`, `endTour`), routes `src/app/api/actions/help/tour-{start,step,end}` |
| Saved progress per user | `users[].prefs.tours` (see Progress) |
| e2e | `tests/e2e/tours-<tour>.spec.mjs` (pilots), `tests/e2e/tours-smoke.spec.mjs` (every mechanical tour), helpers `tests/e2e/tour-helpers.mjs` |

## Entry points

- **Help › «جولات تعريفية»** card: the role's 4 suggested tours (`SUGGESTED` in tours.js) + «كل الجولات (N)» → Sheet
  grouped by module. Rows come from the server (`helpPage().tourCard`): minutes, step count for this role, role badges,
  «خلصتها» when done, «ابدأ» / «كمّل» / «عيدها».
- **Help page action «جولة سريعة»**: starts `firstDay` (route-top.jsx).
- **«جولة سريعة» in the account menu** (header avatar, sidebar card, rail avatar; next to «المساعدة»): the first tour
  this user can run whose `pages` match the current page (exact pages before `:id` / `*` patterns, then registry
  order; no `pages` → the first step's route). When nothing matches it starts `firstDay`.
- **Dashboard first sign-in** (`dashboard-empty.jsx`): «ابدأ الجولة» starts `firstDay` (unchanged).

All of them call `useTours().start(key)`: POST `help/tour-start` (403 when the role can't run it; the module's error
toast shows), then the runner takes the user to the first step's page.

## Define a tour

```js
// src/lib/domain/tour-flows/bookings.js
export const BOOKINGS_TOURS = [
  {
    id: 2,                         // 0 = firstDay, 1–32 = the DESIGN_LOG flow numbers (never change)
    key: 'reply-request',          // = the flow key in roles.js FLOWS (never change: progress and Help use it)
    module: 'bookings',            // shell | bookings | schedule | services | home-care | finance | reviews | settings
    pages: ['/bookings'],          // «جولة سريعة» on these pages (patterns: '/bookings/:id', '/settings/*'); optional
    minutes: 3,                    // optional (default from the step count)
    steps: [
      { key: 'requests', route: '/bookings', target: 'tab-requests', advanceOn: 'manual' },
      { key: 'accept', target: 'request-accept', advanceOn: 'click' },
      // …
    ],
  },
]
```

Who can run a tour is **not** written in the tour: it comes from the flow (`roles.js` FLOWS + the saved permissions
matrix): full access, or a *doing* partial (`open-case-only`, `request-only`, `own`, `home-services`); never a `read`
partial. `firstDay` is for everyone. A tour is hidden when its module is hidden for the branch or role
(`hiddenModules`); a module in «closing down» stays visible, so its tours stay too (creates are refused by the module's
own actions: the step is explained). The card shows the roles as badges («مدير النظام», «استقبال», «طبيب · الخاص فيه»).

### Step fields

| Field | Meaning |
|---|---|
| `key` | Copy key: `<tour key>.steps.<key>.title` / `.text` / `.missing`. Short words (`accept`, `reason`). Mechanical tours still use `'1'…'6'`. |
| `route` | The page the step happens on. If the user is elsewhere, the tour takes them there (once per step). **The first step must have one.** Not inherited: a step without a route happens wherever the previous step left the user (a click that opened a page). May hold a `:token` (below). |
| `target` | A `data-tour` id (`'request-accept'`) or a raw CSS selector (starts with `[`, `.` or `#`, or has a space). The first **visible** match is used. A `data-tour-fallback~="<id>"` element stands in; `page-secondary` / `page-export` / `greeting-secondary` fall back to the ⋯ «المزيد» (`page-more`) below 1024. |
| `advanceOn` | `click` · `input` · `route` (+ `path`) · `open` (+ `selector`) · `gone` · `manual`. See below. |
| `path` | For `route`: the URL to wait for (`?k=v` pairs must be present too). May hold a `:token`. |
| `selector` | For `open`: what must appear (a dialog: `'[data-tour="pause-options"]'`). |
| `match` | For `input`: a RegExp source the text must match. |
| `optional` | When the target is missing, the step is skipped instead of explained. On input steps, Next works while empty. On click steps, a **disabled** target is skipped too. |
| `needs` | `'full'` = only users with full access to the tour's flow get this step; a flow key = only users with full access to that flow (firstDay's «استقبال الحجوزات» step needs `'pause-bookings'`). Step numbers count only the steps the user gets (the server plans them per role). |
| `waitFor` | Milliseconds to wait for the target to mount. Default 6000. Mechanical optional steps use 1500. |
| `avoid` | Something the card must not sit on (a `data-tour` id or selector). The next step's target and toasts are always kept clear. |
| `placement` | Preferred card side: `bottom`, `top`, `start` or `end`. Tried first; the card still never covers the target. |

### advanceOn

| Value | Finishes when… | Use for |
|---|---|---|
| `click` | The target, or anything inside it, is clicked. | Buttons, tabs, rows, chips, radio cards, menu triggers |
| `input` | The target is filled. Text: Enter, Next, or a click on the next step's target. Select or checkbox: as soon as the value changes. A list of boxes (branches, services): as soon as any box is ticked. | Fields, Selects, quantity steppers, checkbox lists |
| `route` | The URL is at `path`. | A tab or nav item that is a link; a row that opens a page |
| `open` | `selector` appears on screen. | A dialog the user opens some other way |
| `gone` | The target was **pressed** (or its form sent) and is now gone. Closed without pressing it (Cancel, Esc): the tour goes back to the step that opened the dialog. | A dialog's confirm button: it disappears when the dialog closes after a successful save; a failed save keeps it, so the step waits |
| `manual` | The user presses Next (or Enter / → on the card). | Read-only explanations and the summary step |

### Route tokens

A `route` or `path` may name live data, resolved on the server at tour-start in the session's branch scope
(`TOUR_TOKENS` in tours.js, `tokenValues` in help.js): `:booking`, `:case`, `:payCase`, `:conflictWeek`,
`:assignedVisit`, `:ownVisit`, `:plan`, `:week`, `:invoice`. No row → the step's route is null, the plan marks it
`noRow` and the runner explains the step at once with «ما فيه شي هنا الحين، بس هنا بيطلع…» (or the step's `missing`
copy). A `/` route lands where `/` sends the user (a field user goes to `/home-care/visits`). New tokens: add them to
`TOUR_TOKENS` and `tokenValues`, with a unit test in `wave7-plumbing.test.js`.

Prefer a click / route step over a token when the user can get there themselves: «اضغط على أول حجز» (`advanceOn: 'route'`
with `path` = the token page, or `click` on `booking-row`) teaches more than jumping to it.

## data-tour hooks

- Naming: `<area>-<control>`, kebab-case: `request-accept`, `decline-confirm`, `pay-cash`, `visit-sendlink`. Shell:
  `nav`, `nav-<module>` (generated from nav-config), `branch-switcher`, `bookings-status`, `notifications-bell`,
  `user-menu`. Page top: `tab-<value>` (generated from routes.js tabs), `page-primary`, `page-secondary`,
  `page-export`, `page-more`; Dashboard greeting: `greeting-*`.
- Put the attribute on the control itself when the component spreads `...props` (DS `Button`, `Card`, `Input`,
  `SelectTrigger`, `TabsTrigger`, `FieldSet` do). Components that drop unknown props need a wrapping element with a
  box. Never use `display: contents` on it: it has no box, so it can't be highlighted.
- Lists: only the FIRST row / card carries the id (`data-tour={i === 0 ? 'plan-card' : undefined}`). When that row
  goes away (accepted, declined), the next one becomes first and the tour follows it.
- Desktop table + mobile list: put the same hook on both; only the visible one is used.
- **Attributes only.** Adding a `data-tour` must not change any class, element or layout.
- The unit test checks that every target id is written in `src` (generated `tab-*` / `nav-*` ids are checked against
  routes.js / nav-config).

## Copy

```json
"reply-request": {
  "title": "اقبل أو اعتذر عن طلب نبضي",
  "done": "قبلت طلب وصار موعد مؤكد، واعتذرت عن طلب ثاني وبلّغنا المريض بالسبب…",
  "steps": {
    "accept": { "title": "اقبل الطلب", "text": "اضغط «قبول» عشان تقبل هالطلب…", "missing": "ما فيه طلب تقدر تقبله الحين…" }
  }
}
```

- **Arabic:** Saudi and short, one action per step: «اضغط «قبول» عشان تقبل الطلب». No formal «تم». Quote buttons with
  their **exact on-screen label** in «». Numbers and IDs stay LTR (they do in the copy as plain digits; never wrap
  them in Arabic punctuation that flips them). On a read-only step end with «اضغط «التالي».».
- **English:** plain and short; button labels in "quotes".
- `done` says what the task changed (a booking confirmed, the patient told). Missing → the general «تقدر ترجع لها من
  المساعدة أي وقت.».
- `missing` (optional): the note when the step is explained (its data isn't there): «ما فيه طلبات تنتظر ردك الحين…».
  End it with «اضغط «التالي» وكمّل.».
- Roles are never written in the copy: the card shows them as badges.
- Writing tours make real changes. Say so in the first step («الجولة تقبل طلب وتعتذر عن طلب على البيانات التجريبية»).
- Shared runner copy: `tours.ui` in `tours/clinic.json` (`stepOf`, `waiting`, `looking`, `explainNote`, `end`, `back`,
  `next`, `finish`, `doneTitle`, `again`, `allTours`, `close`, `nothingHere`, `explainedDone`, `keysHint`, `scope.*`).

## The card (DS only)

Popover surface (`bg-popover`, border, `shadow-lg`, `rounded-xl`), 340 wide at ≥768, docked top/bottom below 768:
IconTile (`video`) + tour name + «خطوة 2 من 7» · Progress · role Badges (Secondary) · step title · text · explained
note (info soft) · waiting line (pulsing dot, `aria-live="polite"`) · buttons: «إنهاء الجولة» and «السابق» (Outline),
«التالي» (Primary) only on manual / input / explained steps. Arabic: primary rightmost; English: primary last
(`primaryRightmost`). Buttons are 44 px tall below 1024. While an overlay that doesn't hold the target is open (a menu,
a dialog), the card shrinks to a pill «خطوة 3 من 7 · ننتظرك تسويها…» with «إنهاء الجولة». Done card: «كفو! خلّصت
الجولة» + the tour's `done` + «إغلاق» · «عيد الجولة» (Outline) · «كل الجولات» (Primary, → Help). Esc ends the tour
when no overlay is open (with one open, Esc closes the overlay only). The card is a Radix `DismissableLayer.Branch`, so
using it never closes the dialog under it; inside a modal the step is mirrored into an `aria-live` line for screen
readers and → moves on.

## Progress (kept from Wave 7)

`users[].prefs.tours = { pending, step, routes, startedAt, done: { [key]: at }, dismissed: { [key]: at } }`:

- `help/tour-start { tour }` → `{ tour, href, steps (the role's plan, tokens filled), missing, startedAt }`; stores
  `pending`, `step: 0`, `routes: { [stepKey]: { route, path } }` (v2; Wave 7 stored `{ [n]: href }`, which is read as
  stale and re-planned).
- `help/tour-step { tour, step }` on every step change (index into the role's steps).
- `help/tour-end { tour, outcome: 'done' | 'closed' }` on the done card / «إنهاء الجولة» / Esc.
- The run itself (step, explained steps) lives in `sessionStorage['pp.tour.run']`: it survives page changes and reloads
  in the tab. A tour found only on the server (another tab, a new session: `activeTourFor`) sleeps until the user is on
  its step's page or presses «كمّل» in Help, so the Dashboard is never hijacked.
- The demo role switch `?as=<role>` (cookie `pp_as`; localStorage `pp_as` on the static build) changes the user: a run
  saved for another user is dropped.

## Static build (GitHub Pages)

Nothing special: the runner is client code, the actions go through `fetch('/api/actions/help/…')` (shimmed), and
navigation uses `@/i18n/navigation`. Check one tour after `npm run build:pages` at
`http://localhost:3402/nabdi-provider-portal-nextjs/ar/`: run the e2e with `PP_BASE=http://localhost:3402
PP_PREFIX=/nabdi-provider-portal-nextjs` (in Git Bash also `MSYS_NO_PATHCONV=1`, or the prefix becomes a Windows path).

## Test

1. `npx vitest run`: `tests/unit/tours-logic.test.js` checks every registered tour: 33 tours with ids 0–32 and flow
   keys; well formed (first step routed, unique step keys, `advanceOn` has its target / `path` / `selector`, `needs`
   is `'full'` or a flow key); every role that can run it gets ≥ 1 step; AR and EN title + text for every step; no
   formal «تم»; every `data-tour` id exists in `src`. `wave7-plumbing.test.js` covers the actions, tokens and Help card.
2. One Playwright spec per authored tour, `tests/e2e/tours-<tour>.spec.mjs` (see `tours-reply-request.spec.mjs`):
   reset the data (`POST /api/dev/reset` with `x-dev-reset: 1`), sign in with `?as=<role>`, start the tour from Help or
   the account menu, do every step with the real controls, expect the done card, check the data changed, reset again.
   `npx playwright test tests/e2e/tours-<tour>.spec.mjs --workers=1` (desktop 1440 + tablet 768 projects).
3. When you author a tour, remove it from the smoke list automatically by giving it a non-manual step (the smoke spec
   runs only all-manual tours).
4. Screenshots of the first, middle and last step and the done card at 1440 and 768, AR and EN (never in the repo).

## Gotchas (from Supply)

- **Prefilled fields:** a text step whose field already has a value is filled at once. Say «اضغط «التالي»» in the copy.
- **Pickers that open on press** (Radix Select, menus, popovers) open on pointerdown. A mouse press on a
  `[role=combobox]` or `[aria-haspopup]` target counts as the click.
- **Stepping aside:** don't add steps that target the inside of a picker the user opened from a field; advance on the
  field instead (`input`). A step whose target is *inside* an open dialog (decline reasons) is highlighted as usual.
- **Disabled buttons:** a click target that has been disabled since the step began (role-gated `GatedButton`, an
  expired request) is explained (or skipped when `optional`). A wrapper target counts as disabled when every button
  in it is.
- **Writes refresh the page** (`router.refresh()` after an action): the run is kept; the next step's target is found again.
- **Hijri dates in steps:** convert at noon, never at midnight.
- **Dev only:** the Next.js dev-tools badge sits bottom-left and can cover the sidebar user card in LTR; e2e click the
  header avatar instead.

## Status per tour (v2 pilot, 2026-12-15)

Authored end to end (waiting steps + new copy AR + EN + e2e): **firstDay** (id 0, shell) and **reply-request**
(id 2, bookings). The other 31 are a **mechanical conversion**: every Wave 7 step became `advanceOn: 'manual'` with
its Wave 7 copy (keys `'1'…'6'`, `body` renamed `text`), the Wave 7 route made explicit on every step, optional dialog
steps kept as `optional` with `waitFor: 1500` (they are skipped, because nothing opens the dialog in a read-only
tour). They work (the smoke spec walks each one to the done card) but only point and explain. To re-author one:
rename step keys to words, turn the steps where the user acts into `click` / `input` / `route` / `gone`, add the
dialog steps that the user now really opens, drop `route` from steps the previous click reaches, write `done` and
`missing` copy, add a spec. What each needs:

| id | Tour | Module | What the module builder must do |
|---|---|---|---|
| 1 | pause-bookings | shell | `bookings-status` → `click` (opens the pause dialog); `pause-options` → `input` (radio) or `manual`; `pause-confirm` → `gone`; `paused-banner` → `manual`, then a step on «رجّع الاستقبال» (`click`) so the demo branch ends accepting again. Admin only. |
| 3 | new-booking | bookings | `page-primary` → `route` path `/bookings/new`; `booking-patient`, `booking-service`, `booking-doctor` → `input`; `booking-time` → `click` (a slot); `booking-confirm` → `click` or `route` to the new booking. Writes a booking. |
| 4 | reschedule-cancel | bookings | `tab-list` → `route`; `booking-row` → `route` path `/bookings/:booking` (or `click`); `page-secondary` (reschedule) → `click`; `booking-cancel` → `click`; `cancel-confirm` → `gone` (not optional). Drop the token route on steps 3–5. |
| 5 | check-in | bookings | `board-checkin` → `click`; `checkin-code` → `input` (code) then a `gone` step on the dialog's confirm; `board-waiting` → `manual`. Needs an expected booking today (`missing` copy when none). |
| 6 | no-show | bookings | `board-noshow` → `click`; `noshow-confirm` → `gone` (not optional). `missing` copy when nothing is late. |
| 7 | case-plan | bookings | `board-case` → `route` to the case; `plan-add` → `click`, add a line (`input` steps), `page-primary` (send) → `click`. Receptionist (open-case-only) keeps steps 1–2: give it a closing `manual` step. |
| 8 | pay-at-clinic | bookings | `pay-newcode` → `click`; `pay-cash` → `click`; `cash-amount` → `input` (+ the dialog's confirm `gone`). Starts on the `:payCase` token: consider starting from the case and `click` «ادفع». |
| 9 | working-days | schedule | `hours-day` → `click`/`input` (toggle a day), `hours-special` → `click`; `page-primary` (save) → `click`. |
| 10 | staff-schedules | schedule | `page-primary` → `click` (opens the shift form); `shift-form` fields → `input`; save → `gone`; `page-secondary` → `manual`. |
| 11 | slot-rules | schedule | `rule-slot-add` → `click`; the new slot fields → `input`; `page-primary` (save) → `click`. |
| 12 | leave-holidays | schedule | Request-only roles: `page-primary` → `click` (leave form) + `input` + `gone`. Admin (`needs: 'full'`): `leave-approve` → `click` (+ handling dialog `gone`), `holidays` → `manual`. |
| 13 | schedule-conflict | schedule | `staff-conflict` → `click` (opens options); `conflict-options` → `input`; `conflict-confirm` → `gone`. Keep the `:conflictWeek` route; `missing` copy when no conflict. |
| 14 | edit-service | services | `page-primary` → `click`; `service-sheet` fields → `input`, save → `gone`; `service-menu` → `click`; `tab-pending` → `route`. Coordinator (home-services) gets home services only. |
| 15 | hide-service | services | `service-visible` → `click` (the switch; or `input` check); `service-menu` → `click`; `tab-log` → `route`. |
| 16 | dispatch | home-care | `dispatch-assign` → `click` (opens assign); pick a practitioner (`input`/`click`), confirm `gone`; `page-primary` → `manual` or `click`; map/practitioners → `manual`. |
| 17 | substitute | home-care | `page-primary` → `click` (substitute dialog); choose practitioner `input`; `substitute-channels` → `input`; confirm `gone`; `visit-timeline` → `manual`. Token `:assignedVisit`. |
| 18 | track-visit | home-care | `visit-row` → `route` to the visit (drop the `:ownVisit` token route on steps 3–4); `visit-sendlink` → `click` (+ Send-to-patient dialog `gone`). Field (own) sees own visits only. |
| 19 | visit-status | home-care | Field only. Status changes live in the field app (Q17): keep it read-only but make `tab-visits`/`visit-row` `route` steps; the closing text step stays `manual`. |
| 20 | care-plans | home-care | `plan-card` → `route` to the plan; `page-primary` → `click` (new plan / session); `plan-sessions` → `manual`; `page-secondary` → `click`. |
| 21 | practitioners | home-care | `practitioner-row` → `click`/`route`; `practitioner-licence` → `manual`; `page-primary` (add) → `click` + form `input` + `gone`. |
| 22 | settlement | finance | `tab-settlements` → `route`; `settle-weeks` → `click` a week (`route` to `/finance/settlements/:week`); `settle-pdf` → `click`; `page-secondary` → `manual`. |
| 23 | invoices | finance | `invoice-row` → `route` to the invoice (drop the token route); `page-primary` (send) → `click`; `send-channels` → `input` + `gone`. |
| 24 | refund | finance | `refund-approve` → `click`; `refund-form` → `input` + confirm `gone` (not optional). Accountant/admin. |
| 25 | reports | finance | `report-range` → `input`; `report-channels` → `input`; `page-primary` (export) → `click`; `statement-format` → `input` + `gone`. |
| 26 | reply-review | reviews | `review-composer` → `input` (match a few letters); `review-send` → `click` (not optional). Doctor (own) sees own reviews. |
| 27 | report-review | reviews | `review-report` → `click`; `report-reason` → `input` + confirm `gone`; `tab-reported` → `route`. |
| 28 | facility | settings | `settings-nav` → `click`/`route` per section; `branch-menu` → `click`; `clinic-visible` → `click` (switch). Steps 3–4 have their own routes: let the user reach them by `route` steps on `settings-nav`. |
| 29 | users-permissions | settings | `page-primary` (invite) → `click` + invite form `input` + `gone`; `page-secondary` → `route` path `/settings/users/permissions`; `permissions-matrix` → `manual`. |
| 30 | contract-bank | settings | `contract-rates` → `manual`; then a `route` step to `/settings/bank`; `bank-change` → `click` (+ OTP / form steps `input`, `gone`); `bank-methods` → `manual`. Accountant is read-only (not listed). |
| 31 | booking-channels | settings | `channel-branch` → `input`/`click`; `channel-copy` → `click` (copies the link; then `manual`). |
| 32 | notification-prefs | settings | `prefs-scope` (`needs: 'full'`) → `input`; `prefs-matrix` → `click` a toggle; `prefs-quiet` → `input`; add the save step if the page has one. Everyone (own) gets steps 2–3. |

## Every-flow tours (V1.4, 2026-12-27)

Like Nabdi Supply v1.5 and the Main Portal V1.6: every task a user can do in a module gets its own tour, not only the
main flow. The 38 tours above stay as they are (ids 0–37, "core"); the new ones sit on top.

| Piece | File |
|---|---|
| One file per module, `export const TOURS = []` | `src/lib/domain/tour-flows-all/<module>.js` (bookings 100–199, schedule 200–299, services 300–399, home-care 400–499, finance 500–599, reviews 600–699, settings 700–799, general 800–899) |
| Copy | `messages/{ar,en}/tours/all-<module>.json` (same shape as the core copy: `<key>.title`, `.done`, `.summary?`, `.steps.<step>.{title,text,missing?}`) |
| What exists in the module, and which tour covers it | `docs/tours-inventory/<module>.md` |
| Walker values + `$step:` hints | `tests/walker/samples/<module>.mjs` (`core.mjs` for the 38 core tours) |

A V1.4 tour is a core tour plus:

- `flow` (**required**): an existing `roles.js` FLOWS key. Who runs the tour comes from that flow, exactly as for a
  core tour (full or a doing partial; the step `needs` rules apply to that flow). `flow: null` = every role (like
  firstDay): app-wide tours and pages every role can open (facility info, the clinic list).
- `read: true` (optional): a role with a «يشوف بس» (`read`) partial on that flow gets the tour too, as a read
  walk-through (its badge says «يشوف بس»). Put `needs: 'full'` on every step that writes, and give the read roles a
  closing `manual` step so they still get ≥ 1 step.
- `shell: true` (optional, `general` only, module `shell`): an app-wide tour (sidebar, header, account menu…). It is
  listed under «جولات عامة» in every page's «جولة سريعة», never under a module.
- `pages`: set it for every tour, so «جولة سريعة» shows it under «في هذي الصفحة» on its page.

«جولة سريعة» groups (`quickTourGroups` in tours.js): **في هذي الصفحة** (tours whose `pages` name this page exactly,
else a matching pattern; the page's own tour first) · **باقي جولات <module>** (the rest of the module, registry order;
the role's suggested tours on pages without a module) · **جولات عامة** (shell tours). Headings show only when there
is more than one group.

### Counts (V1.4 done, 2026-12-27)

171 tours: 38 core + 133 every-flow (bookings 14, schedule 17, services 12, home-care 26, finance 13, reviews 8,
settings 21, general 22 of which 6 app-wide). 423 runs per language with `WALK_ROLES=all`; all pass on the Pages build
in AR and EN at 1440 and 768.

Walker values live per selector across all samples files (one object): one selector gets one value. When two modules
need different text in the same field, make the value a function of `{ locale, rnd, url }` (see the FilterBar search
in `services.mjs`). Links on the Pages build end with `/` (`trailingSlash`): match `href$="/x"` and `href$="/x/"`.

### Engine rules learned in the Main Portal V1.6 (already in this runner)

- Below 1024 a folded page action (`page-secondary`, `page-export`) is a row of the ⋯ menu that carries the slot id.
  Pressing ⋯ only opens the menu; the step finishes on the row. Use `click` on `page-secondary` freely.
- A tooltip never folds the card to a pill (after a dialog closes, focus returns to an icon button with a tooltip).
- The language switch advances its click step at once (the layout remounts).
- Dialog footers: Arabic puts the primary button FIRST in the DOM. Never target `button:last-child`; use the button's
  data-tour, or `[data-slot$=footer] [data-slot=button]:not([data-variant=outline])`.
- Tokens resolve on the server at tour-start (`TOUR_TOKENS`); a new token needs `tokenValues` in help.js + a unit test.

### Inventory format (`docs/tours-inventory/<module>.md`)

```
# <Module>: every flow and its tour (V1.4)
| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
```

One row per thing a user can do (buttons, row ⋯ items, tabs, filters, search, export, dialogs, forms). The Tour
column names the tour key (core or new), or "none" with the reason (same as another tour, demo-only state, can't be
followed by a tour). End with "Before: N tours. After: M."

### Walker

```
npm run build:pages && npm run serve:pages      # http://localhost:3401/nabdi-provider-portal-nextjs
WALK_GROUP=bookings WALK_ROLES=all WALK_LOCALE=ar npx playwright test -c tests/walker/playwright.walker.config.mjs
```

Filters: `WALK_ONLY=key,key`, `WALK_GROUP=<module>|core`, `WALK_LOCALE=ar|en`, `WALK_ROLES=all`,
`WALK_VIEWPORT=768`, `WALK_WORKERS`, `WALK_OUT` (a separate output folder per parallel run), `WALK_BASE` (dev:
`http://localhost:3400`). Each tour runs in a fresh browser from Help as its role (`?as=`). A tour passes when it reaches
the done card in the run's language with no page errors. Trails print as `step:how`; `STUCK@x` = no progress on step
x, `TIMEOUT@` = the 150 s budget. When the walker's generic press / fill can't do a step (a date picker, a multi-select,
a value that must be valid), add a value or a `$step:<tour>:<step>` hint in the module's samples file; never change the
tour to suit the walker unless real users would be stuck too.
