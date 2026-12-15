# Wave 7 review: Dashboard + guided tours + final pass (independent, read-only)

Repo `D:\INetwork\Nabdi\Provider Portal\provider-portal-web` at `28d954b` (scope `75a287d..HEAD`, 22 commits). Dev server :3400, demo clock Sun 4 Rajab 1448 / 13 Dec 2026 10:40.

How I checked:
- I read `lib/server/dashboard.js`, `lib/domain/dashboard.js`, `lib/domain/tours.js`, the Wave 7 part of `lib/server/help.js`, the three `help/tour-*` routes, `actions.js` / `http.js` (CSRF), the tour engine (`tours/tour-provider.jsx`, `tour-popover.jsx`, `tour-engine.js`, `use-tour-start.js`) and the Dashboard cards.
- API runs with `pp_as=<role>` (scratchpad `w7review\api.mjs`, `routes.mjs`): `tour-start` for all 33 tours × 6 roles, every resolved step route loaded for its role (status + `NEXT_REDIRECT` in the body), validation, cross-origin, `text/plain`, step / end edge cases, cross-user progress.
- Dashboard RSC payload per role (`dash.mjs`): admin, receptionist, doctor, coordinator, field, accountant, and the branch admin Turki (Naseem; set `settings.currentUserId` on a fresh store, then reset).
- Seed spot checks with Node on `data/seed` (= `data/db` after a reset): invoice numbering, invoice ↔ payment ↔ booking, the 183 back-fill rows, settlement week 6–12 Dec.
- Playwright: Dashboard AR/EN × 1440/768 (Home, `?state=loading|empty|error`) + coordinator / doctor / accountant / receptionist at 1440 + a 390 check (`shots.cjs`, `m390.cjs`, `ov.cjs`); tours: firstDay as field, pay-at-clinic as accountant, case-plan as receptionist, check-in with the page dialog open + Esc (`field.cjs`, `dlg.cjs`, the final-pass `run-tours.mjs`).
- Store reset after every write run and at the end.

What holds (no finding):
- **Settlement math:** 195 lines with `settleWeek 2026-12-06`, gross 38,770.00; commission 10 % of Nabdi 27,950.00 = 2,795.00; fee 2.5 % of 38,770.00 = 969.25; refunds 320.00 → **34,685.75**, as shown in the KPI.
- **Invoices:** 1057, INV-1448-01361…02417, no gaps, no duplicates, issue dates in number order. Every invoice has its payment, with the same amount, branch and booking. No paid payment is missing an invoice. Back-fill: 183 rows, Aziziyah only, done / no-show / cancelled, 180 payments (177 done + 3 prepaid Nabdi no-shows). Chart days 44 · 46 · 41 · 38 · – · 36 · 24 = 229.
- **Dashboard per role:** the money net shows only for admin and accountant. Receptionist, doctor and coordinator have no `money` or `kpis.settlement`. The coordinator gets `layout 'home-care'`. The field user gets a stream redirect to `/home-care/visits`, with no loop. A section that throws comes back as `{ error: true }` and renders `CardError` / `KpiError`. Turki (Naseem) sees only Naseem money (net 0) and no Sharaie paused alert.
- **Tour actions:** CSRF (foreign Origin → 403, non-JSON → 415). Role gating matches `toursFor`: every non-listed tour → 403, for all 6 roles. Bad keys (`constructor`, `__proto__`, numbers, arrays) → invalidBody. Step must be an in-range integer. Another user's tour → 409 notRunning. Only `users[].prefs.tours` is written.
- **Every resolved tour route** loads for its role without a redirect, **except one** (M1).
- **Engine:** DS parts only (Popover, Button, Progress, Badge). Order: Arabic primary rightmost, English primary last. z-60 above dialogs. Focus goes to «التالي» on each step and back to the trigger at the end. Esc closes the tour first, and the page dialog stays open (checked). Popover buttons are 139 × 44 at 390. Listeners and timers are cleaned up on step change and unmount.
- **Rules:** no `ml-/mr-/pl-/pr-/left-/right-/text-left/right` added in `src` (the one hit is a comment). No ghost buttons, no gold, no native inputs added. No Arabic-Indic digits in the AR Dashboard HTML. There is no «تم» or formal wording in `tours/*` or `dashboard/*` (one nit, N5). AR/EN tour keys match 1:1, every registry step has a body, and every anchor id exists in `src`.
- **design-sync.json:** valid, 228 entries, 552 node ids, no duplicate frames, every `code` path exists. A sample of routes loads 200: `/settings/users/permissions`, `/schedule/staff/:id`, `/finance/settlements/2026-12-06`, `/reviews?tab=reported`, `/bookings/calendar?view=month`.

