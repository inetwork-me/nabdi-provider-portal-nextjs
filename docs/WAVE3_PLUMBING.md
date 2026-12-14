# Wave 3 plumbing · Schedule & availability + Services & prices

Lead plumbing for coding Wave 3. Builders code on these contracts; anything under `src/lib/**`, `src/app/api/**`,
`scripts/seed/**`, `data/seed/**`, `roles.js`, `routes.js`, the `messages/<locale>/{schedule,services}.json` base files and
`tests/**` belongs to the lead. Ask for changes there. The screens are in `docs/WAVE3_MAP.md` (§2 copy, §3 overlays, §5 rules).

## 1. Decisions (final)

| # | Decision |
|---|---|
| D1 | Seed identities win. A doctor's specialty comes from their clinic (`person().specialty`). Figma's labels are ignored. |
| D2 | «فرع الملز» / Malaz → **Al Naseem** (`naseem`) everywhere. |
| D3 | `u-yousef` → `u-abdullah-h` «عبدالله الحربي» / Abdullah Al-Harbi (receptionist, Aziziyah, staffOrder 6). `u-asma` → `u-sultan` «د. سلطان النفيعي» / Dr. Sultan Al-Nufaie (doctor, `cl-az-derm`, Aziziyah, Sat evening only). Users stay at 24. No seed row uses the old ids. |
| D4 | Option B: Fahad's sick leave is **Mon 5 Rajab (2026-12-14)**, LV-4, approved, no bookings that day. Sun 13 Dec is a morning shift. |
| D5 | Slot semantics follow map §5.3 (see §3 below). |
| D6 | Changing hours, shifts or rules never touches existing bookings. Bookings outside the new hours stay. |
| D7 | Services' list prices and durations come from file B. Stored booking and case-line prices are never changed. Case-plan min/max are re-based when the seed price changes (peds 180→200, teeth 250→350), so NB-C-2207 and the Wave 2 money tests still hold. |
| D8 | Services get `category` next to `clinicId` and `group`. |
| D9 | Builders write the copy for undrawn leave/holiday states and list each string in their report. |
| D10 | Seeded `replyBy` keeps the drawn literals (SR-1 → 6 Rajab = 2026-12-15, SR-2 → 7 Rajab = 2026-12-16). New requests get `addWorkingDays(sentAt, 2)` (Sun–Thu). |
| D11 | Booking channels have one source: `branches[].channelsOff` (shared with Settings › Booking channels, Wave 6). |
| Roles | Read partials added: `working-days` and `slot-rules` → `doctor: 'read'`; `edit-service` → `doctor: 'read', accountant: 'read'`. Doctor and accountant can now open Services read-only. The receptionist has no Services flow, so the module stays hidden for them. New helper `canWrite(role, flow)` (full or a non-'read' partial). |

