# Wave 4 plumbing · Home care

Lead-owned plumbing for the Home care module (Daily dispatch, Visits, Visit detail, Care plans, Plan detail,
Practitioners). Builders A / B / C (map §11.2) build pages on top of this; ask the lead for any change here.
Source: `docs/WAVE4_MAP.md` (screens, copy word for word, rules). Demo clock: Sun 4 Rajab 1448 = 2026-12-13 10:40 (+03).

## 1. Decisions (final)

| # | Decision |
|---|---|
| D1 | New `practitioners` collection (`pr-*`), optional `userId`. pr-mona → u-mona, pr-nawaf → u-nawaf, pr-rima → u-rima (renamed «ريما الحارثي» / Rima Al-Harthi), pr-majed → `u-majed-s` «ماجد السبيعي» / Majed Al-Subaie (m) — the old `u-lama` re-identified (grep: only core seed + users.json referenced it). pr-turki (Turki Al-Dosari) and pr-hind (Hind Al-Omari) are app-only (no user). Users stay 24. EN spellings "Al-Harthi", "Al-Buqami". |
| D2 | All practitioners `branchId: 'aziziyah'` (work scope); Turki and Hind carry `homeBranchId: 'naseem'`. Review S4 (Figma wins): reads expose `branchLabelId = homeBranchId ?? branchId` — the Branch column and the sheet subtitle show it (Turki / Hind «النسيم»); scope, eligibility and actions keep using `branchId`. Mona's areas = her visits' districts (shifa, badr, namar). |
| D3 | Every count is computed by exported helpers; the Dashboard (Wave 7) calls `homeCareToday(s)`. |
| D4 | Field snapshot per active visit (`visit.field`); lateness is never derived from the clock. NB-HV-4821 Nawaf **12 min late**, still on the way (ETA 10:12 as drawn). NB-HV-4822 Turki on the way, **not late** (ETA 10:30, 14 min). |
| D5 | Auto-assign late note when a proposed practitioner has an active visit with `lateMin ≥ 10` (note only, nothing blocked). Seed: Nawaf 12. |
| D6 | `svc-hhc-wound` «تغيير ضماد جرح» / "Wound dressing" (home, live, 45 min, 120.00). Catalog 33 (28 visible, 5 hidden); wave3 test updated. Plans carry their own per-session price. 4th practitioner service «علاج طبيعي بالبيت» / "Home physiotherapy" → `svc-hhc-physio`. |
| D7 | Patient «فيصل الحربي» kept. |
| D8 | Filled ids (4790–4817) + newest-first sort (`newestFirst`). |
| D9 | Dev-only `field-event` (left / late / arrived / confirm / done / not-home). Code checked server-side against `visit.code`; the code never leaves the server (repo scrub + `clientVisit`). Done → `money.status 'due'` in the confirmation's settlement week, Wave 1 commission rules (`commission.breakdown`). `visit-status` stays field-only in roles.js; field-event uses `track-visit` (write) so admin / coordinator can simulate and field users act on their own visits. |
| D10 | 768: icon primary + ⋯ DropdownMenu (UI, builders). |
| D11 | Care plans default filter «كل الخطط» / "All plans" (`planFilter.all`). |
| D12 | Done plan card: label «خلصت» / "Finished", finish date as the value. |
| D13–D16 | Map accepted: ICU select on sex; Auto-assign disabled with tooltip when 0 awaiting (`canAutoAssign`); Visits default range «اليوم وأمس» (`today-yesterday`). |
| D17 | Mona's rating 4.9 · 126 everywhere (`practitioners.rating`); star uses `warning`, never gold (`Rating`). |

