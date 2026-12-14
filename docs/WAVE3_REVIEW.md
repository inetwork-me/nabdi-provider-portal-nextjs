# Wave 3 review · Schedule & availability + Services & prices

Repo `provider-portal-web` @ `d89c063`, run against the dev server on :3400. Demo data was reset after every mutating test, and `git status` is clean. Scratch scripts and screenshots are in `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\review3\`. The Figma-vs-app pass covered 36 page captures and 32 overlay opens; its evidence is in `...\review3\figma\` and the full write-up is in `...\review3\FIGMA_COMPARE.md`.

## Acceptance results
- **LV-1, approve with "move".** This passes.
  - The Review leave dialog lists 6 affected bookings and offers Dr. Ahmed Al-Shahrani as cover.
  - The toast reads «6 مواعيد انتقلت لد. أحمد وبلّغنا المرضى».
  - The row then shows «6 مواعيد انتقلت · موافق عليها».
  - NB-B-4657 and NB-B-4672 show Ahmed on their detail page in AR and EN, with the activity «انتقل من د. نوف الدوسري إلى د. أحمد الشهراني».
  - Creating a booking for Nouf on 20 Dec is refused with `422 closedDay {reason:'leave'}`.
- **The 15% rule.** This passes at the boundaries:
  - 250.00 → 287.50 applies; 287.51 goes to review.
  - 250.00 → 212.50 applies; 212.49 goes to review.
  - Review needs a reason (`reasonRequired`).
  - `nabdi-decide` approve of SR-2 sets 450.00 and re-bases the range to 396.00–504.00.
  - Stored booking prices did not change (teeth cleaning stays 25000; dental filling stays 40000 after 400 → 460).
  - The chaining problem is in S5.
- **Health.** Unit tests pass (113/113). There were 0 console errors or hydration warnings and no horizontal overflow on any Schedule or Services route (AR and EN, 1440 and 768).
- **Server guards.**
  - Every new action returns 403 for a foreign `Origin` and 415/invalidBody for a non-JSON content type.
  - Writes return 403 for the roles without the flow.
  - `outbox` is not served by `/api/<collection>` and holds patient ids and channels only.

---

## Blocker

**B1. CSV formula injection in both exports.**
- Where:
  - `src/app/[locale]/(app)/services/export/route.js:11-14`
  - `src/app/api/actions/services/export-log/route.js:6-9`
- `cell()` only quotes `",\n`. Cells that start with `= + - @` (or tab / CR) are written raw.
- Repro:
  1. `POST /api/actions/services/add` with name `=HYPERLINK("http://x","a")`. Any admin or coordinator can do this.
  2. Both exports then contain `"=HYPERLINK(""http://x"",""a"")",…`. Excel runs it as a formula.
- Service names, log `serviceName` snapshots and the people names all reach these cells.
- Fix: prefix such cells with `'`, or a tab, before quoting.

## Should-fix

**S1. Every role can read Working days, Staff schedules, Booking rules and any staff member's detail page.**
- Where:
  - `src/lib/server/schedule.js:27-30` (`canReadSchedule` checks only that the module is visible)
  - `workingDaysFor` / `staffWeekFor` / `rulesFor` / `staffDetail`
  - tabs in `components/portal/pages/routes.js:33-36`
- Schedule is visible to all 6 roles because of the `leave-holidays` request-only partial. The plumbing gave only the doctor a `read` partial on `working-days` and `slot-rules`, and `staff-schedules` is admin-only.
- Live check: as receptionist, field, accountant and coordinator, all 4 tabs and `/schedule/staff/u-rim` render with data. Colleagues' **«إجازة مرضية» / sick-leave** chips and per-doctor booking counts are visible to a field practitioner.
- Fix: per-tab read checks (a tab is hidden, and its read returns no data, without `access ≠ none` on its flow), or a design decision. See Q4.

