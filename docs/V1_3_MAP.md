# v1.3 map · Cancel with options

Read-only map from the brief (`CODE_CHAT_PROVIDER_PORTAL_V1_3_CANCEL_OPTIONS.md`), Figma files A / B / C and the repo at
**HEAD 16ae7e6**. Line numbers are HEAD unless marked *(wt)* (working tree). Copy is in `docs/V1_3_COPY.md`.

> The main chat was writing the shared plumbing **while this map was made** (uncommitted). Already in the working tree:
> `src/lib/domain/time-offer.js`, `offer-holds.js`, `src/lib/server/time-offer-actions.js`, routes `bookings/offer-times`,
> `bookings/withdraw-offer`, `home-care/offer-times`, `home-care/withdraw-offer`, `patient/answer-offer`, flows 36–37,
> 6 notification kinds, 6 prefs events, `'offers'` parts, seed for NB-B-4810 / NB-HV-4814, edits to the cancel routes,
> `money.js`, `session.js`, and tests `v13-routes` / `v13-time-offer`. Rows below marked **done (wt)** are there already;
> builders should re-read those files rather than trust this table.

---

## 1. Figma node → code file → API → message keys

### 1.1 File A · Bookings (page 5:2, section 114:28126)
| Node AR → EN | What | Code file (owner) | API | Keys |
|---|---|---|---|---|
| 114:28532 → 120:30470 (sheet 115:29609 → 120:31974) | Dialog «وش تبي تسوي…» · Suggest | **new** `components/portal/bookings/detail/cancel-options-dialog.jsx` replaces `detail/cancel-dialog.jsx` (A) | `POST /api/actions/bookings/offer-times` **done (wt)** + slots from `detail/slots-action.js` `rescheduleSlots` | `bookings.offers.dialog.*` |
| 114:28710 / 114:28894 → 120:30812 / 30929 | Cancel · wallet / card | same | `POST /api/actions/bookings/cancel` (edited wt: `reason`, `note`, `destination`) | `bookings.offers.dialog.*`, `bookings.offers.reasons.*` |
| 114:29045 → 120:31042 | Cancel · nothing paid (Omar NB-B-4818) | same | cancel | `…nothingPaid`, `…channelsCancelNone` |
| 115:28730 → 120:31149 | Suggest · nothing paid (deadline = 2 h) | same | offer-times | `…replyBy.titleBefore/bodyBefore` |
| 115:29024 → 120:31423 | Slot taken (409 from offer-times) | same | offer-times → `{error:'taken', taken:[…]}` | `…taken.*` |
| 115:29202 → 120:31734 | Too late (Ghada NB-B-4564, start < 2 h) | same | — (Suggest disabled client-side, rule in `time-offer.js` `minutesToStart`) | `…suggest.tooLate`, `…whenSoon` |
| 115:29364 → 120:31847 | Cancel now (no choice rows) | same, `mode="cancel-now"` | cancel (closes offer, `after:'withdrawn'`) | `bookings.offers.cancelNow.*` |
| 114:29159 → 120:31125 | Withdraw AlertDialog | **new** `detail/withdraw-offer-alert.jsx` (A) | `POST /api/actions/bookings/withdraw-offer` **done (wt)** | `bookings.offers.withdraw.*` |
| 115:29398 → 120:31937 | Tamara destination | dialog (Radio Card set by `payment.method`) | cancel | `…dest.tamara.*`, `…tamaraHint` |
| 116:29268 / 116:29774 → 122:31613 / 122:32492 | Waiting detail | `detail/detail-view.jsx` + **new** `detail/offer-card.jsx` (A) | read via `src/lib/server/bookings.js` getBooking | `bookings.offers.waiting.*`, `bookings.status.patient-reply` |
| 117:29837 / 117:30136 → 122:33175 / 122:33966 | Cancelled after decline | `detail/detail-view.jsx` + **new** `detail/offer-outcome-card.jsx` (A) | read | `bookings.offers.cancelled.*` |
| 118:30422 … 30593 → 122:34631 … 34773 | 8 toasts | dialog / alert / waiting card (A); accepted / declined / expired toasts come from the demo (C) | — | `bookings.toasts.timeOffer.*` |
| 118:30595 → 122:34789 | Activity lines | `detail/detail-view.jsx:117–147` `stepTitle` switch (A) | — | `bookings.detail.activity.*` |
| 118:30633 → 122:34824 | What the patient gets | server outbox text (main) | `time-offer-actions.js` | `bookings.offers.patient.*` (reference only) |
| 18:6567 / 18:7313 / 33:13119 / 33:14292 | List row 1440 / 768 | `list/list-view.jsx` (A) | `src/lib/server/bookings.js` list | badge from `STATUS_BADGE['patient-reply']` |
| Week 27:9395 / 87:25424 (not dumped separately; read via the section) | Waiting + «محجوز لريان» ×3 blocks, legend | `booking-calendar/shared.js`, `calendar-legend.jsx`, `bookings/calendar/calendar-data.js` (A) | calendar read | `bookings.calendar.held`, legend label in `shared.js` |

