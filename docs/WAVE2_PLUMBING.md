# Wave 2 plumbing contracts (commit f9b145d)

Builders code on top of this. Spec = `docs/WAVE2_MAP.md` (Figma, word for word); this file = the shared code you must use.

## Lead decisions (override the map's suggestions)
- **Admin has full `case-plan`** (Figma shows Sarah, admin, sending the plan). Receptionist = `open-case-only`.
- **Doctors:**
  - `u-rim` = «د. ريم الشهري» / "Dr. Reem Al-Shehri", internal medicine, room 1
  - `u-nouf` = «د. نوف الدوسري» / "Dr. Nouf Al-Dosari", room 2
  - `u-khalid`, room 4
  - `u-fahad` = «د. فهد العنزي» / "Dr. Fahad Al-Anazi", paediatrics, room 3
- **Counts:** awaiting = 4 (Hind 4821, Abdulrahman 4822, Lama 4823 at 18:30, Yousef 4824); today at Aziziyah = 24 bookings. Everything is computed from data, never hard-coded: the sidebar, the KPIs, the Month cell and the Day heads.
- **Omar = NB-B-4818.** Hind keeps NB-B-4821; she is a request, not confirmed in the List.
- **Arabic primary button rightmost** everywhere, including request cards; the Figma AR card draws Accept on the left, which breaks the rule. English primary last.
- **EN copy fixes:** List Reset / Clear all (Figma wrongly says "Book now"); Finish toast title "Session finished".
- **Paid method comes from the data:** the simulated patient payment is `mada`; cash shows fee 0 and «على فاتورتك الشهرية» for the commission.
- **Plan prices** are checked against each line's own min/max (`withinLineRange`), not ±15%.
- **Gregorian dates inside Arabic** use Latin digits and Latin months («13 Dec 2026»), Hijri first.

## Clock
- `nowFor(settings)` in `src/lib/server/clock.js`: fixed 2026-12-13 10:40 (`settings.clock: 'fixed'`). Server rules and stamps use it.
- Client: `useDemoNow(serverNowIso)` in `src/hooks/use-demo-now.js` ticks every second from the server now. Use it for countdowns and wait chips.
- Requests are expired lazily on read.

## Read helpers (`@/lib/server/bookings`)
Server only; pass the `getSession()` result. Scoped to the branch or all branches. Don't call them inside `withStoreLock`.

| Helper | Returns |
|---|---|
| `nowOf(s)` | the server now |
| `requestsFor(s, {status})` | sorted by least time left, joined patient / doctor / clinic, with `secondsLeft`, `deadline` |
| `requestStats(s)` | awaiting, nextExpirySec / Min, acceptance %, avg reply, acceptedToday / receivedToday, declinedWeek, declinedFewerThanLastWeek |
| `bookingsFor(s, {from, to, doctorId, clinicId, status, channel, includeCancelled})` | joined bookings; dates `YYYY-MM-DD` |
| `todayFor(s)` | `{ now, date, bookings, board: {expected, waiting, inSession}, kpis }`; cards carry lateMin, soonMin, waitingMin, sessionMin, canNoShow |
| `bookingById(s, id)` | incl. `patient.phoneMasked`, `service`, `case: {id, status}` |
| `requestById(s, id)` | one joined request |
| `breaksFor(s, {from, to, doctorId})` | breaks |
| `doctorsFor(s, {clinicId})` | active doctors |
| `servicesFor(s, {clinicId, q})` | catalog rows |
| `slotsFor(s, {doctorId, date, durationMin, ignoreId})` | `[{time, startsAt, disabled, reason}]`, morning 9:00–11:30 and evening 16:00–18:30; Fridays closed |
| `weekOf(date)` | 7 days, Sunday first |
| `monthCounts(s, {from, to})` | `{date: {bookings, awaiting}}` |
| `caseById(s, id)` | `totals.online` / `totals.clinic`, payment, booking |
| `payFor(s, caseId)` | `{case, payment, now, expiresAt, expired, secondsLeft}` |
| `cashReceiversFor(s)` | staff allowed to record cash |

- Case notes may be strings or `{ar, en}`; render them with `pick()`.
- Check-in codes never reach the browser. Outside production, rows carry `demoCode` so a dialog can prefill the code.

## Actions: `POST /api/actions/bookings/<name>`
JSON body. Success is `{ok: true, …}`; failure is `{ok: false, error}`, with messages in `bookings.errors.*`. Call them through the `useBookingAction()` hook in `src/hooks/use-booking-action.js`: `{ run(name, body, {success: [titleKey, bodyKey] | fn, tone, refresh, silent}), pending, errorText }`.