Lead rules applied: extra plan sessions billed per session at the plan price (`paid: false`, outbox `payment-request`), join settlement when done · patient not home → `not-home`, no charge, full refund if prepaid online, practitioner time logged (`field.timeLoggedMin`) · substitute needs the patient's approval on profile channels (unavailable channels disabled with reason, never app-only); the visit stays with the original until she agrees · cancel notifies the patient · new practitioner = SCFHS check, `licence.status 'pending'`, due 1 working day, no visits until verified · pause practitioner blocks new assignments, existing ones returned in `keep` for reassignment · plan edit locks done / in-session / missed sessions · pause / resume plan · module per branch (Naseem + Sharaie `modulesOff: ['home-care']` → `hiddenModules` → actions 403, pages redirect) · field sees own visits only · patient contacts never sent.

Figma copy defects fixed in messages: «مؤكدة», Hind «ما عندها» (`load.none` gendered), initials first + last letter (`initialsOf`), consistent EN spellings, pager page count (`pageOf`), export toast replaced (file downloads at once): «نزّلنا الملف» / "File downloaded" · «{count} زيارة بملف CSV» / "{count} visits in a CSV file".

### Inferences (flag in the report)
1. NB-HV-4818 (Faisal Al-Harbi, Mona) moved 10:30 → 12:30 so the drawn suggestion Haya 11:00 → Mona fits.
2. Turki offers `svc-hhc-sample` (so the drawn substitute for blood sample 4821 is eligible); the overlap rule has no travel buffer.
3. Areas are a soft rule (ranking, `inArea`), not a refusal. Refusals in order: branch · licence · paused · leave · service · limit · busy.
4. With D4, Turki is ineligible «busy» in Haya's Assign dialog (4822 overlap) — computed.
5. Map pins: Nawaf `late` (destructive), Turki `practitioner`; Khalid (4824) gets an awaiting pin (not drawn).
6. Seeded `visit.suggest` (drawn km / free-from) wins for that practitioner in suggestion and candidate rows.
7. Added session keeps the next number (13) even when its date is earlier than another upcoming one; lists sort by date.
8. Plan type labels not drawn (builder-checked): «علاج طبيعي للظهر», «تأهيل بعد جلطة», «عناية بالجروح», «متابعة أمراض مزمنة», «علاج وريدي».

### Review fixes (2026-12-14, `WAVE4_REVIEW.md`; lead decisions Q2 / Q4 / Q6)

| # | Rule |
|---|---|
| B1 | `substitute-reply` accept only while the visit is `assigned` / `on-the-way` AND the substitute is still eligible (live re-check). Otherwise `substitution.status 'expired'` (`expiredReason` 'visit-started' \| 'unavailable'), nothing else on the visit changes, outbox `substitute-expired { reason }`; response `{ visit, outcome: 'expired', reason }` (else `outcome: 'accepted' \| 'declined'`). field-event `arrived` / `done` / `not-home` (and cancel-visit) set a pending request to `withdrawn` (outbox `substitute-withdrawn`). |
| S1 | pause-plan: sessions whose visit has started (on the way / in session) carry on; the others go on hold and their open visits (awaiting / assigned) are cancelled `cancelReason 'plan-paused'` like cancel-visit (prepaid → refund, money `refunded`; else `none`), `plan.payment.refundedHalalas` += refunds, ONE outbox `plan-paused { cancelledVisits, refundHalalas }`. resume-plan re-dates and re-creates the visits (unpaid when refunded at pause → `payment-request`). |
| S2 | field-event `arrived` → plan session `in-session`; `done` → `done`; `not-home` → `missed` (progress, current row, edit lock follow). |
| S3 / Q6 | Never app-only: `patientChannels(patient)` (homecare-actions) adds SMS when a profile has no non-app channel (every Nabdi patient has a verified mobile — seed: all 79 patients `channels.sms` + `phoneMasked`). Every patient send goes through `notifyPatient(kind, patient, { at, ref, channels? })`; reads (`patientView().channels`, `sendChannels`) report SMS as available. |
| S5 | Every read (lists, KPIs, sheet, form options, `homeCareToday`) uses `hcScope(s) = homeCareBranchIds(s, scopeIds(s))`; the sidebar badge too. |
| S6 / Q2 | One money shape: a done visit writes a `payments` row (Wave 2 collection and fields + `source 'home-care'`, `visitId`, `planId`, `sessionNo`, `weekStart`, `via`, `prepaidByPlan`; `visitPayment()` in the domain, `recordVisitPayment()` on the server); `visit.money.paymentId` points at it. Plan sessions ARE visits: new-plan / edit-plan / add-session / resume-plan call `syncPlanVisits(planId)` — one visit per scheduled session (plan practitioner when free, else awaiting), priced at the session price, paid when the plan is paid. Wave 5 Finance reads `payments` only (status 'paid'; `via` settlement vs monthly-invoice). |
| S7 | Eligibility with `ctx.now` (all server reads / actions): a practitioner on a live visit (on the way, in session, assigned and late) that ends after the needed time (max(now, visit time)) is `busy` → `candidate.busyWith { visitId, freeAt }`; substitute ETA starts at `freeAt` from that visit's district. |
| S10 / Q4 | No full mobile reaches the browser: sheet `practitioner.mobileMasked`, `mobileLast4`, `form.mobileMasked`, `form.mobileLast4` (no `form.mobile`). edit-practitioner keeps the stored mobile when `mobile` is missing / blank. |
| Nits | N7 CSV Gregorian Latin-only in both files («13 Dec 2026») · N8 add-session refuses a time already past today (422 pastDate) · N10 sidebar Home care badge only for `dispatch` / full `track-visit` roles · N11 dispatch branch pin uses `branch.districtId ?? branch.id` · N12 auto-assign run takes the previewed `pairs` and refuses a changed plan (409 previewChanged { preview }). |

