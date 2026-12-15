# Wave 7 plumbing · Dashboard + guided tours + final pass

This is the lead plumbing for Wave 7 (map: `docs/WAVE7_MAP.md`). Builders A, B and C build on top of it. This doc gives them the read shapes, the action contracts, the message keys, the anchor list and the module split.

- Demo clock: Sun 4 Rajab 1448 = 2026-12-13 10:40 (Riyadh).
- Money is always in halalas.
- Every rate comes from the org contract (`contractRates()` / `org.commission`). Never hard-code one.

## 1. Decisions (final)

| # | Q | Decision |
|---|---|---|
| D1 | Q1, Q3–Q5, Q7–Q16, Q18, Q19, Q21–Q30 | The map's recommendation is taken as written. The specific calls are listed below. Live numbers everywhere; every difference from Figma is in §1.1. |
| D2 | Q2 | **Real seed bookings back-fill the 7-day chart** (`scripts/seed/bookings.mjs`, "Wave 7 backfill" block). Al Aziziyah only (Naseem and Sharaie have no services).<br>Day totals (not cancelled, existing rows included): Mon 7 = 44, Tue 8 = 46, Wed 9 = 41, Thu 10 = 38, Fri 11 closed, Sat 12 = 36, Sun 13 = 24 (live, untouched) → **229**, the drawn total. Channel mix 59 / 26 / 15 (target 58 / 27 / 15).<br>Rows: doctors on shift (mirror of the schedule pattern), 30-min free slots inside branch hours (Thu 8–16, Sat 16–22, else 8–22, break 13:00–13:30), round-robin across doctors. 7–9 Dec also carry 1 no-show (Nabdi) and 1 cancelled walk-in a day. 183 new rows, `filled: true`, ids **NB-B-4377…4559** (below the Wave 2 pool, in createdAt order). The next booking id is still NB-B-4825.<br>They flow through payments, invoices, settlements, visits and reviews by the normal generators. Invoice numbering stays sequential with no gaps: it now runs **INV-1448-01361…02417** (1057; was 01417…02417, 1001). The next invoice is still 02418.<br>**Finance fill rules** (`scripts/seed/finance.mjs`): a drawn week whose real lines already reach its target gets no filled lines (6–12 Dec now has 195 real lines, the drawn 146 is gone). `CLINIC_MIX` subtracts the real Jumada II clinic money per channel, so the Jumada II totals stay nabdi 12,650 / online 12,080 / walk-in 7,950 and the Nabdi invoice stays 1,265.00. No total is hand-patched.<br>Tests that pinned Wave 5/6 numbers are updated (finance, wave5-routes, wave5-review, wave6-routes). See §1.2 for old → new. |
| D3 | Q6 | **Coordinator Dashboard** = `layout: 'home-care'`: page top without check-in / new booking, the KPI row = 4 home-care minis (`kpis.homeCare`), Home care card full width, and the Alerts card with only the rows they can see.<br>**Field** (no bookings read, no dispatch, `track-visit` = own, the visits tab open): `/` redirects to **`/home-care/visits`** through `dashboardRedirect(s)` + `refuseTo()`. The target is not `/`, so there is no loop. `dashboardFor(s)` itself never redirects: it calls the module reads (which `refuseTo('/')`) only behind non-redirecting gates (`canReadBookings`, `access() !== 'none'`, hidden modules). |
| D4 | Q12, Q13 | **Alerts** (`alertsFor`, max 5, sorted danger → warning → success, the badge = the rows the role sees):<br>conflict → `canReadSchedule` + `can('schedule-conflict')`, the nearest future `shiftConflicts`, href `/schedule/staff?week=<week>`.<br>paused → `canReadBookings`, **over the user's own branches only**; href `/settings/branches` only with `pause-bookings` / `facility`, else no chevron.<br>refund → `can('refund')`, the nearest awaiting non-overdue request, href `/finance/payments?request=<id>`.<br>reviews → `reply-review` any, href `/reviews?tab=awaiting`.<br>service → `edit-service` any, the latest log entry with result `approved` (SL-2), href `/services/log`.<br>Each row is built inside its own try: a failing source drops the row and sets `alertsError`. |
| D5 | Q16 | **Setup / Empty**: `setupState` = facility (name + MoH licence + email or phone; the logo is optional, because the seed logo is null), ≥ 1 approved service, working days for ≥ 1 branch, a verified bank, users > 1 (optional). Empty shows when one of the first 4 is not done. Dev `?state=empty` forces it (`forceEmpty`). Taiba is fully set up, so Empty never shows on live data. |
| D6 | Q17 | **Tour 19 visit-status** = Visits tab → own visit row → visit detail timeline → «ارسل رابط التتبع» → a centred text step (anchor `null`) about the patient code. No dev buttons are anchored. |
| D7 | Q18 | **Tour list by role**: `toursFor(role, { hiddenModules })` lists a tour when access is **full or a doing partial** (`open-case-only`, `request-only`, `own`, `home-services`), never a `read` partial. Partial users get the shorter list `stepsFor(tour, role)` (steps with `need: 'full'` drop). |
| D8 | Q20 | **Help tours card** = the role's **4 suggested** tours + an outline «كل الجولات (N)» that opens a **Sheet** grouped by module. Suggested (`SUGGESTED`, topped up to 4 from the role's list when one is not allowed):<br>admin: firstDay, reply-request, case-plan, dispatch (as drawn)<br>receptionist: firstDay, reply-request, check-in, new-booking<br>doctor: firstDay, case-plan, no-show, reply-review<br>coordinator: firstDay, dispatch, substitute, track-visit<br>field: firstDay, visit-status, track-visit, leave-holidays<br>accountant: firstDay, settlement, refund, invoices<br>N for the admin is 32 (visit-status is field only). |
| D9 | Q21 | **Registry** `src/lib/domain/tours.js`: 33 tours, ids 0–32 (0 = `firstDay`, 1–32 = the DESIGN_LOG flow numbers), key = flow key. Wave 6 keys are aliases: `TOUR_ALIASES = { acceptBooking: 'reply-request', treatmentPlan: 'case-plan', dispatch: 'dispatch' }`; every action and `helpPage().tours` read through `normalizeTourKey`. Minutes: ≤ 4 steps → 2, 5–6 → 3, firstDay 3. **147 steps** in all. |
| D10 | Q22 | **Progress per user**: `users[].prefs.tours = { pending, step, routes, startedAt, done: { [key]: at }, dismissed: { [key]: at } }` (read with `tourProgress(prefs)`). Actions in §3. |
| D11 | Q23 | **Routes are resolved on the server at tour-start** from live data in the branch scope (tokens: booking, case, payCase, conflictWeek, assignedVisit, ownVisit, plan, week, invoice). A token with no row → that step's route is `null` and the engine shows the step centred. A missing / hidden anchor also shows the popover centred; an `optional` step is skipped when its anchor is not on the page. Several elements with the same id (page-primary in the full row and the round compact button; user-menu in the sidebar and the header): the engine takes the **first visible** match. |
| D12 | Q24, Q25 | Tour UI = DS Popover + Button + Progress + Badge only (builder B). Tours never press anything and never write data other than their own progress. |
| D13 | Q27 | Greeting by Riyadh hour: < 12 «صباح الخير» / "Good morning", else «مساء الخير» / "Good evening" (`greetingKey`). |
| D14 | Q28 | **Help `?article=<id>`** opens the article sheet, then clears the param (`router.replace`). New article **`commission`** (topic finance, 2 min, related settlement), built from `org.commission`. Empty FAQ map: add a service → `price-review`, commission → `commission`, settlements → `settlement` (`SETUP_FAQ`, `articleHref`). |
| D15 | Q29 | «كلّم مدير الحساب» → `useSupport().open({ managerName })` with `data.manager` (= `org.contract.accountManager`, «عبدالله الشهري»). |
| D16 | Q30 | `design-sync.json` is the final-pass agent's job, not plumbing. |