### 1.2 File B · Home care (page 2003:4, section 2089:19424)
| Node AR → EN | What | Code file (owner) | API | Keys |
|---|---|---|---|---|
| 2091:20195 → 2098:20744 | Visit Suggest | **new** `components/portal/home-care/visit/cancel-options-dialog.jsx` replaces `CancelVisitAlert` in `visit/overlays.jsx:265` (B) | `POST /api/actions/home-care/offer-times` **done (wt)**; options = `visitOptions()` in `time-offer.js` via `visitOptionCtx(now)` | `homeCare.offers.dialog.*` |
| 2091:20451 → 2098:20953 | Time taken | same | offer-times 409 | `…taken.*` |
| 2090:19869 / 2090:20057 → 2098:21158 / 21279 | Cancel wallet / card | same | `POST /api/actions/home-care/cancel-visit` (edited wt) | `…reasons.*`, `…summary.*`, `…freeAgain` |
| 2090:20204 → 2098:21396 | Abeer NB-HV-4826, pays at clinic | same | cancel-visit | `…nothingPaid` |
| 2090:20390 → 2098:21475 | Noura NB-HV-4821 on the way | same | — (Suggest disabled) | `…suggest.tooLate`, `…whenOnWay` |
| 2090:20553 → 2098:21592 | Cancel now | same `mode="cancel-now"` | cancel-visit | `homeCare.offers.cancelNow.*` |
| 2090:20667 → 2098:21685 | Withdraw | **new** `visit/withdraw-offer-alert.jsx` (B) | `POST /api/actions/home-care/withdraw-offer` **done (wt)** | `homeCare.offers.withdraw.*` |
| 2092:20070 / 2092:20648 → 2098:22702 / 23615 | Waiting visit detail (card replaces Map card) | `visit/detail-view.jsx` :115 MapCard swap, :155 TimelineCard (B) + **new** `visit/offer-card.jsx` | read `src/lib/server/homecare.js` | `homeCare.offers.waiting.*`, `homeCare.timeline.offerSent/awaitingPatient` |
| 2094:20671 / 20704 / 20726 / 20740 → 2099:22195 / 22228 / 22250 / 22264 | Visits row 1440 / 768, dispatch rows | `visits/visits-view.jsx`, `dispatch/dispatch-view.jsx:229` (B) | lists | `VISIT_BADGE['patient-reply']` |
| 2095:20736 … 20930 → 2098:24456 … 24614 | 9 toasts | dialog / alert (B) | — | `homeCare.toasts.visitOffer.*` |
| 2096:20765 → 2098:24342 | Patient messages | server outbox (main) | `time-offer-actions.js` | `homeCare.offers.patient.*` |
| 2033:5250 / 2039:26964 (entry frames; not dumped separately) | row menu / VisitTop entry | `visits/visit-row-menu.jsx`, `visit/detail-view.jsx` | — | — |

