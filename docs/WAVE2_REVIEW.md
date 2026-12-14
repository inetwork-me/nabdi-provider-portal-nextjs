# Wave 2 review: Bookings, Cases and Pay at clinic

## How I reviewed it

- **Repo:** `D:\INetwork\Nabdi\Provider Portal\provider-portal-web`, HEAD caf2d2c.
- **Server:** read-only review against http://localhost:3400. I reset the demo data after every mutating run.
- **Evidence** is under `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\review2\`:
  - `visA\`: Requests, List, Calendar, Check-ins, states and booking overlays vs Figma.
  - `visB\`: Detail, New booking, Case, Pay and case overlays vs Figma. It has `app\` and `fig\` subfolders.
  - `e2e\`: the end-to-end run, with screenshots `01-…16-…png`.
  - `raw\`: page HTML pulled with curl.
  - Scripts: `roles.mjs`, `rolesui.cjs`, `stale.mjs`, `branch.mjs`, `counts.cjs`, `field.cjs`.

**End to end.** The full chain works in the UI as admin: request, accept, check-in, send in, open case (patient code), add service, save draft, send plan, remind, pay page (code NB-P-5532), simulate mada payment, paid.

- Every step showed the Figma toast.
- The sidebar badge went from 4 to 3 after the accept.
- There were 0 console errors.

**Unit tests:** 61 of 61 pass (`npm test`).

---

## Blocker

### B1. Roles without the Bookings module still receive every booking in the server HTML
- Affects field practitioner and coordinator on every `/bookings/**` route.
- `module-gate.jsx:26` calls `redirect()` in the layout, but the page segment streams its Suspense content in parallel. So the first response still contains the whole data set.
- Evidence: `curl -b pp_as=field http://localhost:3400/en/bookings/list` returns 495 KB of HTML with all 212 bookings, including patient names, services, times and `demoCode` (the check-in codes). The `demoCode` grep counted 212.
- The browser then shows Home («This part is coming soon.»), so the leak can't be seen on screen.
- The same happens on `/bookings`, `/bookings/:id`, `/check-ins` and `/cases/*` for these roles.
- In production `demoCode` is dropped, but names and appointments still leak. This breaks the roles table and the privacy rule.
- Fix: check the module in the page or in the read helpers, before any data is read.

### B2. Editing a plan leaves the live payment code at the old amount, so the patient is charged the stale total
- Route: `pay-code-new/route.js` with `case-save/route.js`.
- Repro (`stale.mjs`):
  1. `pay-code-new {caseId: NB-C-2207}` → payment `amountHalalas` 259000.
  2. `case-save` keeps one line → totals.gross 144000.
  3. `pay-simulate` → payment `amountHalalas` 259000, which is paid and recorded as `case.status: 'paid'`.
- The same applies after `case-edit` (sent → draft, version + 1): the pending NB-P code is not voided.
- Fix: `case-save` / `case-edit` should void or reprice the pending payment. `pay-simulate` (and the future real webhook) should refuse a payment whose amount ≠ `planTotals(c.lines).gross`.

### B3. List at 768 overflows the page
- Route `/bookings/list` at 768, AR and EN. Figma 18:6784 / 33:14278.
- `scrollWidth` is 779 (AR) and 796 (EN).
- In AR the search collapses to its icon and «مسح الفلاتر» is clipped at x = −11.
- Figma at 768 draws the search plus a filter icon button, and a 3-column table (Patient · Time · Status).
- The app renders the desktop FilterBar (`src/components/nabdi/filter-bar.jsx` switches at `max-md`, and md = 768) and all 6 columns.
- Evidence: `visA\list-ar-768.png`, `visA\list-en-768.png`.

---

## Should-fix

### Server and rules

**S1. Bookings can be created or moved outside working hours.**
- `create/route.js` and `reschedule/route.js` check only past time, Friday and slot taken. They don't check the working windows (`SLOT_TIMES` 9:00–11:30 and 16:00–18:30) or the slot grid.
- Repro: `create {startsAt: 2026-12-14T03:00+03:00}` → 200 NB-B-4825. `reschedule NB-B-4818 → 2026-12-15T23:30` → 200.
- The UI only offers valid slots, so only the API is affected.

**S2. Check-in and patient codes have no attempt limit.**
- `check-in/route.js` (the no-id path looks a code up across the whole branch) and `case-open/route.js` (`{code}` → patient `nabdiCode`).
- 50 wrong codes in 3.1 s all came back 422, with no lockout or backoff. The 6-digit space can be enumerated.
- Fix: rate-limit per user and per IP, or lock after N failures.

**S3. The fixed demo clock is not limited to development.**
- `src/lib/server/clock.js:17` uses `settings.now` whenever `settings.clock === 'fixed'`, which is the seed default, in any `NODE_ENV`.
- In a production build, requests never expire, payment codes never expire server-side, and no-show timing is frozen.
- Fix: guard it with `NODE_ENV !== 'production'`, as `demoCode`, `pay-simulate` and `DevState` already do.

**S4. Some controls look enabled but the server refuses them.**
- Booking detail «أرسل التفاصيل» / "Send details" is enabled for doctor and accountant (`rolesui.cjs`), but `send-details` sits on the `new-booking` flow and returns 403 for both.
  - Either disable it with the tooltip, or move the action to a flow those roles have.
- `/bookings/new` opens for doctor and accountant, who can walk steps 1–4. Only the page action is blocked, and the final `create` returns 403.
  - Gate the route, or block the step actions.

**S5. The List ships the whole branch to the client.**
- `bookings/list/page.jsx:27` passes `bookingsFor(s)` (all 212 rows, every date) to `ListView` and filters on the client. That is 705 KB of HTML for 8 visible rows.
- Check-ins is 324 KB and Requests 237 KB.
- Fix: filter and page on the server (search params), or at least limit the List to the selected period.

**S6. The Send-plan dialog copy is always masculine.**
- `messages/en/bookings/case.json:150`: "He approves and pays… reaches him…".
- `messages/ar/bookings/case.json:150`: «يوافق ويدفع… يوصله».
- Sending to Hind (f) reads «He approves» (`e2e\10-senddlg.png`).
- The check-ins board already uses `sexOf()` with `{sex}` select. The case builder didn't, here or in `case.patient` copy elsewhere.

**S7. The Day view's per-doctor counts include awaiting requests but say "bookings".**
- Day heads: Reem «9 bookings», Fahad «7». Their sum is 26.
- Month 4 Rajab says «24 bookings · 2 awaiting», and Check-ins "Expected today 24".
- The plumbing says counts must agree across views. Either exclude requests from the head count or label them the way Month does.

### Roles and flows (implemented per the lead's table; flagging the effect)

**S8. A doctor can't «ابدأ/خلّص الجلسة».**
- `send-in` and `finish` both use flow `check-in` (admin, receptionist), so the doctor sees «خلّص الجلسة» blocked on their own patient (`rolesui.cjs`, doctor on check-ins).
- See Q1 below.

### Visual (from the Figma comparison; details and screenshots in visA / visB)

- **S9. Check-ins at 1440: the board columns aren't equal height** (23:8535).
  - `check-ins/board.jsx:91` uses `grid items-start`. Expected is about 2100 px; Waiting and In session stop short.
  - This breaks the equal-height rule. Evidence: `visA\checkins-ar-1440.png`.
- **S10. Booking detail: card actions «ألغِ الحجز · اطبع» are on the end side; Figma puts them on the start side** (27:9003 / 35:19692).
  - Source: `detail/detail-view.jsx:186` `justify-end`.
- **S11. Booking detail at 768 has the wrong layout** (27:9586).
  - The key-value grid stays at 3 columns (`detail/key-value-grid.jsx:8` `sm:grid-cols-3`); Figma uses 2.
  - Card order: Figma is Details → Patient + Payment side by side → Send → Activity. The app puts Activity second and stacks the rest.
- **S12. New booking: the «رجوع · كمّل للتأكيد» footer sits on the left edge in AR; Figma puts it on the right** (29:9575 / 29:10641).
  - Source: `new/new-booking-view.jsx`, `justify-end`.
- **S13. Pay at 768: «رجوع للحالة» is on the wrong side** (37:21398).
  - Source: `case/pay-view.jsx:157` `self-end`; it should be `self-start`.
- **S14. Touch targets under 44 px at 768, on every screen:**

  | Control | Size |
  |---|---|
  | Tabs | 29 high |
  | Accept / Decline / Check in / Send in / round New booking | 36 |
  | Calendar prev / next / Today | 32 |
  | List ⋯ | 32 |
  | Chip × | 24 |
  | Pager | 36 |
  | New booking week arrows | 32 × 32 |
  | «تواريخ ثانية» | 32 high |
  | Slots | 40 high |
  | Plan trash | 32 |
  | Pay «رمز جديد» / «اطبع الرمز» | 32 high |
  | Dialog footers | 36 high |
  | Dialog × | 32 |

  Figma itself draws 36 px controls at 768, but brief §7.9 requires 44.
- **S15. List search: no ⌘K hint.** Figma draws the kbd chip; the code passes `shortcut: false` (`list/list-view.jsx:164`).
- **S16. Week view at 768** (21:8389 / 35:15467):
  - Title: Figma «من 4 إلى 10 رجب», app «4 – 10 رجب 1448».
  - Column heads: Figma «أحد / 4 رجب», app «الأحد 4 / 5 حجوزات».
- **S17. Day view at 768, EN swipe hint** (35:13986):
  - Figma: "Swipe sideways to see more doctors (…)".
  - App: "Swipe left and right to see the other doctors (…)".
- **S18. Month view: closed Fridays aren't muted, and the day count is grey where Figma has it primary** (22:7990).
- **S19. List Loading: the skeleton rows are missing the 2 end-side bars and are too faint** (31:11674).

---

## Nit

### Server and code
1. **`case-save` wipes a note that wasn't sent.** With `{notes:{complaint:'a'}}` it sets `diagnosis` to `''` (`case-save/route.js`, the `notes` line). Merge with `c.notes` instead.
2. **Action responses ignore the booking's channel.**
   - `case-save` and `case-send` return `totals: planTotals(next.lines)`, which defaults the channel to `nabdi`.
   - A walk-in case would get 10% commission in the response. The UI recomputes it correctly (`case-view.jsx:86`).
3. **The Reschedule slot lookup is heavy.** `rescheduleSlots` (`detail/slots-action.js`) loops 35 days × `slotsFor`, and each call re-reads and parses bookings and requests from disk. That is about 70 file reads per dialog open.
   - It is otherwise safe: session, branch-scoped `bookingById`, read-only, and days clamped to 63.
   - It has no role check, so any role, field included, can read slots for a booking in its branch. This is harmless but inconsistent.
4. **Seed vs the slot grid.** 13 of the 212 seeded bookings sit outside `SLOT_TIMES` (08:00, 08:30, 12:00–15:00). For example, Omar NB-B-4818 is at 2:00 PM, so the Reschedule dialog can't show his current time. See Q4.
5. **Requests vanish on the client while the counts stay.** With the fixed clock, `requests-view.jsx:29` hides a card when its client countdown hits 0 (Lama after about 3 min). The server, sidebar badge (4) and KPIs still count it.
6. **Check-in has no time window.** Hind (4:00 PM) checked in at 10:40. Is there an earliest check-in time?
7. **No route tests.** There are no tests for the 403 matrix, the CSRF guard, or the action validation. Only domain tests exist.
8. **Wrong plurals:**
   - EN: "Plan total · 1 sessions & services".
   - AR sr-only countdown: «باقي 3 دقيقة» (`countdown-chip.jsx:32`).
   - Week AR: «2 حجوزات» should read «حجزين».

### Copy and visual (Figma diffs, from visA / visB)

**List**
9. Chips are ordered with نبضي rightmost; Figma has حضوري · أونلاين · نبضي.
10. EN reset reads "Clear filters"; the plumbing says "Reset filters" (DS default in `nabdi/filter-bar.jsx:33`).
11. The EN Amount column is right-aligned; Figma has it start-aligned.
12. Sub-lines use full service names; Figma uses short ones.
13. The default ascending sort fills page 1 with 7 «حضر» rows.

**Calendar**
14. Legend swatches are circles; Figma uses rounded squares.
15. The EN Day head reads "Internal medicine"; Figma has "Internal med.".
16. On Day AR 1440, the now-line crosses Sultan's 10:20 block label.
17. Month EN shows "Shaʻban" with U+02BB.

**Check-ins and Requests**
18. In session column order: Rahaf comes before Mohammed; Figma has Mohammed first.
19. The Empty Requests body wraps to 2 lines; Figma has 1.

**Booking dialogs**
20. Reschedule (31:10635): slots are 5 per row, Figma 4; booked slots are struck through, Figma only mutes them; EN "the Nabdi app" vs Figma "Nabdi app".
21. Cancel body: AR «الأحد 4 رجب · 2:00 م» vs Figma «4 رجب 2:00 م»; EN "· 2:00 PM" vs Figma ", 2:00 PM".
22. AlertDialogs are 400 wide; Figma 464, so the No-show AR body wraps to a 3rd line.
23. Check-in dialog is 512 wide; Figma 424. The OTP label should be centred.

**New booking**
24. Past slots today are labelled and announced «(محجوز)» / "(booked)". They should read as past.
25. The compact stepper fill at 768 is about 80%; Figma (step 4 of 5) is about 60%.

**Case**
26. Add service: the list isn't filtered to the case's clinic, and nothing is preselected. Figma shows Knee physio selected, 8 × 180.
27. Remove service EN reads "Remove Knee physiotherapy session from the plan?"; the Figma pattern is "Remove the knee MRI from the plan?". The trash aria-label has the same issue.
28. Send-plan EN reads "Sent via Nabdi app…"; Figma has "via the Nabdi app…".
29. EN item names: "Knee physiotherapy session × 8" vs Figma "Knee physiotherapy × 8", on the Pay summary and the Service-added toast.
30. Detail EN clinic: "Internal Medicine · 2nd floor" (seed `clinics.json`); Figma has "Internal medicine".

**Pay**
31. The waiting pill uses "..." instead of «…», and the text is hard-coded at `payment-code-card.jsx:35`, not in messages.
32. Record cash AR: the amount is LTR-aligned with a «ر.س» add-on; Figma has it right-aligned with no add-on.
33. The expiry chip icon is a stopwatch; Figma uses `clock`.

**Shared**
34. The Date Picker in AR shows Arabic Gregorian month names («ديسمبر 2026»). The lead's decision is Latin («13 Dec 2026»).
35. The case avatar is 56 px; Figma has 40. Summary values are regular weight; Figma uses semibold.
36. A single `pageerror` "Cannot read properties of null (reading 'parentNode')" appeared once on `/ar/bookings/check-ins`. It didn't reproduce in 3 reloads, so it is likely HMR during the parallel runs.

---

## Checked and OK

These are listed briefly, as evidence for what was covered.

- **Counts:**
  - Sidebar 4 = Requests KPI 4 = data.
  - Check-ins: Expected 24, Checked in 14 (9 done + 2 in session + 3 waiting), 58%, No-shows 1.
  - Month 4 Rajab: 24 + 2 awaiting. 5 Rajab and 7 Rajab show 1 awaiting each. Fridays are closed.
  - IDs are unique and check-in codes unique in the seed.
- **Privacy:** no phone or e-mail in any patient row, page HTML or action response. Only `phoneMasked` appears, on the detail page.
- **`demoCode`:** dev only (`NODE_ENV` guard in `clientRow` / `noCode`). `pay-simulate`, `DevState` and `/api/dev/reset` refuse in production.
- **Role 403 matrix (`roles.mjs`):** the server matches the roles table and the lead decisions.
  - Admin has full case-plan.
  - Receptionist gets `case-open` only; case-save, case-send, case-remind and case-edit return 403.
  - Accountant gets pay-* only.
  - Coordinator and field get 403 on everything.
  - The UI disables these controls with a tooltip (`data-disabled-reason`), except S4.
- **CSRF:** a foreign Origin returns 403; text/plain or form bodies return 415; GET returns 405. Writes go through `withStoreLock` with a re-read.
- **Branch scoping:** after switching to Al Naseem, `/bookings/NB-B-4818`, the case, pay, list and requests show no Aziziyah data. `cancel NB-B-4818` returns 404, and check-in by an Aziziyah code returns 422.
- **Money:**
  - 2,590.00 − 259.00 − 64.75 = 2,266.25.
  - Cash: fee 0, commission on the monthly invoice.
  - Hind's 150.00 plan: 15.00 + 3.75 → 131.25.
  - Payment fee only on online payments; per-line ranges enforced on the server (`withinLineRange`).
- **Rules:** no-show only after 15 min (button on Sultan only; the server returns `tooEarly`). The 10-minute code with expired state works.
- **Send to patient:** SMS / WhatsApp / Email / Printed + app. A missing contact is disabled with its reason, never hidden.
- **Formatting:** Hijri first, Sunday weeks, Latin digits, IDs LTR.
- **Button order:** Arabic primary rightmost everywhere (including dialogs); English primary last.
- **Styling:** no ghost buttons, no gold, aria-labels on icon-only buttons, visible focus ring.
- **Console:** no hydration warnings.

---

## Figma ambiguity / questions for design

- **Q1. Who sends in and finishes a session?** Flow 5 "Check in" is admin and receptionist, so the doctor can't press «خلّص الجلسة». Should the doctor (or flow 7) own send-in / finish?
- **Q2. Pay at clinic from a draft plan.** The draft frame shows «تدفع هنا بدل؟ · الدفع في العيادة», and the seed has a pending NB-P-5531 on draft NB-C-2207. Must the plan be sent (or approved by the patient) before a code or cash can be taken? Today the server allows paying a draft.
- **Q3. English "primary last" vs Figma order.** Figma EN draws "Send details" before "Print" (35:19695), and "New code" before "Print code" (41:23060 / 41:24928). The app follows the rule.
- **Q4. Working hours.** The slot grid is 9:00–11:30 and 16:00–18:30, but the Day view and Figma rows have bookings at 8:00, 12:30 and 13:00–15:00 (e.g. Omar at 2:00 PM). Which hours are real?
- **Q5. List total.** Figma says «24 حجز» and 10 pages for "this week". In the data, 24 is *today* and the week has 78.
- **Q6. 768 page actions.** The secondary actions (Export, Save draft, Reschedule) aren't drawn at 768. Today they disappear; Figma doesn't say whether they move to an overflow ⋯.
- **Q7. Month view details:**
  - The load bar in RTL fills from the left in Figma; the app fills from the start (right).
  - Past days have no bar in Figma; the app draws one.
- **Q8. Week view: Rahaf (in session)** is drawn confirmed purple in Figma; the app uses the checked-in green.
- **Q9. «مطبوعة» (Printed) row.**
  - The app adds it to «وين نرسل الخطة؟», but 37:18044 doesn't draw it. It follows the brief's Send-to-patient rule.
  - The New-booking confirm step has no Printed row.
- **Q10. «افتح ملف المريض».** Figma draws it enabled; the app disables it (no patient-file module).
- **Q11. Back chevron in AR.** Figma draws «رجوع» with a left-pointing chevron (29:9824, 37:21237); the app points it right.
- **Q12. Percent in Arabic.** Figma AR 1440 has «(10%)» and AR 768 has «(%10)». The app uses «(%10)».