### 1.1 Differences from the map / Figma (report to the user)
- **Step count:** the map says 132 steps; the registry has **147** (the map's sum was off, the per-tour lists match).
- **Tour 17 substitute** opens on the first assigned visit today in id order, **NB-HV-4810** (12:30), not 4822.
- **Paused alert:** shown only for a paused branch in the user's own branches. The receptionist and the doctor (Aziziyah) do not see Sharaie paused; the map's §1.3 table drew it for the receptionist.
- **Service alert:** the accountant does not see it (no `edit-service`), per the Q13 rule.
- **IV drip** («محلول وريدي») is still pending in the seed, so the service row is SL-2 knee MRI approved 5 Dec (as in Wave 6 D8).
- **Live Dashboard (admin):** today 24 (15 · 5 · 4); awaiting 4, nearest 3 min; acceptance 96 %, avg reply 6 min; home-care minis 16 · 5 · 3 · 1; late NB-HV-4821 Nawaf 12 min; alerts: conflict 15 Dec vs Naseem, Sharaie paused (resume 19 Dec), RQ-0001 «منيرة غ.» 150.00, 2 reviews (nearest 28 h), SL-2.
- **7-day chart:** 44 · 46 · 41 · 38 · closed · 36 · 24 = 229 (drawn 229; the day split differs from the drawing).

### 1.2 Numbers old → new (Q2 back-fill)
| Number | Before | After |
|---|---|---|
| Paying today (week 6–12 Dec) | 18,660.00 (146 sessions, gross 21,560.00, commission 2,041.00, fee 539.00) | **34,685.75** (195 sessions, gross 38,770.00, commission 2,795.00, fee 969.25); refunds 320.00 (2) unchanged |
| This week net (13–19 Dec) | 2,464.50 | 2,464.50 |
| Held | 35,490.00 (184) | 35,490.00 |
| Refunds 30 days | 1,230.00 | 1,230.00 |
| Rating | 4.6 from 1,284 | 4.6 from 1,284 |
| Invoices | INV-1448-01417…02417 (1001) | INV-1448-01361…02417 (1057), next 02418 |
| Bookings | 212 | 395 (+183), next NB-B-4825 |

### 1.3 Copy for the user to check (not drawn, Saudi conversational Arabic)
- **Help article `commission`** (`scripts/seed/settings.mjs` → `data/seed/helpArticles.json`):
  - «كيف تنحسب عمولة نبضي؟» / "How is the Nabdi commission worked out?"
  - Lead: «العمولة نسبة من سعر الخدمة، وتختلف حسب القناة اللي جا منها الحجز. النسب مكتوبة في عقدكم مع نبضي.»
  - Steps: «حجوزات نبضي: 10% من السعر، سواء دفع المريض أونلاين أو في العيادة» · «حجوزات موقعكم والحضور المباشر: بدون عمولة» · «الدفع أونلاين عليه رسوم بوابة 2.5%، وتنخصم مع العمولة من التسوية الأسبوعية»
  - Note: «عمولة اللي دفعوا في العيادة تجيكم في فاتورة نبضي الشهرية وتنخصم من تسوية الأحد اللي بعدها. مثال: كشف بـ 250.00 ريال من نبضي مدفوع أونلاين يوصلكم منه 218.75 ريال.»
- **Help errors:** `notRunning` «هالجولة مو شغّالة الحين» / "This tour isn't running right now"; `invalidStep` «هالخطوة مو موجودة في الجولة» / "That step isn't part of the tour".
- **Tour UI:** «التالي» · «رجوع» · «سكّر الجولة» · «خلصت» · «خطوة {n} من {total}» · «ما فيه شي هنا الحين، بس هنا بيطلع» · «خلصت الجولة» / «تقدر ترجع لها من المساعدة أي وقت.»
- Dashboard copy not drawn (alerts Empty «كل شي تمام، ما فيه شي يحتاجك الحين», evening greeting, card errors, coordinator KPI captions) is in `messages/<l>/dashboard/home.json`. Tour step copy is a skeleton (titles only); builders B and C write the bodies and list them for the user.

## 2. Reads

### 2.1 Dashboard — `src/lib/server/dashboard.js`
- `dashboardRedirect(s)` → `'/home-care/visits' | null` (D3).
- `dashboardFor(s, { forceEmpty })` →
  ```
  { now, date, greeting: 'morning'|'evening', layout: 'full'|'home-care'|'minimal',
    rights: { newBooking, checkIn, reports, dispatch, reply, settlement },
    setup: { steps: [{ key, href, done, optional }], done, total, next }, empty: bool,
    manager: org.contract.accountManager ({ name{ar,en}, initials, … }) | null,
    kpis: { today: { count, nabdi, online, walkin }, awaiting: { count, nearestMin (rounded up, like the chip) },
            acceptance: { pct, avgReplyMin, noData } (settings.bookingStats = Al Aziziyah's (main) history: a scope
              with Aziziyah reads it, plus the other in-scope branches' answered requests; a scope without it uses its
              own requests, none → null = «—», noData; review m2), settlement: { kind: 'paying-today'|'collecting', net, sentAt, payday },
            homeCare?: { today, done, awaiting, late } },
    awaiting: { total, nearestSec, rows: [3 requestsFor rows] },
    chart: { days: [{ date, weekday, today, closed, nabdi, online, walkin, total }], total, shares, todayCount, closedNote: { branch, weekdays } },
    today: { count, rows: [6] },
    homeCare: { minis, late: { …row, trackingSent }, practitioners: [3, each + today { done, total, limit }], canAutoAssign },
    alerts: [{ kind, tone, icon, href|null, … }], alertsError,
    sees (false → no Alerts card), reviews, money }
  ```
  A section the role can't read is absent; a section that threw is `{ error: true }` (show that card's inline error, the rest of the page stays).