### 1.3 File C · Finance (2002:2) + Notifications (2002:4)
| Node AR → EN | What | Code file (owner C) | API | Keys |
|---|---|---|---|---|
| 2005:1765 (card 2005:2208) / 2005:2813 → 2011:9201 / 2011:10092 | Refund request cards: new destination line, When lines lose dest/eta | `finance/payments/payments-view.jsx:39–56, 89` | `src/lib/server/finance*` read; refund row `destination` | `finance.refunds.destination.*`, `finance.refunds.when.*` |
| 2005:2466 / 2444 / 3002 / 2987 → 2011:9348 / 9331 / 10184 / 10175 | Payments table refund method «إلى محفظة نبضي» / «إلى البطاقة» | `payments-view.jsx:160, 174, 189` | — | `finance.methods.to.*` |
| 2010:4519 → 2011:17451 | Refund dialog · new «وين يرجع المبلغ؟» field | `finance/invoices/refund-dialog.jsx` | `POST /api/actions/finance/refund` (add `destination`; `check:true` returns etaKey) | `finance.dialogs.refund.dest*` |
| 2010:4696 → 2011:17545 | Approve refund alert — **unchanged in Figma** | `request-dialogs.jsx` ApproveRefundAlert | — | — |
| 2026:5575 / 2026:6204 → 2031:22097 / 2031:22899 | 3 notification rows (read) | `notifications/list` (data-driven) + seed | `src/lib/server/notifications.js` | `notifications.rows.{offerAccepted,offerDeclined,visitOfferExpired}.*` |

---

## 2. Entry points (HEAD file:line)
| Where | Line | Now | v1.3 |
|---|---|---|---|
| `components/portal/bookings/detail/detail-view.jsx` | :61 `canChange = useAllowed('reschedule-cancel')` | flow gate | add `useAllowed('offer-time-booking')` for Suggest (or keep one gate; flow 36 has the same roles + receptionist) |
| same | :70 `open = ['confirmed','rescheduled'].includes(status) && !checkedInAt` | cancel shown | waiting state = `status === 'awaiting-patient'` → render offer card + «اسحب الاقتراح» / «ألغِ الحين» instead |
| same | :200 `GatedButton data-tour="booking-cancel" flow="reschedule-cancel"` «ألغِ الحجز» | opens AlertDialog | opens the options dialog; keep `data-tour="booking-cancel"` (tour 4 uses it) |
| same | :297 `<CancelDialog>` | 31:10986 alert | → options dialog |
| `bookings/detail/cancel-dialog.jsx` | whole file; `data-tour="cancel-confirm"` | `run('cancel',{id})` | replace; keep `cancel-confirm` on the Destructive primary (tour 4 step) |
| `bookings/list/list-view.jsx` | :124 `open`, :136 menu `{key:'cancel', …disabled: !open \|\| !canChange}`, :213 CancelDialog | | same dialog; waiting row menu → Withdraw / Cancel now |
| `home-care/visits/visit-row-menu.jsx` | :23 LIVE, :31 `canCancel` (flow dispatch), :55 cancel → `overlays.cancel(row)` | | add `awaiting-patient` to LIVE; open options dialog |
| `home-care/visits/visit-overlays.jsx` | :34, :65 → `CancelVisitAlert` | | → options dialog |
| `home-care/visit/overlays.jsx` | :265 `CancelVisitAlert` (`homeCare.dialogs.cancelVisit`, `visit.json:115`) | | replace |
| `home-care/visit/detail-view.jsx` | :81–110 VisitTop (secondary from `routes.js:243` `actions.cancelVisit`, `disabledReason` = `reasons.cancel`) | | waiting → Withdraw / Cancel now |
| `src/lib/server/homecare.js` | :394 `reasons.cancel` allows awaiting-assignment / assigned / on-the-way | | add `awaiting-patient` (Cancel now) |
| `home-care/dispatch/dispatch-view.jsx` | :197 `data-tour="dispatch-assigned"` | no cancel entry | none needed (rows link to the visit) |

---

## 3. Every place `awaiting-patient` must be handled
Booking status value `awaiting-patient`, display key `patient-reply` (Figma «بانتظار رد المريض» / "Patient to reply").