| Action | Body |
|---|---|
| `accept` | `{id}` |
| `decline` | `{id, reason: no-slot \| doctor-leave \| not-offered \| other, note?}` |
| `create` | `{patientId, serviceId, doctorId, startsAt, channel?, payment?, note?}` → `{booking}` |
| `reschedule` | `{id, startsAt, notify?}` |
| `cancel` | `{id}` |
| `check-in` | `{code, id?}` |
| `send-in` | `{id}` |
| `finish` | `{id}` |
| `no-show` | `{id}` (`tooEarly` before 15 min) |
| `send-details` | `{id, channels[]}` |
| `case-open` | `{code}` (patient code) or `{bookingId}` → `{case, created}` |
| `case-save` | `{id, notes?, lines?: [{id?, serviceId, qty, priceHalalas}], channels?}` |
| `case-send` | `{id}` |
| `case-remind` | `{id}` |
| `case-edit` | `{id}` (version + 1) |
| `pay-code-new` | `{caseId}` |
| `pay-cash` | `{caseId, amountHalalas, receivedBy}` |
| `pay-simulate` | `{caseId, method = 'mada'}` (dev only) |

## Domain (`@/lib/domain/bookings`)
- Tone maps: `STATUS_BADGE`, `CASE_BADGE`, `CHANNEL_BADGE`.
- Status helpers: `listBadgeStatus`, `calendarStatus` (keys = booking-calendar BOOKING_STATUS), `boardColumn`.
- Time helpers: `lateMinutes`, `soonMinutes`, `waitingMinutes`, `sessionMinutes`, `waitTone`, `noShowAllowed`, `disputeUntil`, `requestClock`.
- Plan and slots: `planTotals(lines, {channel, payment})`, `withinLineRange`, `slotTaken`.
- Channels and dates: `checkedChannels`, `allowedChannels`, `dayOf`, `atRiyadh`.
- `@/lib/domain/ids` has `nextBookingNo`, `nextCaseNo` and `nextPaymentNo`.

## Shared components
- `<StatusBadge row|status />` and `<CaseStatusBadge status />` in `components/portal/status-badge.jsx`.
- `<ChannelBadge channel />` in `components/portal/channel-badge.jsx`.
- `<ScanCodeBody scanHint label value onChange onComplete error disabled />` in `components/portal/scan-code-body.jsx`.
- Existing (Wave 0): `booking-calendar/*`, `countdown-chip`, `payment-code-card` (has an expired state), `send-to-patient`, `visit-timeline`, `list-row`, `summary-box`, `action-row`, and the nabdi `appointment-card`, `time-slot-picker`, `stepper`, `otp-field`, `data-table`, `filter-bar`, `stat-card`, `responsive-dialog`.

## i18n
- `messages/{ar,en}/bookings.json` has `status`, `channel`, `scan` and `errors` filled in.
- Each builder fills only its own sub-objects:
  - **A:** `requests`, `list`, `checkIns`, `detail`, `dialogs.{decline, reschedule, cancel, checkIn, noShow, sendDetails}`, `toasts.bookings`
  - **B:** `calendar`, `newBooking`
  - **C:** `case`, `plan`, `pay`, `dialogs.{openCase, addService, removeService, sendPlan, recordCash}`, `toasts.case`
- Both locales get the same keys.

## Review follow-up (c6f8fcd)
- **Module guard**: every read helper calls `requireBookings(s)` first (redirects to `/` when Bookings is hidden for the role/branch). Also `canReadBookings(s)`, `refuseToDashboard()`.
- **List paging**: `bookingsPage(s, {from,to,q,status,channel,clinicId,doctorId,sort,page,perPage=8})` → `{rows,total,pages,page,perPage,facets:{clinics,doctors,status,channel}}`. Exports `LIST_STATUSES`, `LIST_PER_PAGE`. `todayFor` rows are slim.
- **Slots**: `slotsForDays(s, {doctorId, dates, durationMin, ignoreId})` → `{[date]: grid}` (one store read). The server enforces the grid on `create` and `reschedule`, via `offeredSlot` / `slotGrid`.
- **Payments**: a plan change voids the pending code (`status: 'void'`, `case.paymentId = null`; the response has `voidedPaymentId`). `pay-code-new` always uses the current total. `pay-simulate` refuses an `amountMismatch`.
- **New errors**:
  - `slotUnavailable` (422)
  - `tooManyAttempts` (429): 5 wrong check-in or open-case codes in 10 min lock that user out for 10 min, stored in collection `attempts`
  - `amountMismatch` (422)
- **Clock**: production always uses real time. The fixed demo clock applies only outside production.
- **Totals**: case-save and case-send return `totals` for the booking's real channel and payment, plus `totals.online` / `totals.clinic`.
- **Tests**: `tests/unit/routes.test.js` runs against a scratch store (`PP_DATA_DIR`).