**S2. Branch scope mismatch on the Staff and Working days pages.**
- The pages honour `?branch=<any branch the user can open>` (`branchFor`). But `delete-shift`, `delete-special-hours`, `resolve-conflict`, `approve-leave` and `decline-leave` use `findScoped(…, branchIds)`, which is the **working** branch only.
- Repro, as the all-branch admin working at Aziziyah: `resolve-conflict {shiftId:'SF-0355'(naseem), otherId:'SF-0083', option:'trim', check:true}` returns `notFound`. On `/schedule/staff?branch=naseem` the conflict chip, the edit-shift sheet and the delete-shift action all fail the same way.
- `save-shift` uses `branchOf(body.branchId)`, so add works and edit/delete fail.
- Fix: use one rule, either `branchOf` (s.branches) in the actions or no `?branch=` beyond scope.

**S3. Editing a holiday is "add new + delete old", and removing one leaves patients' notices.**
- Where: `components/portal/schedule/leave/add-holiday-dialog.jsx:99-102`, `api/actions/schedule/delete-holiday/route.js`
- Each edit, even a name-only one, runs `askToPick` again. Every affected booking gets another `notice` activity row and another outbox message to the patient, and the holiday gets a new id (HD-n+1).
- The two calls are not atomic: if the delete fails, the holiday is duplicated.
- `delete-holiday` doesn't clear `notice: {kind:'pick-new-time', ref: holidayId}` on the bookings, so patients stay "asked to pick a new time" for a holiday that no longer exists.
- Fix: add an `edit-holiday` action that notifies only newly affected bookings, and clean up notices on delete.

**S4. A branch-scoped admin can close every branch.**
- Where: `api/actions/schedule/add-holiday/route.js:20-21,29`
- `branchIds: 'all'` is stored literally and applied to every branch (`branchMatch('all')`), including branches outside the user's `s.branches`. `askToPick` then notifies patients there.
- `delete-holiday:12` lets the same admin delete any `'all'` holiday.
- The dialog offers «كل الفروع» to everyone with the flow.
- I reasoned this from the code. `?as=` only signs in as `u-sarah`, so I couldn't sign in as Turki/Naseem to test it.
- Fix: resolve `'all'` to `s.branches` unless the user is an all-branch admin.

**S5. The 15% rule can be chained.**
- Where: `api/actions/services/edit-price/route.js:24` → `priceDecision(svc.priceHalalas, new)`
- The limit is measured from the *current* price, so repeated edits walk the price up without review.
- Repro: 400.00 → 460.00 applied, then 460.01 applied at once (`decision:'apply', changePct:0`), and so on.
- The brief says "changes up to 15% apply at once". Nothing stops 3 × 15% in a minute.
- Fix: anchor on the last Nabdi-approved price, or count changes in a rolling window. Needs a product answer (Q1).

**S6. Clinic slot override is shorter than the service duration.**
- Dental is 40 min (`bookingRules.clinicSlotMin.cl-az-dent`), but dental check-up and filling are 45 min (seed), so every second grid slot is always "taken".
- Repro: Ahmed on 15 Dec: 08:00 ok, 08:40 `slotTaken`, 09:20 ok, 10:00 `slotTaken`…
- The New booking step 4 offers 8:00, 8:40, 9:20… and half of them can never be booked after a neighbour is taken. Effective capacity is halved.
- Fix: step = `max(step, durationMin)` per service in `slotTimes`, or align the seed durations with the override (Figma says Dental 40).

**S7. Leave closes the person at every branch, but handles bookings only at the leave's branch.**
- `leaveOn` (`availability.js:64`) ignores the branch: slots close everywhere.
- `leaveAffected` (`schedule.js:251-253`) passes `branchIds: [leave.branchId]`.
- For Dr. Khalid (Aziziyah + Naseem), a leave filed at Aziziyah leaves his Naseem bookings unmoved, uncounted and un-notified, and the doctor is off.
- Fix: affected = every branch in the person's `branchIds` that the approver can open, or one leave per branch.