| File:line (HEAD) | What | Need | State |
|---|---|---|---|
| `src/lib/domain/bookings.js:24` ACTIVE_STATUSES / BOOKING_STATUSES | | add | **done (wt)** |
| `bookings.js:30` listBadgeStatus | → `'patient-reply'` | | **done (wt)** |
| `bookings.js:49` STATUS_BADGE | `{variant:'info', tone:'soft', icon:'timer-1'}` | check `status-badge.jsx` renders `icon` | **done (wt)** |
| `bookings.js:77` calendarStatus | → `'patient-reply'` | | **done (wt)** |
| `bookings.js:113` boardColumn | check-in board column | exclude (not today's arrivals) | check |
| `bookings.js:121` lateMinutes / `:149` noShowAllowed | | must be false for awaiting-patient | check |
| `bookings.js:198` slotTaken | uses `withBookingHolds` | | **done (wt)** |
| `src/lib/domain/availability.js:179` holds (ACTIVE \|\| awaiting-reply), `:246` isBooking | | holds via offer-holds | **done (wt)** (verify :246) |
| `bookings/list/list-params.js:16` + `src/lib/server/bookings.js:293` LIST_STATUSES | `['confirmed','checked-in','waiting','no-show','cancelled','rescheduled']` | add `patient-reply` filter | todo |
| `src/lib/server/bookings.js:568` month counts | uses ACTIVE | ok via ACTIVE | — |
| `src/lib/server/schedule.js:445`, `services.js:126, 230`, `help.js:161` | ACTIVE users | `services.js:126` counts confirmed/rescheduled for price impact — decide | check |
| `api/actions/bookings/export/route.js:49` | `cell('status', listBadgeStatus(r))` | label for `patient-reply` | todo |
| `api/actions/bookings/{reschedule:18,31, check-in:24,27, no-show:12}` | confirmed/rescheduled guards | awaiting-patient excluded automatically (good) | — |
| `booking-calendar/shared.js:29` BOOKING_STATUS | block / swatch / label{ar,en} | add `patient-reply` (dashed Info) + `held` | todo |
| `booking-calendar/calendar-legend.jsx` DEFAULT | `['confirmed','checked-in','waiting','awaiting','no-show']` | insert `patient-reply` after `awaiting` | todo |
| `booking-calendar/booking-block.jsx:18` | | held block style | todo |
| `bookings/calendar/calendar-data.js:46, 94, 123, 140` | bookingBlock, blocks loop, status list | add held pseudo-blocks from `bookingHoldRows` | todo |
| `src/lib/domain/homecare.js:22` VISIT_STATUSES, `:24` ACTIVE_VISIT, `:27` VISIT_DISPLAY, `:29` VISIT_BADGE, `:34` VISIT_FILTER_STATUSES | | add | **done (wt)** partly — re-check `:34` filter + `:138` `visitDisplayStatus` (returns raw status for unknown) |
| `homecare.js:130` lateMinOf | assigned / on-the-way only | Figma shows «بتتأخر ~10 د» on the waiting row → include awaiting-patient | check |
| `homecare.js:153` pracVisitsOn, `:232` eligibility, `:246` busy | | held times must count as busy (`withVisitHolds`) | check |
| `src/lib/domain/settings.js:36` HC_OPEN_VISITS | closing-down count | add | todo |
| `src/lib/server/homecare.js:130` visitRow, `:238` dispatch list, `:394` reasons.cancel, `:418` changeVehicle, `:601` isOpenVisit | | add where "open" | partly |
| `api/actions/home-care/export/route.js:16–17` EXPORT_STATUS | | label | todo |
| `home-care/{send-tracking-link:15, substitute-request:19, substitute-reply:36, pause-practitioner:16}`, `vehicle-actions.js:24,180,252,343`, `coverage.js:113, 155` | assigned/on-the-way lists | decide per action (tracking link: no; substitute / vehicle change while waiting: no — offer would go stale) | check |
| `components/portal/home-care/shared/badges.jsx:24` VisitStatusBadge | | uses VISIT_BADGE | — |
| `countdown-chip.jsx` | seconds only (mm:ss / minutes) | hours label «باقي 21 ساعة», «باقي أقل من ساعتين» | todo |

---

## 4. Seed (HEAD + wt)
Seed order (`package.json` "seed"): core → bookings → schedule → homecare → finance → reviews → settings → vehicles.
Demo now: `settings.now` = 2026-12-13T10:40:00+03:00 = **Sun 4 Rajab 1448, 10:40** (`scripts/seed/core.mjs:178`).

| Record | Where | Status (HEAD → wt) | Facts |
|---|---|---|---|
| NB-B-4810 Rayan | `scripts/seed/bookings.mjs:270` | confirmed → **awaiting-patient** (wt) | Mon 14 Dec 10:00 (5 Rajab), u-rim, cl-az-int, nabdi, 15000 online, NB-P-6453 mada paid, p-212006 m, **no email**. wt `timeOffer` TO-0001: 3 times, deadline Mon 08:00, reason doctor-away, wallet, link K7Q2, prevStatus confirmed, **`note: null`** (Figma shows the note «د. ريم عندها عملية الصبح، فاخترنا لك أوقات قريبة.» — set it). |
| NB-B-4813 Amal Al-Zahrani | `bookings.mjs:271` | confirmed | Mon 13:00, u-nouf, cl-az-dent, svc-dent-clean, online 25000, NB-P-6501 mada paid, p-212007 f, email yes. In the drawn Dental week; **used by no tour or e2e** → tour 36 target. |
| NB-B-4818 Omar | `bookings.mjs:222–224` | confirmed | today 14:00, u-rim, nabdi, pays at clinic 25000, no pay row, p-208114 m, no email. |
| NB-B-4564 Ghada | `bookings.mjs:251` (generated) | confirmed | today 11:00 (20 min after now), u-rim, online 15000, NB-P-6393 mada, p-212014 f, email yes. |
| NB-HV-4814 Saud | `scripts/seed/homecare.mjs:280` | assigned → **awaiting-patient** (wt) | today 14:30, svc-hhc-sample, pr-nawaf, HC-02, online 15000 NB-P-6517 mada, p-215010 m, email yes, assigned 08:05 by u-faisal-h. wt TO-0002: today 16:30 Nawaf HC-02 eta 16:25 · Mon 09:00 Nawaf HC-02 08:55 · Mon 11:00 Turki HC-04 10:50; deadline 12:30; note «نواف متأخر في جولته اليوم…»; practitioner-away; wallet; H3M8; prevStatus assigned. |
| NB-HV-4821 Noura | `homecare.mjs:257` | on-the-way | 10:00, Nawaf HC-02, online paid NB-P-6537, p-215005 f, no email. |
| NB-HV-4826 Abeer | `homecare.mjs:274` | assigned | 14:30, svc-hhc-iv, pr-turki, HC-04, pays at clinic 22000 unpaid, p-215021 f, email yes. Used by tour 34. |
| RF-0005 Reem / RF-0007 Fahd | `scripts/seed/finance.mjs:332–348` | done / refunding | Add `destination: 'wallet'` to RF-0005 (Figma «إلى محفظة نبضي») and `'original'` to RF-0007. Seed AR name «فهد السلمي» vs Figma «فهد السالمي». |
| RQ-0001 Munira | `finance.mjs:357` | awaiting | paymentId = NB-HV-4804's payment; NT-0005. Destination picked on approve (Figma card line), but the Approve alert in Figma has **no** destination field. |

Refund row keys today: id, paymentId, invoiceId, creditNoteId, branchId, patientId, amountHalalas, kind, reason, note, by,
requestId, auto, causedBy, effect, status, createdAt, sentAt, doneAt, method, gateway, gatewayRef, etaKey, filled → add `destination`.
`etaKeyOf` (`src/lib/domain/finance.js:28`) = tamara | cash | card; card copy now «5 إلى 14 يوم عمل» (Finance message `refunds.eta` still «خلال 5 إلى 10 أيام عمل»).

### 4.1 Hind / Majed / Amal — **none exist**
| Figma | Closest existing | Suggested seed (for the 3 notifications; they only need a patient + a closed record) |
|---|---|---|
| هند العمري Hind Al-Omari, dental, picked Tue 6 Rajab 11:00 | p-212002 Hind Al-Ghamdi; user u-hind = Hind Al-Shammari | new patient + booking (cl-az-dent, u-nouf or u-ahmed), status confirmed at Tue 15 Dec 11:00 after `offer-accepted`; notification 45 min ago (09:55) |
| ماجد القرني Majed Al-Qarni, ortho, SAR 200.00 → wallet | Majed Al-Rashidi / Al-Subaie; Rima/Abeer Al-Qarni | new patient + booking svc-ortho-visit 20000 (cl-az-ortho, u-khalid), cancelled after decline, refund row `destination:'wallet'` + credit note; notif 09:20 |
| أمل الحربي Amal Al-Harbi, home nursing, SAR 300.00 → card (mada) | Amal Al-Zahrani p-212007 (booking 4813!) | new patient + visit svc-hhc-nursing 30000, cancelled after expiry, refund `destination:'original'` mada; notif 08:30, kind `visit-offer-expired` |
All three seeded **read by everyone** (unread stays 5 for Sarah; follow `vehicles.mjs:165–173` which appends notifications read by all). Order in Today per Figma: visit-late → Hind → review → Majed → Amal → settlement. Notification rows seed: `scripts/seed/settings.mjs:26–41` (`N(1..10)`, `readBy`).

### 4.2 Users
Sarah Al-Otaibi (u-sarah) = the actor in «اقترحت سارة العتيبي…» (admin, signed-in default). Faisal Al-Harbi u-faisal-h assigned Saud; note **patient p-215011 is also Faisal Al-Harbi**.

---

## 5. Tour targets
### 5.1 Tour 36 «اقترح موعد ثاني» (bookings) — **NB-B-4813**
- confirmed, prepaid online 250.00 mada, tomorrow 13:00 (> 24 h + 2 h away → 24 h deadline path), female (tests the `f` copy), has email (tests the 4-channel line), in no other tour / e2e.
- Route: `/bookings/list?q=NB-B-4813` (list supports `q`; first row carries `data-tour="booking-row"`), or straight `/bookings/NB-B-4813`.
- Tour 4 (reschedule-cancel) uses `booking-row`, `booking-cancel`, `cancel-confirm` on `/bookings/list?status=confirmed`; its first confirmed row must not become NB-B-4810 (now awaiting-patient) — re-check the order.

### 5.2 Tour 37 «اقترح موعد ثاني» (home care) — **no existing visit qualifies → add one (DECIDE)**
Why each candidate fails (needs: single visit, not a plan session per brief §15; prepaid so the destination step shows; start > 2 h after 10:40; not used by another story):
| Visit | Why not |
|---|---|
| 4810, 4816, 4818 (prepaid assigned) | today 12:30 → inside 2 h of now → Suggest disabled |
| 4813, 4826, 4827 | pay at the clinic (4826 also tour 34) |
| 4825 | awaiting assignment; Munira's refund-request story |
| 4828 … 4861 | care-plan sessions (`homecare.test.js:121`), brief §15 excludes |
| 4814 | already the waiting story |

Recommendation: new **NB-HV-4862**, prepaid single visit, Mon 14 Dec ~12:00 (5 Rajab), svc-hhc-sample, Nawaf HC-02 (avoid Saud's held Mon 09:00 Nawaf / 11:00 Turki), online mada, a new patient with email. Route `/home-care/visits?q=NB-HV-4862&range=all` (default range today-yesterday hides tomorrow). Alternative: make 4813 prepaid (touches finance / settlement tests).
Visit count goes 101 → 102 (max id 4861 today): check tests that count visits.

---

## 6. Permissions
- Gates are **flows** (`src/lib/domain/roles.js` FLOWS), not `bookings.offerTimes`. wt adds flow **36 `offer-time-booking`** (admin, receptionist) and **37 `offer-time-visit`** (admin, coordinator), folded into the Settings › Permissions rows `book-change-cancel` and `dispatch` (PERMISSION_ROWS) — **done (wt)**; `data/seed/permissions.json` modified (wt). Seed source `scripts/seed/core.mjs:150–173` `P(...)` rows, `vehicles.mjs:158–161`.
- Accountant: Finance refund destination only (flow `refund`, `api/actions/finance/refund/route.js`). Doctor / field: none.
- Tours are keyed by flow (`tours.js` `flow: t.key`), so tour 36 / 37 show in the quick-tour menu only for roles with flow 36 / 37.
- Server: `actionRoute(flow, handler, {need, module})` (`src/lib/server/actions.js`), `bookingRoute` (`booking-actions.js`). Demo-only: `devOnly()` / `isDemo()` (`src/lib/demo.js`).

## 7. Notifications + settings
| Item | Where | State |
|---|---|---|
| KINDS map | `src/lib/domain/notifications.js` | **done (wt)**: `offer-accepted`, `offer-declined`, `offer-expired` (flow 36, action openBooking) + `visit-offer-accepted/declined/expired` (flow 37, openVisit) |
| `hrefOf` switch | same file | add `/bookings/<ref>` and `/home-care/visits/<ref>` for the 6 kinds — check |
| row data at read time | `src/lib/server/notifications.js` | patient name, service, amount, destination, when |
| row copy | `messages/<l>/notifications/list.json` `notifications.rows.<camelKind>.{title,meta,action}`; kinds `notifications.json` | todo (Figma has offerAccepted, offerDeclined, visitOfferExpired only) |
| prefs | `src/lib/domain/prefs.js` PREF_GROUPS / DEFAULT_PREFS / LOCKED | **done (wt)**: bookings += offerAccepted/Declined/Expired, homeCare += visitOffer*; portal + WhatsApp default |
| prefs labels | `messages/<l>/settings/prefs.json` `prefs.events.*` | todo (not drawn) |
| seed | `scripts/seed/settings.mjs:26–41` or appended like `vehicles.mjs:165–173` | todo (§4.1) |

## 8. Demo tools / clock
- Pattern: `components/portal/bookings/case/pay-view.jsx:28–30, 187–199` — `DEV = isDemo()`, dashed `Card data-dev-only="true"` role group, `t('pay.dev.title'/'body'/'simulate')`, Outline button `run('pay-simulate', …)`; route `api/actions/bookings/pay-simulate/route.js` returns 403 when `!isDemo()`. Others: transfer-step, substitute-reply, field-event, refund-done, nabdi-refund-decide, licence-decide, reviews/nabdi-decide. `DevState` components handle `?state=`.
- «جرّب رد المريض» → `POST /api/actions/patient/answer-offer` **exists (wt)** (`answerOffer(offerId, answer, {now})`). Check it is `devOnly` for the portal button (the real patient link page is the app chat's).
- Clock: `nowFor(settings)` (`src/lib/server/clock.js`) returns the fixed `settings.now`; `useDemoNow(serverNow)` (`src/hooks/use-demo-now.js`) only ticks the client. **No action moves `settings.now`**, so "let it expire" needs a demo answer `expire` (treat as deadline passed) rather than a clock jump.
- Expiry job: lazy on read, like `expireStaleRequests(now)` (`src/lib/server/bookings.js:81`, called :145). wt has `expireStaleOffers(now)` in `time-offer-actions.js:282` — must be called from the booking + visit reads and notifications read.

## 9. Outbox / patient channels
- `outbox(rows)` (`src/lib/server/schedule-actions.js:61`) writes **one row per patient with `channels[]`**, not one per channel (brief says per channel). `notifyPatient(kind, patient, {at, ref, channels})` (`homecare-actions.js:122`) never sends app-only.
- HEAD booking cancel sends **no** patient message; wt cancel route is edited — verify it now writes the outbox.
- Channel list for a patient: SMS + WhatsApp + app always, email when on file (`send-to-patient.jsx` SEND_CHANNELS labels: «رسالة نصية», «واتساب», «البريد», «تطبيق نبضي»). Never show contacts (detail uses `phoneMasked`).

## 10. GitHub Pages shims (`docs/GITHUB_PAGES.md`)
- New pages + API routes need nothing: the route registry is generated at build; `'use server'` files become plain modules.
- Store only through `readCollection` / `updateCollection` / `withStoreLock`; raw URLs via `withBase`.
- `src/app/api/actions/patient/answer-offer` is a new top-level action dir: confirm the client hook maps `patient` (homeCare → `home-care` mapping exists in `useModuleAction`).
- Lazy expiry on read works unchanged in the browser build (no timers).

## 11. Tours wiring
- `src/lib/domain/tours.js` TOURS (sorted by id), TOUR_TOKENS (`booking`, `assignedVisit`, …), TOUR_MODULES; tour copy `messages/<l>/tours/{bookings,home-care}.json`; flows `tour-flows/bookings.js` (tour 4 = reschedule-cancel), `tour-flows/home-care.js` (16–19, 33–35).
- Quick-tour menu (`components/portal/tours/quick-tour-menu.jsx`) and Help (`help.js:141–151`) list from the registry → adding to tour-flows is enough.
- Tests expecting 36 tours (ids 0–35): `tests/unit/tours-logic.test.js:211`, `tests/unit/wave7-plumbing.test.js:211` → 38.

## 12. Figma vs brief (summary; copy details in V1_3_COPY.md)
1. Booking Suggest desc «…أو يرفضها.» (brief «أو يرفض.»).
2. Booking slot-taken: «وقت الاثنين 4:30 م انحجز قبل شوي…», slot shows Booked; «ما عاد متاح» exists only in the visit dialog.
3. Booking deadline title «يرد خلال 24 ساعة» (24 h case) / «يرد لين اليوم 12:00 م» (2 h case); visits «عنده لين 12:30 م يرد».
4. Cancel-now dialogs have **no** choice rows; booking primary «ألغِ الحين», visit primary «ألغِ الزيارة»; only the booking one has the "you picked … can change it" hint.
5. Withdraw primary is **Default**, not Destructive; visit buttons «رجوع» / «اسحب الاقتراح», booking «لا، خلّه» / «إيه، اسحبه».
6. Visit wording differs: «ننصح فيه», «السبب», «اكتب له كلمتين لو حاب…», «يوصل», «رجوع», EN choice "Cancel it".
7. Booking SMS link inline; visit SMS link on its own line.
8. «SMS» (Latin) still in the AR visit patient-messages subtitle and the AR Refund dialog hint «برسالة SMS».
9. Refund dialog wallet desc has no «ننصح فيها»; EN Tamara "Taken off the Tamara instalments" vs bookings "Cancelled from the Tamara instalments".
10. Approve refund alert unchanged (no destination, still «5 إلى 10 أيام عمل»), while the Munira card says you pick the destination on approve.
11. Refund request When lines drop dest / eta.
12. Rayan's note is in Figma; wt seed has `note: null`.
13. Visit timeline «اقترحنا عليه 3 أوقات ثانية · … · سارة العتيبي» (actor in meta, not title).
14. Visit vehicle badge ~12 min on the detail, ~10 on the list.
15. Hind / Majed / Amal not in the seed.
16. Outbox is one row per patient with `channels[]`.
17. No `notify.*` namespace → `bookings.toasts.timeOffer.*` / `homeCare.toasts.visitOffer.*`.
18. No clock jump exists.
19. Countdown chip has no hours format.
20. HEAD booking cancel sends no patient message.
21. Fahd «السلمي» (seed) vs «السالمي» (Figma).
22. Permissions are flows (36 / 37), not `bookings.offerTimes`.
23. Not drawn anywhere: other reason labels (EN), Tamara summary/toast, card variant of the waiting refund line and the cancelled-after card, visit 24 h deadline body, notification settings labels, visit accepted/declined and booking expired notifications.