Counts: **0 blocker · 1 major · 6 minor · 6 nits.**

SERVER and UI touch different files, so two fixers can work in parallel.

---

# SERVER (lib/server, lib/domain, app/api)

## Major

### M1: The field user's «أول يوم في البوابة» tour dies on step 1 and stays pending
- **Flow I ran (`field.cjs`, `pp_as=field`, AR 1440):**
  1. Help → firstDay «ابدأ» (it is the first suggested tour for field).
  2. The engine pushes `/` (the tour start, and every step's route).
  3. `/` redirects the field user to `/home-care/visits` (D3).
  4. The engine sees "left the step's page" and goes to sleep (`tour-provider.jsx:144-155`).
- **What goes wrong:**
  - The popover flashes for about 0.5 s, then nothing shows for as long as you wait (12 s+).
  - `prefs.tours.pending = 'firstDay'` stays set. «كمّل» in Help does the same thing again.
  - The final-pass table ran firstDay only as admin, so this was not seen.
- **Cause:** `src/lib/server/help.js` `tourPlan()` (≈ line 190): `firstDay` starts on `/`, and step routes inherit `tour.start`. For a role that `dashboardRedirect(s)` sends away, every step route is a page the user can never be on.
- **Fix:** in `tourPlan`, resolve a `/` route through `dashboardRedirect(s)` (`'/home-care/visits'` for field). The firstDay anchors (nav, branch switcher, bell, user menu, nav-help) are shell anchors, so they exist there. Add a route test: field `tour-start firstDay` → `href` and every step route = `/home-care/visits`.

## Minor

### m1: The awaiting KPI and the awaiting card disagree on the same request
- **Scenario:** at 10:40 the nearest request has 185 s left. The KPI says «أقربها باقي له 3 دقايق» / "The nearest has 3 minutes left". The card chip on the same row says «باقي 4 د» / "4 min left".
- **Cause:** `src/lib/server/dashboard.js:103` takes `stats.nextExpiryMin`, which is `Math.floor(secondsLeft / 60)` in `bookings.js:173`. The `CountdownChip` rounds up.
- **Fix:** in `dashboardFor`, use `nearestMin: Math.ceil(rows[0].secondsLeft / 60)` (`nearestSec` is already there), so the KPI matches the chip. Leave `requestStats` as it is for Bookings.

### m2: A branch admin sees the org-wide acceptance rate for a branch with no requests
- **Scenario:** Turki (admin, Naseem, a branch with no services or bookings). The Dashboard shows «نسبة القبول 96 %», «متوسط ردك 6 دقايق», next to «بانتظار ردك 0» and «حجوزات اليوم 0».
- **Cause:** `kpis.acceptance` comes from `requestStats(s)`, which reads the org-level `settings.bookingStats` (Wave 2 demo stats), not the scope. `dashboard.js:104`.
- **Fix:** show `pct: null` («—», no caption) when the scope has no requests in the stats window, or scope the stats per branch. Bookings › Requests shows the same number, so fix it in one place (`requestStats`).

## Nits

### N1: Error status differs from the plumbing contract
`help/tour-start|step|end` answer invalidBody with **400**. WAVE7_PLUMBING §3 says 422 (invalidStep is 422 as documented). Either update §3 or pass 422 in `check(…, 'invalidBody', 422)` (`help.js` startTour / stepTour / endTour).

### N2: `stepTour` / `endTour` don't re-check that the role may still take the tour
If permissions change mid-tour, the user can still step or end it. This is harmless (prefs only), and `activeTourFor` already drops it on the next load. Listed for completeness, no change needed.

---

# UI (components/portal/dashboard, tours, messages)

## Minor

### m3: A sleeping (resumed) tour keeps a body-wide MutationObserver and a 300 ms interval running on every page
- **Scenario:** start any tour, then leave the page (or reload elsewhere). The tour sleeps (F1) and stays pending, maybe for days.
- **What goes wrong:** every page keeps `MutationObserver(document.body, { subtree, attributes: class/style/… })` plus `setInterval(tick, 300)` until the tour is finished or closed. Charts, tooltips and the live countdown chips mutate `class` / `style` all the time, so ticks keep firing for nothing.
- **Cause:** `src/components/portal/tours/tour-provider.jsx:126-206`. The effect runs the same way when `awake` is false. While asleep, it only needs to know when the route changes.
- **Fix:** when `!awake`, skip the observer and the interval. Re-check `routeMatches` in an effect keyed on `pathname` (plus `useSearchParams`) instead.

### m4: Keyboard users can't reach the tour popover once a page dialog opens under the step
- **Flow I ran (`dlg.cjs`):** receptionist, check-in tour step 3 → click the anchored «سجّل حضوره» (the check-in dialog opens) → Tab × 8 cycles «سجّل الحضور | تراجع | OTP…» inside the dialog and never reaches «التالي» or «سكّر الجولة». Mouse works. On the next step focus is moved into the popover programmatically, but step 3 has no way in.
- **Cause:** the Radix modal FocusScope traps Tab. The popover portals outside the dialog.
- **Fix:** move focus to the popover's primary when an anchor's dialog opens (watch `[role=dialog][data-state=open]` in the tick). Alternatively, give the popover a keyboard shortcut announced in `aria-describedby`. At minimum, document Esc as the keyboard way out.

### m5: EN «Today's appointments»: times wrap onto two lines
- **Scenario:** EN 1440 admin. «10:00 / AM», «10:20 / AM» and so on take two lines. Figma 61:6721 draws "10:00 AM" on one line.
- **Cause:** `src/components/portal/dashboard/today-card.jsx:56` `w-16` time column.
- **Fix:** `w-20 whitespace-nowrap` (or `min-w-16 whitespace-nowrap`). Check AR «10:35 ص» still aligns.

### m6: Dashboard overflows horizontally on phones (390)
- **Scenario:** AR and EN at 390: `scrollWidth` 400 / 401. «34,685.75» in «تسوية اليوم» runs out of its half-width KPI card (L −10 / R 401).
- **Cause:** `src/components/portal/dashboard/kpi-row.jsx:153` `grid-cols-2` at every width below lg. The StatCard value can't shrink.
- **Fix:** `grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4`, or let the StatCard value use `break-all` / a smaller size below sm. 768 and 1440 are fine.

## Nits

### N3: Rating stars are re-implemented
`dashboard/card-bits.jsx:130` `Stars` duplicates `portal/reviews/shared/rating-stars.jsx` / `portal/rating-breakdown.jsx` (same outline `star-1`, amber). Reuse the shared one so the rounding and colour stay in one place.

### N4: Awaiting row at 768: the chip and the buttons are swapped vs Figma
`awaiting-card.jsx:86-97`: at 768 (`md:max-lg:flex-row`) the row reads avatar · name · chip · buttons. Figma 56:5989 has avatar · name · buttons · chip at the end.

### N5: Tour copy facility 4: «شغّل هذا عشان تطلع العيادة للمرضى في نبضي.»
`messages/ar/tours/operations.json › facility.steps.4.body`. Suggest «شغّله عشان تطلع العيادة للمرضى في نبضي.» (shorter, more conversational).

### N6: Error state body wraps to two lines
`?state=error` at 1440: Figma 59:6790 has the body «الحجوزات والطلبات شغالة …» on one line. Ours wraps at about 300 px (`max-w` of the Empty description in `dashboard-states.jsx`). Widen to about `max-w-xl`.

---

## Left as is (checked, not defects)
- The Today card lists the no-show row first (Q8 says "not-finished … starting with the most recent no-show"), and the count 24 includes it.
- Doctors see the whole branch's today list and chart: that is the Bookings read scope for doctors since Wave 2.
- A forced `?state=empty` shows the facility step done and a primary «أضف خدمة» on live data (preview of D5).
- The 768 `page-secondary` steps centre (final pass §6, design follow-up).

## Follow-up (lead, 2026-12-15)

Fixed: M1, m1–m6 and the nits (server cf2d994 + 547fb26, UI 9b9454e + 3497990); N2 (tour step/end role re-check) left as reviewed.

Lead decision m2: branch-scoped users get request stats from their own branch; the seeded `settings.bookingStats` is the main branch's (Al Aziziyah) history, so Aziziyah and all-branch scopes keep 96 % · 6 min · 11 of 12; a branch with no history shows «—».

Final checks: lint clean · vitest 358/358 · build 270 pages · sweep 70 routes × AR/EN × 1440/768 = 280/280 · Bookings e2e 51/51 · all 33 tours and 36 cross-page links (final pass) · design-sync 228 entries.

Still open: at 768 three tour steps point at the page's secondary button, which the compact page top hides (centred instead); awaiting-row buttons at 768 don't line up across rows (chip widths differ).