### Inferences made by the plumbing (not in the brief, flagged for the report)
- **Second Aziziyah dentist:** `u-ahmed` (formerly the field "أحمد") is now **«د. أحمد الشهراني» / Dr. Ahmed Al-Shahrani**, doctor, `cl-az-dent`, room 5. The map asks for a same-clinic cover, and Nouf was the only Aziziyah dentist. Ahmed covers LV-1 («ننقلها لد. أحمد الشهراني»; Figma said Dr. Rim). Users are still 24, and field is now 4 (Mona, Nawaf, Rima, Lama).
- **LV-3 cover is Dr. Majed Al-Otaibi** (same clinic as Rim; Figma says Nouf). Its 9 «انتقلت» bookings are Majed's first 9 confirmed bookings on 27–31 Dec, each with a `moved` activity row (from `u-rim`) dated 9 Dec.
- **LV-1's 6 bookings** replace filled Faisal-O / Haifa bookings on the same days (same ids and codes), so the Wave 2 Month counts don't change. They are NB-B-4657 Rayan 20 Dec 09:00 · NB-B-4656 Lama 20 Dec 10:30 · NB-B-4660 20 Dec 11:30 · NB-B-4673 21 Dec 15:00 · NB-B-4672 Yazan 21 Dec 16:00 · NB-B-4686 22 Dec 09:30. Sorted by time, the Review list's top 3 are Rayan, Lama, then the 11:30 filled booking (Figma shows Yazan third).
- **Refund on cancel-refund:** only for bookings paid `online` (`refund: { auto, reason: 'provider-caused', amountHalalas, status: 'done' }`). Pay-at-clinic bookings were never charged, so they get `refund: null`.
- **Patient messages** are mocked in a new `outbox` collection (patient id + channels only, never contacts). `notifications` is untouched because the shell badge counts read it.
- **Working-day hours** are net of the 30-min break (68 h, 190 slots). Map §5.1 says hours are gross, but weekSummary gives 68 net, which matches the drawn «68». Builders show `summary.hours` / `summary.slots`.
- **Shifts** are seeded weekly from 2026-12-06 to 2027-01-16 (355 rows), so the 30-day window works. The week of 17 Jan is empty, for the Staff Empty state and Copy week.
- **Special hours without a name** default to «ساعات خاصة» / "Special hours".
- `resolve-conflict` 'cancel-other' keeps the other branch's bookings (D6) and only notifies that branch's admins (`u-turki` for Naseem).

## 2. Data (store collections)

Added to `COLLECTIONS` (`src/lib/server/repo.js`): `schedules`, `specialHours`, `shifts`, `bookingRules`, `leaves`, `holidays`, `serviceRequests`, `serviceLog`. `breaks` was removed (`breaks.json` deleted). `outbox` is in the store but not served by `/api/<collection>`. Reseed with `npm run seed` (core → bookings → schedule). `/api/dev/reset` copies `data/seed`.

Shapes are as in map §9.3–9.4, plus:
- `shifts`: `{ id 'SF-0001', branchId, staffId, date, kind 'morning'|'evening'|'custom', from, to, room, repeatId, createdBy, createdAt, copiedFrom? , updatedAt?, updatedBy? }`
- `leaves`: as §9.4 + `handledCount` (rows handled on approval, any handling). `movedCount` counts `move` only.
- `bookings` / `requests` (back-compatible): activity `{ type: 'moved', from, to, channels, leaveId, reason: 'leave'|'conflict' }` and `{ type: 'notice', kind: 'pick-new-time', channels, reason: 'doctor-leave'|'holiday', ref }`; `notice: { kind: 'pick-new-time', at, channels, reason, ref } | undefined`; `cancelReason: 'doctor-leave'`; `refund`.
- `services`: as §9.3 + `order` (drawn row order 1–9), `stats.demo: true` on the Dermatology demo block.
- `outbox`: `{ id 'OB-0001', at, kind: 'booking-moved'|'pick-new-time'|'booking-cancelled'|'shift-cancelled'|'leave-request'|'leave-approved'|'leave-declined', ref, to: { patientId } | { userId }, channels, … }`.

Seed counts: 24 users · 64 patients · 212 bookings · 4 requests · 32 services (6 categories, 27 visible, 5 hidden, 2 waiting, 1 declined) · 3 service requests · 8 log rows · 3 schedules · 1 special period · 355 shifts · 3 rules rows · 5 leaves (2 pending) · 3 holidays.

## 3. Domain (pure; unit-tested in `tests/unit/availability.test.js`)