## 2. Data (store collections; `npm run seed` → `scripts/seed/homecare.mjs`)

- `practitioners` (6): `{ id, userId, name{ar,en}, initials{ar,en}, sex, profession, scfhs, licence{ status: verified|pending|rejected, dueBy, verifiedAt }, mobile (secret), mobileMasked, branchId, homeBranchId?, dailyLimit, areas[], serviceIds[], shiftStart, rating{ value, count }, paused, leave{ from, to } | null, location{ grid{x,y}, pin{x,y}, at }, order }`.
- `visits` (99 after S6; today unchanged 16 = 5 done · 1 in session · 2 on the way (1 late) · 5 assigned · 3 awaiting; plan-session history NB-HV-4761…4789, upcoming plan visits NB-HV-4826…4859, every live session has `visitId`, on-hold ones none): `{ id NB-HV-####, branchId, patientId, serviceId, districtId, date, time, durationMin, channel, payment, paid, priceHalalas, planId, sessionNo, practitionerId, status, field, suggest[], substitution, code (secret), confirmedAt, doneAt, cancelledAt, cancelReason, cancelledBy, refund, money{ status: held|due|refunded|none, breakdown, weekStart, via, paymentId? }, note, trackingSentAt, activity[], createdAt, source }`. Statuses: `awaiting-assignment · assigned · on-the-way · in-session · done · cancelled · not-home`.
- `carePlans` (6: CP-0112 active 5/12, 0108, 0104, 0115 active, 0117 paused, 0097 done): `{ id, branchId, patientId, practitionerId, type, serviceId, title, frequency, sessionsTotal, priceHalalas, startDate, time, status, pausedAt, pauseNote, finishedAt, goals[], referrer, surgery, payment, sessions[{ no, date, time, practitionerId, status, confirmedAt, caption, visitId, priceHalalas, paid?, extra? }], log[] }`.
- `districts` (9): `{ id, name{ar,en}, grid{x,y} (km), pin{x,y} (%) }`.
- `payments` (S6): Wave 2 row + 52 home-care rows NB-P-5401… (one per done visit, by confirmation time; Wave 2 keeps NB-P-5531 first and numbers on from it).
- 15 home-care patients (`homeCare: true`, `districtId`, channels; no contacts leave the server); 7 Wave 2 patients got a `districtId`.
- `repo.js`: secrets scrubbed in list / getById (`visits.code`, `practitioners.mobile`). `counts.js`: the shell badge counts today's visits only.