- Pure helpers: `src/lib/domain/dashboard.js` (`greetingKey`, `chartFrom`, `percentShares`, `openToday`, `topPractitioners`, `ALERT_KINDS`, `sortAlerts`, `SETUP_STEPS`, `setupState`, `SETUP_FAQ`, `articleHref`).
- `reviewSummary` adds `nearestReplyHours`.
- Page: `src/app/[locale]/(app)/(dashboard)/page.jsx` → `<DashboardBody>{empty ? <DashboardEmpty data/> : <DashboardHome data/>}</DashboardBody>` (dev `?state=loading|error|empty` kept).

### 2.2 Tours — `src/lib/domain/tours.js` (pure, client + server)
`TOURS`, `TOUR_BY_KEY`, `TOUR_KEYS`, `STEP_COUNT`, `TOUR_ALIASES`, `normalizeTourKey`, `TOUR_TOKENS`, `tokensOf`, `fillRoute`, `DOING_PARTIALS`, `tourAccess`, `toursFor`, `stepAllowed`, `stepsFor`, `tourRoles(key)` → `[{ role, scope }]`, `TOUR_MODULES`, `SUGGESTED`, `suggestedFor`, `tourProgress`.

### 2.3 Tours — `src/lib/server/help.js`
- `helpPage(s)` keeps the legacy `tours` (Wave 6 card) and adds **`tourCard`** = `tourCardFor(s)` → `{ suggested: [TourRow], groups: [{ module, tours: [TourRow] }], total, pending }`; TourRow = `{ key, id, module, minutes, steps, roles: [{ role, scope }], scope, done, doneAt, pending }`.
- `tourPlan(s, tour, user)` → `{ href, steps: [{ n, anchor, route, optional }], routes, missing }`. A `/` route resolves through `dashboardRedirect(s)` (field → `/home-care/visits`; review M1).
- `activeTourFor(s)` → `{ tour, step, steps, href } | null` — feed it to the TourProvider from the app layout. Never redirects, never writes.