**S8. Partial leave (`fromTime`) is inconsistent over several days.**
- `dayPlan` cuts from `fromTime` on **every** day of the leave (`availability.js:143,149`).
- `affectedBookings` applies `fromTime` to the first day only and counts days 2…n in full (`:242`).
- My edge test, leave 20–21 Dec from 12:00: day 2 still has windows 08:00–12:00, yet its 09:00 booking is counted and moved.
- The UI never sends `fromTime`, but the API accepts it (`add-leave`).
- Fix: make `fromTime` first-day only in `dayPlan`, or reject `fromTime` on multi-day leave.

**S9. Special hours open closed weekdays and replace short-hours holidays.**
- Where: `availability.js:76-83`
- The special period is checked before `!row.open`, so during Ramadan **Friday** (a closed day) becomes open 20:00–02:00 for anyone with a shift.
- It is also checked before the short-holiday branch, so a short-hours holiday inside the period is ignored.
- Test: special 8 Feb–9 Mar, date 12 Feb (Fri) → `reason: null`, open.
- Needs a decision (Q2). The present behaviour is not documented in the plumbing.

**S10. Booking channels switched off on the Rules tab have no effect.**
- `save-rules` writes `branches[].channelsOff` (D11).
- Nothing on the booking side reads it. The only readers are display code: `schedule.js` `rulesFor` / `staffDetail` and `services.js:183`.
- `bookings/create` accepts `channel:'walkin'` when Walk-in is off, and `gridFor` ignores it.
- The Rules tab claims a behaviour that the app doesn't have.

**S11. `bookings/create` books any service with any doctor.**
- Where: `api/actions/bookings/create/route.js:29-35`
- There is no `service.clinicId === doctor.clinicId` check.
- Repro: Internal medicine visit (`svc-int-visit`) with dentist `u-ahmed` at 13:30 on 15 Dec → `ok`, NB-B-4829.
- The Wave 3 grid uses the doctor's clinic step, and the service's clinic is stored on the booking, so data and the calendar diverge.
- The UI filters doctors by clinic, so this is API-only. It's worth closing now that services can live in several branches and clinics.

**S12. The coordinator can hide clinic services.**
- `hide`/`show` (`api/actions/services/hide/route.js:10`) check only the `hide-service` flow, and `withRights` enables the Switch on every row (`services.js:46`).
- Live: as coordinator, the switch on Dermatology / Pediatrics / Teeth cleaning is enabled, and `POST hide {id:'svc-card-consult'}` → ok.
- Edit is home-only for the coordinator (`home-services`). The flow table says "admin, coordinator" without scope, so either scope hide to home rows or confirm (Q3).

**S13. Edit price copy for decreases.**
- At 170.00 from 250.00, the dialog shows "Change −32% · **Above 15%**, so it goes to Nabdi review" (AR «فوق 15%…»).
- Source: `messages/{ar,en}/services/catalog.json:220`.
- A decrease is "below", not "above". Use direction-neutral copy («التغيير أكثر من 15%» / "More than 15% change").
- Also, at 287.51 the change reads "+15%" (`changePercent` rounds to 1 decimal) while the decision is review. Show 2 decimals, or "more than 15%", near the bound.

**S14. Change log CSV isn't localised.**
- Where: `export-log/route.js:25`
- The AR export has an Arabic header but raw `price` / `applied` / `waiting` / `new` values and ISO `2026-12-13T10:12:00+03:00` timestamps.
- The catalog export localises its status and category, so the two exports are inconsistent.
- Fix: translate kind and result, and add a Hijri (and Gregorian) date.

**Figma vs app (details and evidence in FIGMA_COMPARE.md):**

**S15. AR Change log result badges differ from Figma.**
- Route: `/ar/services/log`, node 2019:1748 / 2019:2342.