## 3. Domain (`src/lib/domain/homecare.js`, pure; `tests/unit/homecare.test.js`)

Constants: `VISIT_STATUSES`, `VISIT_DISPLAY` (awaiting, upcoming, on-the-way, late, in-session, done, cancelled, not-home), `VISIT_BADGE`, `VISIT_FILTER_STATUSES`, `VISIT_RANGES`, `PROFESSIONS`, `SERVICE_KEY`, `PRAC_SERVICES`, `PRAC_STATUSES` / `PRAC_BADGE`, `PLAN_STATUSES` / `PLAN_BADGE`, `PLAN_FILTERS`, `SESSION_STATUSES` / `SESSION_BADGE` / `SESSION_TONE`, `FREQUENCIES`, `PLAN_TYPES` / `PLAN_TYPE_BY_ID`, `SUBSTITUTE_REASONS`, `FIELD_EVENTS`, `INELIGIBLE`, `DAILY_LIMITS`, `SESSIONS_RANGE`, `VISITS_PER_PAGE` 10, `LATE_SUBSTITUTE_MIN` 10.
Helpers: `visitDisplayStatus`, `lateMinOf`, `pracLoad`, `pracLiveStatus`, `eligibility(prac, visit, ctx)` → `{ practitionerId, ok, reason, km, inArea, load{count,limit,ratio}, freeFrom }`, `candidatesFor`, `suggestFor`, `autoAssignPlan` → `{ assigned, unplaced, lateNotes }`, `lateNotesFor`, `timelineSteps(visit)` → `[{ key, state: done|current|upcoming|destructive, at, … }]`, `visitBreakdown` / `moneyHeld` / `moneyDue` / `moneyClosed` / `refundFor`, `planProgress` (n = done + in-session), `planAttendance`, `planTotal`, `nextSession`, `lockedSessions`, `sessionDates`, `rebuildSessions`, `pageOf(total, page, perPage)` → `{ page, pages, from, to, offset }`, `rangeDates`, `newestFirst`, `initialsOf`, `maskMobile`, `normalizeMobile`, `nextVisitNo` / `nextPlanNo` / `nextPracId`.

## 4. Server reads (`src/lib/server/homecare.js`; pass `await getSession()`)

Every page read calls `requireHomeCareTab(s, tab)`: module hidden → Dashboard; tab refused → the role's first tab (field → Visits, doctor → Care plans). Tabs: dispatch (dispatch flow), visits (track-visit any), plans (care-plans any), practitioners (practitioners flow).
- `homeCareToday(s)` (Dashboard, never redirects; `null` when hidden / no dispatch right) and `dispatchFor(s)` → `{ date, now, kpis{ visitsToday 16, onShift 5, awaiting 3, nextAwaitingTime '11:00', onTheWay 1, avgEtaMin 14, late 1, lateTop{ visitId, practitioner, lateMin 12 }, done 5, inSession 1, assigned 5 }, awaiting[visitRow + suggestion + candidates], assigned[visitRow], practitioners[pracCard], map{ pins, legend }, lateNotes, canAutoAssign }`.
- `visitsPage(s, { q, range = 'today-yesterday', status = 'all', practitionerId = 'all', page })` → `{ rows[visitRow], page, pages, total, from, to, q, range, status, practitionerId, facets, canAutoAssign, canExport, awaitingToday, own }`.
- `visitDetail(s, id)`, `plansFor(s, { q, status })`, `planDetail(s, id)`, `practitionersFor(s, { q, profession })`, `practitionerSheet(s, id)`, `formOptions(s)`: shapes in the JSDoc above each function.
- `visitRow`: `{ id, date, time, durationMin, status, display, lateMin, etaMin, serviceKey, serviceName, priceHalalas, channel, payment, paid, planId, sessionNo, sessionsTotal, patient{ id, name, initials, sex, age, district }, district, practitioner (pracSlim), substitution, money{ status, via, weekStart, paymentId }, trackingSentAt }`. No code, no phone / email / address.
- `pracCard` adds `branchLabelId` (S4). Candidates may carry `busyWith { visitId, freeAt }` (S7). Practitioner sheet: `mobileMasked`, `mobileLast4` only (S10).