`src/lib/domain/availability.js`
- `toMin`, `fromMin`, `isHHMM`, `weekdayOf(date)` (0 = Sunday), `timeOptions({ from, to, stepMin, overnight })` (Selects: 30 min, 06:00–23:30)
- `SHIFT_PRESETS`, `presetFor(kind, date)` (Saturday evening 16–22), `shiftTone(shift)` → chip kind
- `branchDay(ctx, date)` → `{ open, reason: null|'closed'|'holiday', from, to, breaks, capacityPerHour, special, holiday }`
- `dayPlan(ctx, { date, doctorId, clinicId })` → `{ closed, reason: null|'closed'|'holiday'|'leave'|'no-shift', windows, stepMin, slotMin, bufferMin, capacityPerHour, breaks, shifts, leave, holiday, special }`. Shift ∩ branch hours − break. During special periods, the period's hours apply to anyone with a shift. Short-hours holidays replace the day.
- `stepFor(rules, clinicId)`: clinic override (no buffer) or slot + buffer (20 + 5 = 25)
- `slotTimes(plan, durationMin)`, `slotStartsAt(date, slot)`, `planMinutes(plan)`
- `gridFor(plan, rows, { now, durationMin, doctorId, ignoreId, channel = 'walkin', rules })` → `{ date, closed, reason, morning, evening }`. Slot reasons in order: `past`, `taken` (Wave 2's `booked` renamed), `full` (capacity per clock hour), `notice` (online channels only: min notice / same-day off). Day reason `window` past today + windowDays.
- `fitsPlan`, `affectedBookings(rows, { staffId, branchIds, from, to, fromTime })`, `outsideHours`, `coverDoctors(doctors, items, { planFor, rows })`
- `shiftsOverlap`, `shiftConflicts(shifts)` → `[{ a, b }]`, `shiftMinutes`, `addWorkingDays(date, n)`, `weekSummary(schedule)` → `{ openDays, hours, minutes, slots }`
- `RULE_OPTIONS` (allowed Select values of the Rules tab and Clinic slot dialog), `CAPACITY_RANGE` (1–12)

`src/lib/domain/leave.js`: `LEAVE_TYPES`, `LEAVE_STATUSES`, `LEAVE_HANDLINGS` ('move'|'patient-picks'|'cancel-refund'), `HOLIDAY_MODES`, `leaveDisplayStatus(leave, today)` (→ 'ended'), `LEAVE_STATUS_BADGE`, `LEAVE_TYPE_BADGE`, `holidayBadgeKey` → 'closed'|'closedEr'|'short', `HOLIDAY_BADGE`, `CELL_KINDS`, `leaveDays`.

`src/lib/domain/services.js`: `SERVICE_STATUSES`, `CATEGORIES`, `VISIT_TYPES`, `REQUEST_STATUSES`, `LOG_KINDS`, `LOG_RESULTS`, `DURATIONS` (Add service Select), `*_BADGE` maps, `serviceStatusBadge`, `isBookable` (live / price-review, not deleted; hidden stays bookable), `canToggleVisible`, `derivedApproved`, `serviceBranchIds`, `replyByFor`, `priceDecision(cur, next)` → `{ decision, changePct, range }`, `rebaseRange`, `applyPrice`, `nextStatus`, `logEntry`, `nextSeqId`.

## 4. Server reads (server components: pass `await getSession()`)

`src/lib/server/schedule.js`. Each read guards with `requireSchedule(s)` (redirect to the Dashboard when the module is hidden). `branchId` = `?branch=` when the user can open it, else the working branch.
- `workingDaysFor(s, { branchId })` → `{ branchId, branches, schedule, days, summary, specials, canEdit }`
- `staffWeekFor(s, { branchId, weekStart })` → `{ branchId, weekStart, prevWeek, nextWeek, today, days[{ date, open, reason, holidayId, today }], staff[person + shifts{ [date]: cell }], conflicts[{ staff, date, shift, other, otherBranch }], footer{ staff, hours, leaves, conflicts }, empty, canEdit, canResolve }`. A cell is `{ kind: morning|evening|leave|conflict|off|closed, shiftId, shiftKind, from, to, more, other, leaveId, leaveType }`. These are the shapes `StaffWeekGrid` / `ShiftChip` read.
- `staffOptionsFor(s, { branchId })` → `[person]` (Add shift / Add leave staff Select)
- `rulesFor(s, { branchId })` → `{ branchId, rules, channels{ nabdi, online, walkin }, overrides[{ clinicId, clinic, slotMin }], clinics, canEdit }`
- `leavesFor(s, { status })` → `{ rows[leave + displayStatus, days, staff, cover, requester, affectedCount], stats{ waiting, replyBefore, monthCount, monthDoctors, monthOthers, affected, nextHoliday }, holidays, canApprove, requestOnly, me }`. Request-only users see their own rows only.
- `holidaysFor(s)` → `[holiday + badge + past]`
- `leaveImpact(s, { staffId, from, to, fromTime, leaveId, branchId })` → `{ count, rows[{ id, kind, status, startsAt, durationMin, service, patient{ id, name, initials } }], covers[person] }`
- `holidayImpact(s, { from, to, branchIds })` → `{ count }`
- `staffDetail(s, id, { weekStart })` → see the JSDoc (staff, isDoctor, branches, slotMin, stepMin, channels, week.rows, stats{ hours, workingDays, booked, capacity, fillPct, busiestDay, nextLeave }, leaves, movedNote, today{ slots now → +3 h }, canEdit). `null` → notFound.
- `onShiftToday(s, { branchId })` (Dashboard, Wave 7)
- Unguarded internals: `readScheduleSets`, `ctxFor`, `planOf`, `breaksFromSchedule`, `branchDays`, `coversFor`, `leaveAffected`, `readPeople`, `bookingRows`, `person`, `inBranch`

`src/lib/server/services.js`. Each read guards with `requireServices(s)`. Rows are scoped by `branchIds ∩ scope`; deleted rows are left out.
- `serviceStats(s)` → `{ total, categories, visible, hidden, waiting, pending, priceReview, declined }`
- `catalogPage(s, { q, category, visitType, status, page, perPage = 9 })` → `{ rows[service + rights{ edit, toggle } + request], total, page, pages, perPage, stats, categories[{ id, count }], canAdd }`
- `pendingFor(s)` → `{ cards[{ request, service, type: 'new'|'price'|'declined', sentBy, changePct, keptBookings, timeline[sent, review(until replyBy), decision] }], counts }`
- `logFor(s, { days = 30|'all', serviceId, result })` → `{ rows[log + byPerson], total, services[{ id, name }] }`
- `serviceDetail(s, id)` → `{ service, request, stats{ bookingsMonth, bookingsDelta, revenueMonthHalalas, rating, ratingCount, channels, demo }, breakdown (commission.breakdown, nabdi online; `earn` = «يوصلك من كل حجز»), range (±15%), doctors[person + days, from, to, tone], channels, recent (3 log rows), branches }` or `null`
- `serviceFormOptions(s)` → `{ clinics, branches }`; `canEditService(role, svc)`; `canHideService(role)`

## 5. Actions

`POST /api/actions/schedule/<name>` and `/api/actions/services/<name>`. Each uses `actionRoute(flow, handler, { need, module })` in `src/lib/server/actions.js`:
1. readJson (CSRF guard)
2. session
3. module hidden → 403
4. role check: need `'full'` (default) | `'write'` (full or a non-'read' partial) | `'any'`
5. handler under `withStoreLock`

Success → `{ ok: true, … }`. Failure → `{ ok: false, error: '<key>', …extra }`. Client: `useModuleAction('schedule' | 'services')` (`src/hooks/use-module-action.js`): `run(name, body, { success, tone, refresh, silent })` and `check(name, body)` for dry runs. Errors resolve to `<module>.errors.<key>`, then `common.errors.<key>`, then `bookings.errors` is **not** used. Error statuses: invalidBody 400 · forbidden 403 · notFound 404 · conflict / overlap / coverBusy / notPending / wrongStatus 409 · closedDay / invalidTime / noChange / reasonRequired / noChannel 422 · devOnly 403.

### Schedule
| Action | Flow (need) | Body → result |
|---|---|---|
| `save-working-days` | working-days | `{ branchId?, days[7 × { weekday, open, from, to, breakAt|null, capacityPerHour }] }` → `{ schedule, summary }` |
| `save-special-hours` | working-days | `{ id?, branchId?, name?, from, to, opens, closes, capacityPerHour, sameEveryDay }` → `{ period }` (closes ≤ opens = overnight; 409 overlap) |
| `delete-special-hours` | working-days | `{ id }` → `{ id }` |
| `save-shift` | staff-schedules | `{ id?, branchId?, staffId, date, kind, from?, to? (custom), repeat?, check?, acceptConflict? }` → `{ shifts, conflicts[{ shiftId, date, other }] }`; check → `{ dates, conflicts }`; 409 conflict `{ conflicts }` unless acceptConflict; 409 overlap (same branch); 422 closedDay `{ reason }`. Repeat runs weekly to the end of the Hijri month. |
| `delete-shift` | staff-schedules | `{ id }` → `{ id }` |
| `copy-week` | staff-schedules | `{ branchId?, weekStart }` → `{ added, shifts, conflicts }` (only empty staff-days; skips leave and closed days) |
| `resolve-conflict` | schedule-conflict | `{ shiftId, otherId, option: 'trim'|'cancel-other', coverId?, check? }` → `{ option, shift, other, from, to, count, cover, moved, otherBookings, notified }`; 409 coverBusy `{ count }` |
| `save-rules` | slot-rules | `{ branchId?, rules{ slotMin, bufferMin, windowDays, minNoticeMin, sameDay, waitlist, noShowAfterMin, autoRelease, blockAfterNoShows{ on, count }, freeCancelHours, lateFeeHalalas, policy, confirm, reminders? }, channels{ nabdi, online, walkin } }` → `{ rules, channels }` (values ∈ RULE_OPTIONS; 422 noChannel) |
| `save-clinic-slot` / `delete-clinic-slot` | slot-rules | `{ branchId?, clinicId, slotMin }` / `{ branchId?, clinicId }` → `{ rules }` |
| `add-leave` | leave-holidays (write) | `{ staffId?, branchId?, type, from, to?, fromTime?, note?, reason? }` → `{ leave, affectedCount }`. Admin with 0 affected → approved; otherwise pending. Request-only: self only (403 otherwise), always pending, admins told. 409 overlap. |
| `approve-leave` | leave-holidays | `{ id, handling?, coverId?, check? }` → `{ leave, handling, count, moved[{ id, channels }], cover }`; check → `{ count, ids, covers }`; 409 notPending / coverBusy |
| `decline-leave` | leave-holidays | `{ id, reason (3–500) }` → `{ leave }`; 422 reasonRequired |
| `add-holiday` | leave-holidays | `{ name, from, to?, branchIds: 'all'|[ids], mode, shortHours?, erOpen? }` → `{ holiday, told }` |
| `delete-holiday` | leave-holidays | `{ id }` → `{ id }` |
| `leave-impact` | leave-holidays (any, no lock) | `{ leaveId }` (admin) \| `{ staffId (self for request-only), from, to?, fromTime?, branchId? }` → leaveImpact |
| `holiday-impact` | leave-holidays (no lock) | `{ from, to?, branchIds }` → `{ count }` |

### Services
| Action | Flow (need) | Body → result |
|---|---|---|
| `add` | edit-service (write; coordinator home only) | `{ name{ar,en}, category, nabdiSpecialty?, visitType, clinicId?, durationMin, priceHalalas, branchIds?, description? }` → `{ service (pending, hidden), request }` |
| `edit-price` | edit-service (write) | `{ id, priceHalalas, reason?, check? }` → `{ service, decision, changePct, range, request }`. Apply ≤ 15% (re-based range); review > 15% (reason required, price-review, old price stays). A new price replaces an open request (logged 'withdrawn'). 422 noChange. |
| `edit` | edit-service (write) | `{ id, durationMin?, description? }` → `{ service }` (log 'duration' / 'edited') |
| `hide` / `show` | hide-service | `{ id }` → `{ service }` (live / price-review only; 422 noChange) |
| `withdraw` | edit-service (write) | `{ id }` → `{ service, request, removed }` (new → soft-deleted; price → live) |
| `resend` | edit-service (write) | `{ id, …add fields }` (declined only) → `{ service, request }` |
| `delete` | edit-service (write) | `{ id }` (declined only) → `{ id }` (soft delete; log kept) |
| `nabdi-decide` | edit-service, **dev only** | `{ requestId, decision: 'approve'|'decline', reason? }` → `{ service, request }` |
| `export-log` | GET | `?locale&days&service&result` → CSV (UTF-8 BOM, SAR) |

## 6. Bookings (Wave 2) changes
- The slot grid comes from the schedule. `slotGrid(rows, now, opts, ctx)` and `offeredSlot(…, ctx)` take a ctx (`ctxFor(await readScheduleSets(), branchId)`). `slotsFor` / `slotsForDays` accept `channel` and `branchId`. The reason `booked` is now `taken`. New reasons: `full`, `notice`, and day reasons `leave`, `holiday`, `no-shift`, `window`.
- `create` and `reschedule` refuse closed doctor-days with `422 closedDay { reason }`. `create` takes the booking branch from the service/doctor. Services must be bookable and in scope.
- `servicesFor` filters `branchIds ∩ scope` + `isBookable`. Hidden services stay.
- Calendar: closed days and weekdays come from the schedule. Breaks (`breaksFor`) are computed from the working-day break; `breaks.json` is gone. The Day view's busy columns ignore breaks.
- Booking detail activity has new cases `moved` «انتقل من {from} إلى {to}» and `notice` «طلبنا من المريض يختار موعد ثاني {channels}» (keys in `bookings/requests.json` `detail.activity`).
- Tests: `routes.test.js` uses off-grid times 03:00 / 09:10 / 13:00 (break) / 17:00, and the `taken` reason.

## 7. i18n
`PARTS`: `schedule: ['hours', 'leave']`, `services: ['catalog']`. Empty `{}` files exist in both locales.

| Builder | Owns (part file) | Keys |
|---|---|---|
| A · Working days + Staff + Rules | `messages/<l>/schedule/hours.json` | `schedule.{workingDays,staff,rules,dialogs.{shift,conflict,copyWeek,specialHours,clinicSlot},toasts.week}` |
| B · Leave + Doctor detail + Schedule states | `messages/<l>/schedule/leave.json` | `schedule.{leave,detail,dialogs.{reviewLeave,declineLeave,addLeave,addHoliday},toasts.leave,states}` |
| C · Services | `messages/<l>/services/catalog.json` | `services.*` except the shared keys below |

Shared keys (lead, base files; ask before changing):
- `schedule.{errors, leaveStatus, leaveType, handling, holidayMode, cell, dayReason}`
- `services.{errors, status, category, visitType, logResult, requestType}`
- The existing `title, tabs, actions, empty, error`

## 8. Shared components (stubs, lead-owned)
- `src/components/portal/schedule/shared/leave-badges.jsx`: `LeaveStatusBadge`, `LeaveTypeBadge`, `HolidayBadge`
- `src/components/portal/schedule/shared/date-range-field.jsx`: `DateRangeField` (Hijri DateField pair, From → To)
- `src/components/portal/schedule/shared/affected-bookings.jsx`: `AffectedBookings` (Review leave box; copy passed in)
- `src/components/portal/services/shared/service-badges.jsx`: `ServiceStatusBadge`, `VisitTypeBadge`, `LogResultBadge`, `RequestTypeBadge`
- `routes.js` (map §1.3): `tick-circle` on Save changes / Save rules; `calendar-1` on «أضف عطلة» and the doctor-detail «أضف إجازة». Export buttons already default to `export`.

## 9. Wave 3 review · server fixes (lead decisions, new contracts)

This section supersedes the rows above where they differ.

### Decisions
| # | Decision |
|---|---|
| S1 | Schedule visibility. Admin sees everything. Doctor: Working days + Rules (read only), their OWN staff page, Leave (own requests + request). Receptionist, coordinator, field and accountant: Leave (own requests + request) and their own staff page only. The Staff grid is admin only. Enforced in the server reads: a refused tab redirects to `/schedule/leave` before any read; someone else's staff page → `staffDetail` returns `null` (notFound); `staffOptionsFor` returns only yourself without the staff-schedules / approve-leave rights; `leaveImpact.covers` is `[]` for request-only users. Others' leave and sick chips are never sent to non-admins. |
| S2 | Schedule actions take an optional `branchId`, validated against `s.branches` (403 otherwise), the same rule as the pages' `?branch=`. With no branchId, the row may be in any branch the user can open. Applies to `delete-shift`, `delete-special-hours`, `resolve-conflict`, `approve-leave`, `decline-leave`, and the edit paths of `save-shift` and `save-special-hours`. |
| S3 | `update-holiday` edits in place (same id). Patients are re-notified only when the dates or closure change (from, to, branches, mode, short hours): newly affected bookings get the notice, and bookings no longer affected have it cleared. `delete-holiday` clears the holiday's notices. Each cleared booking gets the activity `{ type: 'notice-cleared', kind: 'pick-new-time', ref }` and an outbox row of kind `notice-cleared`. |
| S4 | `branchIds: 'all'` is stored as `'all'` only for an all-branch admin (`user.branchIds === 'all'`). A branch-scoped admin's `'all'` resolves to their own branches. Only an all-branch admin can edit or delete an `'all'` holiday; other holidays need every branch to be in `s.branches` (403). |
| S5 | The 15% rule is measured from `services[].approvedPriceHalalas`, the last Nabdi-approved price (seed = the current list price; `null` for pending / declined new services). Any change whose total drift from that baseline is over 15% goes to review. Nabdi's approval resets the baseline (price → `toHalalas`, new service → its price). |
| S6 | Unchanged engine, now pinned by a test: a slot whose start + service duration overlaps a held booking comes back `disabled` with reason `taken`. |
| S7 | A leave closes the person at every branch, so its affected bookings are the person's bookings at every branch. `coversFor` checks each row at its own branch, and the cover must work at all of those branches. |
| S8 | `fromTime` applies to the leave's first day only, in both `dayPlan` and `affectedBookings`. The other days are closed in full. |
| S9 | A special period never opens a weekday the branch has closed (Friday stays closed). A holiday inside a period wins: closed stays closed, and short hours replace the period's hours. |
| S10 | Channels switched off (`branches[].channelsOff`, D11) block NEW bookings on that channel: `bookings/create` → 422 `channelOff { channel }`, and `slotGrid` returns the day `{ closed: true, reason: 'channelOff' }` for that channel (reschedule grids, `ignoreId`, are not affected). Existing bookings and awaiting requests are untouched. The Nabdi / online grids close when the channel is off, so no new Nabdi requests are offered. `ctxFor(sets, branchId).channelsOff` carries the list (`readScheduleSets` now also reads `branches`). |
| S11 | `bookings/create` refuses a service of another clinic than the doctor's: 422 `serviceClinicMismatch`. Clinic-less services such as lab tests are exempt. |
| S12 | The coordinator can hide / show and edit home services only. `hide` / `show` → 403 on clinic rows; `rights.toggle` follows. |
| N1 | `add-leave` refuses a leave that ended before today: 422 `pastDate`. |
| N2 | Affected bookings leave out rows that already started (`affectedBookings({ after: now })`) in leave, holiday and conflict flows. |
| N3 | Cover doctors are capacity-checked per clock hour, including the moved rows, and the moved rows may not overlap each other. |
| N4 | The `staffDetail` today slots compare instants, so after-midnight special-hours slots respect the +3 h window. |
| N6 | See S1 (`staffOptionsFor` self-only). |
| Users | Every user has `sex: 'm'|'f'` (seed: Sarah, Noura, Mona, Hind, Haifa, Nouf, Reem, Amal, Maha, Abeer, Rima and Lama are `f`; the others are `m`). It is on `session.user.sex` and `person().sex`. |
| Log | `serviceLog` rows carry a monotonic `seq`. Order is newest first by `at`, then `seq` (`logNewestFirst`), so rows written in one action keep their order under the fixed clock. This applies in `logFor` and `serviceDetail.recent`. |
| B1 | CSV exports go through `src/lib/csv.js` (`csvCell` / `csvDocument` / `csvResponse`). A cell starting with `= + - @`, a tab or a CR is prefixed with `'`. A cell is quoted when it holds `" , CR LF '`. |
| S14 | The Change log CSV is localised. Columns are Hijri date · Gregorian date · time · service · change kind (a label map in the route) · from / to (`SAR` / `min`) · by (Nabdi = «نبضي») · result (`services.logResult`). |

### New / changed contracts
- `src/lib/server/schedule.js`
  - `scheduleTabsFor(s)` → a subset of `['workingDays', 'staff', 'rules', 'leave']`, the `routes.js` tab values.
  - `canOpenStaffPage(s, staffId)`.
  - `requireScheduleTab(s, tab)`: Dashboard when the module is hidden, `/schedule/leave` when the tab is refused.
  - `holidayBranches(s, branchIds)`.
  - `leaveAffected(rows, leave, { now })` now covers all branches.
  - `person()` adds `sex`.
  - `ctxFor()` adds `channelsOff`.
- `src/lib/server/bookings.js`: `refuseTo(href)`.
- `src/lib/server/schedule-actions.js`: `rowBranches(s, branchId)`, `holidayBranchIds`, `canEditHoliday`, `editableHoliday`, `holidayHits`, `clearNotices`, `holidayFields`.
- `src/lib/domain/availability.js`
  - `gridFor(…, { channelsOff })` adds the day reason `'channelOff'`.
  - `affectedBookings(…, { after })`.
  - `coverDoctors` calls `planFor(doctorId, date, item)` and checks capacity.
- `src/lib/domain/services.js`
  - `priceBaseline(svc)`.
  - `priceDecisionFor(svc, next)` → `{ decision, changePct (vs baseline), range (baseline ±15%), baseline }`. Use it instead of `priceDecision(current, next)` in the Edit price dialog.
  - `logSeq`, `logNewestFirst`.
  - `logEntry` adds `seq`.
- `src/lib/server/services.js`
  - `canHideService(role, svc?)` is row-scoped.
  - Rows carry `baselineHalalas`.
  - `serviceDetail.range` = the baseline range.
  - `pendingFor` skips retired requests (`closedAt`).
- Error keys (status): `pastDate` 422 · `channelOff` 422 (+ `channel`) · `serviceClinicMismatch` 422.

| Action | Flow (need) | Body → result |
|---|---|---|
| `schedule/update-holiday` | leave-holidays | `{ id, …add-holiday fields }` → `{ holiday, told: [{ id, channels }], cleared: [id], changed }`. Errors: 404 notFound · 403 forbidden (S4) |
| `schedule/delete-holiday` | leave-holidays | `{ id }` → `{ id, cleared: [id] }` (403 per S4) |
| `services/edit-pending` | edit-service (write; coordinator home only) | `{ id, …add fields }` → `{ service, request }`. Same service and request ids; `request.proposed` / `toHalalas` replaced, plus `editedAt`; log `edited` / `waiting`. Errors: 409 wrongStatus (not a pending NEW service) · 422 noChange |
| `services/resend` | edit-service (write) | As before, and the old declined request gets `closedAt` + `resentAs` so it leaves Pending review |
| `services/edit-price` | edit-service (write) | As before + `baseline` in the result; the decision is measured from the baseline |
| `bookings/create` | new-booking | + 422 `channelOff { channel }`, 422 `serviceClinicMismatch` |