| Row | Figma | App |
|---|---|---|
| Fluoride | «رفضه نبضي» | «رفضها نبضي» |
| Physiotherapy | «مخفية» | «انخفت» |
| Knee MRI | «وافق نبضي» | «اعتمدها نبضي» |

**S16. EN service labels differ from Figma** (2023:3872 / 2023:5281, also 2023:9000 and 2023:12377).

| Label | Figma | App |
|---|---|---|
| Visit type | "At clinic" | "At the clinic" |
| Teeth cleaning status | "Price in review" | "Price change in review" |
| IV drip status | "Pending review" | "Waiting for review" |

**S17. EN leave status badge** (2016:11872 / 2016:12852): Figma "Pending", app "Waiting for approval".

**S18. EN holiday month** (2016:11872): Figma "Dhu al-Hijjah", app "Dhuʻl-Hijjah". The month name comes from ICU; override it in the formatter.

**S19. Staff conflict alert icon** (2007:1075 / 2016:8579 and the 768 frames): Figma uses `warning-2`; the app uses a circle-exclamation.

**S20. `/services` pager and "Showing 9 of 32" are outside the table card.**
- Figma puts them as the last row inside the card (2017:54 / 2023:3872 and 768).
- The foot text is 14px in the app against 12 muted in Figma.

**S21. Services table Visible Switch** (2017:839): the app renders 36×20 against Switch sm 28×16 in Figma, and sits 3–4 px above the row centre.

**S22. Service detail Rating tile** (2020:2285 / 2023:9000): Figma uses a `warning-soft` amber star; the app uses primary-soft purple.

## Nit