## 5. Actions (`POST /api/actions/home-care/<name>`, `{ module: 'home-care' }`)

Client: `useModuleAction('homeCare')` (path mapped to `home-care`; errors read `homeCare.errors.<key>` then `common.errors`). Shared errors: 415 / 403 CSRF, 403 forbidden (role / module off / branch), 404 notFound, 400 invalidBody. Visits returned without `code`; practitioners without `mobile`.

| Action | Flow (need) | Input → output | Errors |
|---|---|---|---|
| assign | dispatch | `{ id, check? }` → `{ suggestion, candidates }`; `{ id, practitionerId }` → `{ visit, channels }` | 409 wrongStatus, 409 unavailable { reason } |
| auto-assign | dispatch | `{ check?, ids?, pairs? }` → `{ assigned[{ id, practitionerId, km, time, patient, practitioner }], unplaced, lateNotes, count }` | 409 nothingToAssign, 409 unavailable { unplaced }, 409 previewChanged { preview } (N12) |
| substitute-request | substitute | `{ id, check? }` → `{ candidates[+eta], channels, reasons }`; `{ id, practitionerId, reason, channels }` → `{ visit, eta }` | 409 wrongStatus / pendingApproval / unavailable, 422 reasonRequired / noChannel { channel } / appOnly |
| substitute-reply (dev) | substitute | `{ id, answer: accept|decline }` → `{ visit, outcome: accepted|declined|expired, reason? }` (B1) | 409 notPending, 403 devOnly |
| cancel-visit | dispatch | `{ id, note? }` → `{ visit, refund, channels }` | 409 wrongStatus |
| send-tracking-link | track-visit (write; field own) | `{ id, channels? }` → `{ sent, at }` | 409 wrongStatus, 422 noChannel / appOnly |
| message | track-visit | `{ id, text 1–500 }` → `{ id, practitionerId }` | 400, 409 wrongStatus |
| call | track-visit | `{ id }` → `{ id, practitionerId, masked }` | 409 wrongStatus |
| field-event (dev) | track-visit (write; field own) | `{ id, event, code?, lateMin? }` → `{ visit }` (done: `visit.money.paymentId`) | 409 wrongStatus / codeRequired, 422 invalidCode, 429 tooManyAttempts |
| add-practitioner | practitioners | `{ name, sex, profession, scfhs, mobile, branchId, dailyLimit, areas, serviceIds }` → `{ practitioner }` (licence pending) | 422 invalidLicence / invalidMobile, 409 duplicateLicence, 403 forbidden |
| edit-practitioner | practitioners | `{ id, …same, mobile? (only when changed) }` → `{ practitioner }` | + 422 licenceLocked |
| pause-practitioner / resume-practitioner | practitioners | `{ id }` → `{ practitioner, keep[visit ids] }` / `{ practitioner }` | 422 noChange |
| licence-decide (dev) | practitioners | `{ id, decision: verify|reject }` → `{ practitioner }` | 409 notPending |
| new-plan | care-plans | `{ patientId, type, sessionsTotal, frequency, practitionerId, startDate, priceHalalas, goals, time?, title? }` → `{ plan, createdVisits }` | 422 pastDate, 409 unavailable { reason }, 404 |
| edit-plan | care-plans | `{ id, …same (patient read-only) }` → `{ plan, deltaHalalas, visits{ created, updated, cancelled } }` | 422 doneLocked { min } / pastDate, 409 wrongStatus |
| pause-plan / resume-plan | care-plans | `{ id, note? }` → `{ plan, cancelledVisits, refundHalalas }` / `{ plan, createdVisits, requestedHalalas }` | 409 wrongStatus |
| add-session | care-plans | `{ id, date, time, practitionerId? }` → `{ plan, session, visitId }` | 422 pastDate (also a past time today), 409 wrongStatus / unavailable |
| export (GET) | track-visit full | `?locale&range&status&practitioner&q` → CSV (BOM, Hijri + Gregorian, 12-h time, SAR) | 403 |