## 3. Actions

| Route | Body | Reply | Errors |
|---|---|---|---|
| `help/tour-start` | `{ tour }` (aliases OK) | `{ tour, href, steps, missing }`; stores pending, step 0, routes, startedAt (replaces a running tour) | 422 `invalidBody`, 403 `forbidden` |
| `help/tour-step` | `{ tour, step }` (index into the role's steps) | `{ tour, step }` | 409 `notRunning`, 422 `invalidStep` |
| `help/tour-end` | `{ tour, outcome: 'done'|'closed' }` | `{ tour, outcome }`; clears pending, stamps done / dismissed | 409 `notRunning`, 422 `invalidBody` |

All three: `actionRoute(null, fn, { need: 'any' })`, so every role can run them. Client: `useModuleAction('help').run('tour-…', body)`.
`useTourStart()` (`src/components/portal/tours/use-tour-start.js`) → `{ start(tourKey), pending }`: a plumbing stub that posts tour-start and pushes `res.href`. Builder B replaces its body with the TourProvider's start and keeps the API.

## 4. Messages
`src/i18n/request.js` PARTS adds `dashboard: ['home', 'setup']` and `tours: ['clinic', 'operations']`.
- `messages/<l>/dashboard/home.json` — greetings, kpis, awaiting, chart, today, homeCare, alerts, reviews, money, cardError (ICU Arabic plurals one / two / few / other). **Builder A.**
- `messages/<l>/dashboard/setup.json` — greeting, caption, setup steps, help card. **Builder A.**
- `messages/<l>/tours/clinic.json` — `ui.*` (next, back, close, done, stepOf, nothingHere, finished, `scope: {}` for the Q19 scope words), `firstDay` and tours 1–16 `{ title, steps: { <n>: { title, body } } }`. **Builder B.**
- `messages/<l>/tours/operations.json` — tours 17–32. **Builder C.**
- `messages/<l>/help.json` `errors.notRunning`, `errors.invalidStep` (done).

## 5. Anchors (`data-tour="<id>"`)
One element per id. In lists, only the **first** row / card carries it. The id goes on the real control (or its wrapper when the control is a DS component that does not pass props through).

### 5.1 Done (generic, plumbing)
| id | File | Element |
|---|---|---|
| `nav`, `nav-<module>` (incl. `nav-help`) | `portal-sidebar.jsx`, `portal-rail.jsx` | nav list / item |
| `branch-switcher`, `user-menu` | `portal-sidebar.jsx`, `portal-rail.jsx`, `portal-header.jsx` (user-menu) | trigger |
| `notifications-bell` | `nabdi/dashboard-header.jsx` | bell button |
| `bookings-status` | `bookings-status.jsx` | status label |
| `paused-banner` | `paused-banner.jsx` | banner |
| `pause-options`, `pause-confirm` | `pause-dialog.jsx` | RadioGroup, confirm Button |
| `tab-<value>` | `page-top.jsx` | every TabsTrigger (values: requests, list, calendar, checkIns, workingDays, staff, rules, leave, mine, pending, log, dispatch, visits, plans, practitioners, settlements, invoices, payments, statements, all, awaiting, unread, reported) |
| `page-primary`, `page-secondary`, `page-export` | `page-top.jsx` (PageActions, CompactPrimary, Blocked) | page actions; `tour` prop prefixes them (`greeting` on the Dashboard) |

### 5.2 Builder B (tours 0–16)
| id | Tour | File | Element |
|---|---|---|---|
| request-countdown, request-accept, request-decline | 2 | `bookings/requests/request-card.jsx` | first card's countdown chip, Accept, Decline |
| decline-reasons | 2 | `bookings/requests/decline-dialog.jsx` | reason RadioGroup |
| booking-patient, booking-service, booking-doctor, booking-time | 3 | `bookings/new/booking-steps.jsx` | each step block |
| booking-confirm | 3 | `bookings/new/booking-summary-card.jsx` | confirm Button |
| booking-row | 4 | `bookings/list/list-view.jsx` | first row |
| booking-cancel | 4 | `bookings/detail/detail-view.jsx` | Cancel button |
| cancel-reason | 4 | `bookings/detail/cancel-dialog.jsx` | reason field |
| board-expected, board-checkin, board-waiting, board-noshow, board-insession, board-case | 5, 6, 7 | `bookings/check-ins/board.jsx` | columns + first card's check-in / no-show / open-case buttons |
| checkin-code | 5 | `bookings/check-ins/check-in-dialog.jsx` | code field |
| noshow-confirm | 6 | `bookings/check-ins/no-show-dialog.jsx` | confirm Button |
| plan-add | 7 | `bookings/case/case-view.jsx` | add-service button |
| plan-table | 7 | `bookings/case/plan-table.jsx` | table |
| pay-code, pay-newcode, pay-cash | 8 | `bookings/case/pay-view.jsx` | code card, new-code button, cash button |
| cash-amount | 8 | `bookings/case/record-cash-dialog.jsx` | amount field |
| hours-day, hours-special | 9 | `schedule/hours/working-days-view.jsx` | first day row, special-hours block |
| staff-grid, staff-conflict | 10, 13 | `schedule/staff/staff-week-view.jsx` | grid, first conflict chip |
| shift-form | 10 | `schedule/staff/shift-sheet.jsx` | form |
| conflict-options, conflict-confirm | 13 | `schedule/staff/resolve-conflict-dialog.jsx` | RadioGroup, confirm |
| rule-card, rule-slot-add | 11 | `schedule/rules/rules-view.jsx` | first rule card, add-slot button |
| leave-table, leave-approve | 12 | `schedule/leave/leave-table.jsx` | table, first approve button |
| holidays | 12 | `schedule/leave/holidays.jsx` | card |
| service-visible, service-menu | 14, 15 | `services/catalog-view.jsx` | first row's visibility Switch, row menu |
| service-sheet | 14 | `services/overlays.jsx` | sheet body |
| dispatch-awaiting, dispatch-assign, dispatch-map, dispatch-practitioners | 16 | `home-care/dispatch/dispatch-view.jsx` | awaiting list, first Assign, map, practitioners panel |

That is 26 bookings + 12 schedule + 3 services + 4 home-care dispatch = 45 ids.

### 5.3 Builder C (tours 17–32)
| id | Tour | File | Element |
|---|---|---|---|
| visit-practitioner, visit-timeline, visit-sendlink | 17, 18, 19 | `home-care/visit/detail-view.jsx` | practitioner block, timeline, «ارسل رابط التتبع» |
| substitute-channels | 17 | `home-care/visit/overlays.jsx` | channel choice |
| visit-row | 18, 19 | `home-care/visits/visits-view.jsx` | first row |
| plan-card | 20 | `home-care/plans/plans-view.jsx` | first card |
| plan-sessions | 20 | `home-care/plans/plan-detail-view.jsx` | sessions list |
| practitioner-row, practitioner-licence | 21 | `home-care/practitioners/practitioners-view.jsx` | first row, its licence badge |
| settle-weeks, settle-bank, settle-pdf | 22 | `finance/settlements/settlements-view.jsx` | weeks table, bank block, PDF button |
| invoice-row, invoice-actions | 23 | `finance/invoices/invoices-view.jsx`, `row-actions.jsx` | first row, its actions |
| send-channels | 23 | `finance/invoices/send.jsx` | the send-to-patient block wrapper (not the shared `send-to-patient.jsx`) |
| refund-request, refund-approve | 24 | `finance/payments/payments-view.jsx` | first request row, approve button |
| refund-form | 24 | `finance/payments/refund-dialog.jsx` | form |
| report-range, report-channels | 25 | `finance/statements/statements-view.jsx` | range field, channel filter |
| statement-format | 25 | `finance/top/statement-dialog.jsx` | format choice |
| review-card, review-reply, review-report | 26, 27 | `reviews/list/review-card.jsx` | first card, reply, report buttons |
| review-composer | 26 | `reviews/list/composer.jsx` | composer |
| report-reason | 27 | `reviews/list/overlays.jsx` | reason choice |
| settings-nav | 28 | `pages/settings/settings-nav.jsx` | nav |
| facility-preview | 28 | `settings/facility/facility-view.jsx` | preview card |
| branch-menu | 28 | `settings/branches/branches-view.jsx` | first row menu |
| clinic-visible | 28 | `settings/clinics/clinics-view.jsx` | first row's Nabdi Switch |
| users-invite, users-table, permissions-link | 29 | `settings/users/users-view.jsx` | invite button, table, permissions link |
| permissions-matrix | 29 | `settings/permissions/permissions-view.jsx` | matrix wrapper |
| contract-rates | 30 | `settings/contract/contract-view.jsx` | rates block |
| bank-account, bank-change, bank-methods | 30 | `settings/bank/bank-view.jsx` | account card, change button, methods card |
| channel-card, channel-branch, channel-copy | 31 | `settings/channels/channels-view.jsx` | first card, first branch cell, copy-link button |
| prefs-scope, prefs-matrix, prefs-quiet | 32 | `settings/prefs/prefs-view.jsx` | scope switch, matrix, quiet hours |

That is 9 home-care + 12 finance + 5 reviews + 18 settings = 44 ids.

A builder who finds an id that can't sit where the table says may rename it in **their own tours' entries** in `tours.js` (B: ids 0–16, C: 17–32) and must say so in their report. Nothing else in `tours.js` changes.

## 6. Builder split

| Builder | Owns | Reads / uses |
|---|---|---|
| **A — Dashboard** | `src/components/portal/dashboard/**` (replace the `dashboard-home.jsx` / `dashboard-empty.jsx` stubs), `src/components/portal/pages/dashboard/**`, `src/app/[locale]/(app)/(dashboard)/**`, `messages/<l>/dashboard.json` + `messages/<l>/dashboard/**` | `dashboardFor` (§2.1), `useTourStart().start('firstDay')`, `useSupport().open({ managerName })`, the existing `CheckInDialog`, `AutoAssignDialog`, `articleHref`; Empty greeting from `setup.json` |
| **B — tour engine + entry points + tours 0–16** | `src/components/portal/tours/**` (TourProvider mounted in the app layout, fed by `activeTourFor(s)`; replace the `useTourStart` body), `src/components/portal/help/**` (ToursCard → `tourCard` + «كل الجولات (N)» Sheet), the app layout mount line, the §5.2 anchors in `components/portal/bookings/**`, `schedule/**`, `services/**`, `home-care/dispatch/dispatch-view.jsx`, `messages/<l>/tours.json` + `messages/<l>/tours/clinic.json` (incl. `ui.scope` words), `messages/<l>/help.json` + `help/**` | actions §3, `tours.js` §2.2 |
| **C — tours 17–32** | the §5.3 anchors in `components/portal/home-care/**` (except `dispatch/dispatch-view.jsx`), `finance/**`, `reviews/**`, `settings/**`, `pages/settings/**`, `messages/<l>/tours/operations.json` | `tours.js` §2.2 |

Nobody else edits `src/lib/**`, `scripts/seed/**` or `data/seed/**`; ask the lead.