- **N1. Past leave auto-approves.** Admin `add-leave` accepts past dates: `{u-khalid, 2026-11-01..02}` saved as LV-8, auto-approved (`add-leave/route.js:23`).
- **N2. Affected list includes past slots.** `affectedBookings` includes today's bookings that already started (confirmed, not checked in), for example NB-B-4565 at 11:30 when leave-impact runs from today. Moving a past slot to a cover doctor is meaningless (`availability.js:233-246`).
- **N3. Cover doctors are not capacity-checked.** `coverDoctors` checks fit and overlap but not capacity per hour, so a cover can end up above the branch cap (`availability.js:258-268`).
- **N4. Today slots after midnight.** The `staffDetail` today-slots filter `toMin(x.time) < untilMin` lets after-midnight (`nextDay`) special-hours slots through regardless of the +3 h window (`schedule.js:422-423`).
- **N5. One typed name for both languages.** The Add service sheet stores the typed name as both `ar` and `en` (`services/overlays.jsx:182`), so an Arabic-typed name shows in the English UI and export. A second field, or a flag, is needed.
- **N6. Staff list sent to request-only users.** `/schedule/leave` and `/schedule/staff/[id]` pass the full `staffOptionsFor` list (every colleague's name and clinic) to request-only users, who can only pick themselves.
- **N7. `/api/<collection>` isn't branch-scoped.** It is admin-only but not branch-scoped. A branch-scoped admin gets every branch's `services`, `shifts` and `leaves`. This predates Wave 3, but the new collections are exposed through it.
- **N8. Re-based case-plan ranges.** The re-based ranges produce odd bounds: Pediatrics 177.78–222.22 (`rebaseRange`, seed D7). Consider rounding to whole riyals.
- **N9. Arbitrary pixel sizes.** Examples:
  - `w-[90px]` doctor-view:174
  - `w-[220px]` branch-select:31
  - `min-h-[61px]` and `lg:w-[340px]` working-days-view:123,189
  - `w-[250px]` / `w-[130px]` / `w-[190px]` / `w-[170px]` / `w-[150px]` and `h-[77px]` leave-table:107-120
  - `min-h-[209px]` holidays:53
  - `w-[160px]` / `w-[200px]` catalog-view:210,218 and log-view:87,95
  
  Acceptable if these are the drawn sizes, but they should be tokens or layout rules where one exists.
- **N10. Figma layout nits** (FIGMA_COMPARE #9–#27):
  - **Pending cards (AR):** actions are on the left (Figma right).
  - **Staff legend:** order and position (AR); 768 chips are ~76 px tall and «إجازة مرضية» wraps; the EN staff column is 210 against 220.
  - **Working days:** the Open switch alignment and the Friday row height.
  - **Rules:** the no-shows helper is 14 against 12.
  - **Holidays head:** the button alignment.
  - **Filter inputs:** a search icon that isn't drawn.
  - **Tables:** density (cell padding 12 vs 20, log rows 60 vs 49).
  - **Change log (AR):** names are weight 400.
  - **Service detail:**
    - the doctor name is 14 against 16;
    - the second recent change gets an extra « · طبّق على طول»;
    - the EN 768 crumb is truncated.
  - **Shift sheet:** radio spacing.
  - **Review leave dialog:** value weights.
- **N11. 44 px controls at 768.** Every control at 768 is 44 px against 36 in Figma. This is consistent with the "44 px targets below md" rule; confirm it's intended for tablet.

## Figma ambiguity / questions for design
- **Q1. Reference price for the 15% rule.** Chained edits currently bypass review (S5). Should the reference be the last Nabdi-approved price, or should there be a cooldown?
- **Q2. Special periods and closed days.** Should special periods (Ramadan) open the branch's closed weekdays (Friday)? And should a short-hours holiday inside the period win? (S9)
- **Q3. Coordinator hide scope.** Should the coordinator hide or show only home services, matching their edit scope, or all services? (S12)
- **Q4. Schedule tabs for non-admin roles.** What do receptionist, coordinator, field and accountant see? Leave tab only, or read-only Staff schedules? (S1). The front desk arguably needs the staff week, but a field practitioner seeing colleagues' sick leave is a privacy question.
- **Q5. Channel switches on the Rules tab.** Should they block front-desk and online creation (S10), or are they Nabdi-listing only?
- **Q6. AR frames that weren't mirrored.**
  - Pending card actions side.
  - Staff legend order.
  - Left-aligned AR card titles (2005:55, 2020:2285, 2020:2862).
  - EN leave row "Approve" before "Decline" (2016:11872) against the "English: primary last" rule.
- **Q7. AR 768 three-level crumbs.** Figma shows them full; the app collapses them (Wave 1 rule).
- **Q8. Date Field display.** Figma draws the long Hijri form «الثلاثاء 6 رجب 1448»; the app and the DS show `04/07/1448 هـ` with the long form as a helper line.
- **Q9. Copy last week range.** Figma says «27 جمادى الآخرة», the app (Umm al-Qura) says «26». Confirm the length of Jumada II 1448.
- **Q10. Small Figma inconsistencies.**
  - The Doctor page Time Slot is drawn at h26.
  - Initials patterns are mixed («ري» / «فع»).
  - AR leave table heads are misaligned.
  - The sheet docking side isn't specified.
  - The Fluoride dates have no year, and the app invents a 12:00 PM send time.
- **Q11. Undrawn decrease copy.** The over-limit copy is drawn only for an increase (S13); decreases need their own string.

---
## Follow-up (lead, 2026-12-14)
All of B1 and S1–S22 fixed: server cf99b77, UI f9996d1, lead connect (EN Hijri month names "Dhu al-Hijjah" / "Dhu al-Qadah"). Decisions are in docs/WAVE3_PLUMBING.md §9. Checks: lint clean, vitest 135/135, build 190 pages, Wave 2 e2e 51/51, LV-1 approve+move → 6 bookings moved, price >15% → review with the old price kept, field role sees no one else's schedule data.
Left open: dental 40-min slot step vs 45-min services; /api/<collection> branch scope (from before Wave 3); app-wide search icon, table padding and EN breadcrumb truncation; the Figma RTL questions in the UI report.