Mock outbox kinds: visit-assigned, substitute-approval, substitute-expired, substitute-withdrawn, visit-cancelled, tracking-link, practitioner-message, bridge-call, practitioner-app-link, plan-created, plan-updated, plan-paused, plan-resumed, session-added, payment-request (patient id + channels only; patient rows never app-only).

## 6. i18n

`PARTS.homeCare = ['dispatch', 'visit', 'practitioners', 'plans']` (empty part files, one per builder). Base `messages/<l>/homeCare.json` (shared, word for word): `tabs`, `actions`, `empty`, `error`, `status` (late `{n}`, not-home `{sex}`), `pracStatus` (available `{sex}`, on-leave `{date}`), `planStatus`, `planFilter`, `sessionStatus` (+ `doneConfirmed`), `profession` (`{sex}`), `services`, `servicesOffered`, `frequency`, `planType`, `substituteReason`, `reason` (ineligible, `{sex}`), `load` (count / none `{sex}`), `channels` (+ `missing.<key>` `{sex}`), `timeline`, `lateNote` (`{name} {n} {sex}`), `toasts` (all 14 drawn + resumed / pracResumed / exported), `errors`.

## 7. Shared components (`@/components/portal/home-care/shared`)

- `VisitStatusBadge({ row } | { status, lateMin, sex })`, `LateBadge({ n })`, `PracStatusBadge({ status, sex, leaveUntil })`, `PlanStatusBadge({ status })`, `SessionStatusBadge({ status, confirmed })`.
- `PractitionerAvatar({ practitioner, size: sm|default|lg })`, `PractitionerCell({ practitioner, sub?, trailing?, size? })`.
- `SessionRow({ session, showPractitioner = true, trailing? })` (parent list draws `divide-y`), `time12(hhmm, locale)`.
- `HomeVisitTimeline({ steps: visitDetail().timeline, practitioner, label })` → `VisitTimeline` (state `destructive` added).
- Re-exports: `LoadBar`, `LoadTrack`, `MapPlaceholder`, `PIN_KINDS`, `MultiSelect` (promoted to `portal/multi-select.jsx`; `BranchesMultiSelect` still exported), `Rating`.

## 8. Work split (map §11.2)

- **A · Dispatch + Visits list**: `(app)/home-care/page.jsx`, `visits/page.jsx`, `loading.jsx`, `error.jsx`; `portal/home-care/dispatch/**`, `portal/home-care/visits/**`; `homeCare/dispatch.json`. Reads `dispatchFor`, `visitsPage`; actions assign, auto-assign, export (link to `/api/actions/home-care/export?locale=…&<filters>`), row menu (send-tracking-link + B's dialogs).
- **B · Visit detail + Practitioners**: `visits/[id]/page.jsx`, `practitioners/page.jsx`; `portal/home-care/visit/**`, `portal/home-care/practitioners/**`; `homeCare/visit.json`, `homeCare/practitioners.json`. Reads `visitDetail`, `practitionersFor`, `practitionerSheet`, `formOptions`; actions substitute-request, cancel-visit, send-tracking-link, message, call, add / edit / pause / resume-practitioner. Exports `SubstituteDialog`, `CancelVisitAlert`, `PractitionerSheet` for A.
- **C · Care plans**: `plans/page.jsx`, `plans/[id]/page.jsx`; `portal/home-care/plans/**`; `homeCare/plans.json`. Reads `plansFor`, `planDetail`, `formOptions`; actions new-plan, edit-plan, pause-plan, resume-plan, add-session.
