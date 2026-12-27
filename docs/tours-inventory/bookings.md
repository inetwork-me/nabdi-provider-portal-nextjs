# Bookings: every flow and its tour (V1.4)

Roles come from `src/lib/domain/roles.js` FLOWS (+ the page's own checks: `GatedButton` / `useAllowed`, the case page's
`access(role, 'case-plan')`). Bookings flows: reply-request, new-booking, reschedule-cancel, check-in, offer-time-booking
(admin, receptionist) · no-show (admin, receptionist, doctor) · case-plan (admin, doctor; receptionist `open-case-only`)
· pay-at-clinic (admin, receptionist, accountant). Coordinator and field have no bookings flow (module hidden). No
bookings flow has a «يشوف بس» (`read`) partial, so no tour here is `read: true`. Browsing tours (List, Calendar) use
the `no-show` flow so admin, front desk and doctors get them.

| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
|---|---|---|---|---|
| Tabs Requests · Calendar · List · Today's check-ins | /bookings page top | everyone with the module | firstDay, core tours | Each core tour starts on its tab. |
| «حجز جديد» (page primary) | every bookings tab | admin, receptionist (new-booking; others disabled + tooltip) | new-booking | |
| «تصدير» (page export, CSV of the List filters) | bookings tabs | everyone with the module (no flow) | list-filters | Exports after filtering. Below 1024 it sits in the ⋯ menu. |
| Request card «قبول» | /bookings | admin, receptionist (reply-request) | reply-request | |
| Request card «اعتذر» → reason + note → «ارفض الطلب» | /bookings | admin, receptionist | reply-request | The core tour picks the default reason; the note is the same dialog. |
| Request countdown, SLA alert, KPIs | /bookings | everyone | reply-request | Read-only. |
| Expired request (replies disabled) | /bookings | — | none | Demo clock is fixed: requests never expire on screen without the real clock. |
| `?request=` deep link (notification «رد على الطلب») | /bookings | admin, receptionist | none | Starts from a notification (notifications module). |
| Calendar Prev / «اليوم» / Next | /bookings/calendar | everyone with the module | calendar-views | |
| Calendar «اعرض حسب» (doctor / clinic) | /bookings/calendar | everyone | calendar-views | Hidden in a narrow container (768): optional step. |
| Calendar Day / Week / Month | /bookings/calendar | everyone | calendar-views | |
| Month cell → that day in Day view | /bookings/calendar?view=month | everyone | calendar-views | |
| Booking block → booking page | /bookings/calendar | everyone | calendar-views | An awaiting request's block opens New requests (reply-request). |
| `?doctor=` (from Schedule › doctor) | /bookings/calendar | admin | none | Entered from the Schedule module. |
| List search | /bookings/list | everyone | list-filters | |
| List filters: clinic · period · status · channel | /bookings/list | everyone | list-filters | Status + period are walked; clinic and channel are the same Select pattern. Below 1024 they sit in the Filters sheet (optional steps open / close it). |
| Filter chips (remove one) · «مسح الكل» · «مسح الفلاتر» | /bookings/list | everyone | list-filters | The tour removes a chip; Clear all / Reset do the same for every filter. |
| Pager | /bookings/list | everyone | none | Plain paging, nothing to learn beyond the list itself. |
| Row → booking page | /bookings/list | everyone | reschedule-cancel, send-booking-details, withdraw-offer, cancel-waiting, cancel-refund | |
| Row ⋯ «افتح الحجز» · «غيّر الموعد» · «ألغِ الحجز» | /bookings/list (≥1024) | admin, receptionist (reschedule-cancel) | reschedule-cancel | Same dialogs as the booking page; ⋯ is hidden below 1024, so the tours use the page. |
| Row ⋯ (waiting) «اسحب الاقتراح» · «ألغِ الحين» | /bookings/list (≥1024) | admin, receptionist | withdraw-offer, cancel-waiting | Same dialogs, from the booking page. |
| Today's KPIs | /bookings/check-ins | everyone | check-in | Read-only. |
| Card «سجّل حضوره» → code → «سجّل الحضور» | /bookings/check-ins | admin, receptionist (check-in) | check-in | |
| Bar «سجّل حضور برمز المريض» (code only) | /bookings/check-ins | admin, receptionist | checkin-by-code | Demo code 670542 (Dana Al-Faifi) named in the copy. |
| «لم يحضر» → confirm | /bookings/check-ins | admin, receptionist, doctor (no-show) | no-show | |
| Waiting «دخّله للطبيب» | /bookings/check-ins | admin, receptionist (check-in) | send-in-finish | |
| In session «خلصت الجلسة» | /bookings/check-ins | admin, receptionist (check-in) | send-in-finish | |
| In session «الحالة» → case | /bookings/check-ins | everyone with the module | case-plan | |
| Bar «افتح حالة» → patient code → «افتح الحالة» | /bookings/check-ins | admin, doctor, receptionist (case-plan, need any) | open-case-code | Demo code 850529 (Rahaf Al-Sulami, in session). |
| Patient name → booking page | /bookings/check-ins | everyone | checkin-from-detail | |
| Booking page «سجّل حضوره» (today only) | /bookings/:id | admin, receptionist (check-in) | checkin-from-detail | |
| Booking page «غيّر الموعد» → slot → save | /bookings/:id | admin, receptionist (reschedule-cancel) | reschedule-cancel | |
| Booking page «ألغِ الحجز» → «اقترح موعد ثاني» → times, note, destination → send | /bookings/:id | admin, receptionist (offer-time-booking) | offer-time-booking | |
| Booking page «ألغِ الحجز» → «ألغِ الموعد» (defaults) | /bookings/:id | admin, receptionist | reschedule-cancel | |
| Cancel with reason, note and refund to card (paid online) | /bookings/:id | admin, receptionist | cancel-refund | NB-B-4581 (paid by mada). |
| Waiting booking: offer card, «اسحب الاقتراح» → «إيه، اسحبه» | /bookings/:id | admin, receptionist (offer-time-booking) | withdraw-offer | NB-B-4810. Doctors / accountants see the badge only. |
| Waiting booking: «ألغِ الحين» → reason → destination → confirm | /bookings/:id | admin, receptionist (reschedule-cancel) | cancel-waiting | NB-B-4810. |
| Demo «جرّب رد المريض» (patient answers the offer) | /bookings/:id | admin, receptionist | offer-time-booking | Demo only (optional step). |
| Send to patient: channels → «أرسل التفاصيل» | /bookings/:id | admin, receptionist (send-details checks new-booking) | send-booking-details | |
| «اطبع» / «اطبعها» (booking print) | /bookings/:id | everyone | none | Opens the browser's print dialog: a tour can't follow it. |
| «افتح الملف» (patient file) | /bookings/:id | — | none | Disabled «soon»: files open in the hospital system. |
| Booking activity, payment card, patient card | /bookings/:id | everyone | send-booking-details, cancel-refund, calendar-views | Read-only, pointed at by those tours. |
| New booking: patient search | /bookings/new | admin, receptionist (new-booking) | new-booking-search | |
| New booking: patient → service → doctor → time → confirm | /bookings/new | admin, receptionist | new-booking | |
| New booking: «طريقة الحجز», «ملاحظة للطبيب», send channels | /bookings/new | admin, receptionist | new-booking-search | «طريقة الحجز» is explained, not switched: the time slots are computed for walk-in and the create action refuses the slot once the channel is online / Nabdi (slotUnavailable, app bug). |
| New booking: service search, «تواريخ ثانية» date picker, Back / stepper links | /bookings/new | admin, receptionist | none | Same search pattern as the patient step; the date picker is the shared DS picker (Schedule tours); Back is plain navigation. |
| New booking «مريض جديد» | /bookings/new | — | none | Disabled with a tooltip (no patient module). |
| Doctor / accountant on New booking (notice + disabled primary) | /bookings/new | doctor, accountant | none | Not their flow: nothing to do. |
| Case: complaint · diagnosis | /bookings/cases/:id | admin, doctor (case-plan full) | case-notes-lines | Front desk sees the case read-only (first step only). |
| Case: «أضف خدمة» → service → «أضف للخطة» | /bookings/cases/:id | admin, doctor | case-plan | |
| Case: plan line sessions / price | /bookings/cases/:id | admin, doctor | case-notes-lines | Sessions walked; the price box (with its allowed range) is the same field type. |
| Case: remove a line → «إيه، شيلها» | /bookings/cases/:id | admin, doctor | case-notes-lines | |
| Case: send channels («وين نرسل الخطة؟») | /bookings/cases/:id | admin, doctor | case-plan | Ticks travel with the send. |
| Case: «احفظ مسودة» | /bookings/cases/:id | admin, doctor | case-notes-lines | |
| Case: «أرسل الخطة للمريض» → «أرسل الخطة» | /bookings/cases/:id | admin, doctor | case-plan, plan-follow-up | |
| Sent case: «وين وصلت الخطة؟», «ذكّر المريض», «عدّل الخطة» | /bookings/cases/:id | admin, doctor | plan-follow-up | |
| Case «ادفع في العيادة» → pay page | /bookings/cases/:id | admin, receptionist, accountant (pay-at-clinic) | pay-at-clinic | Doctor sees it disabled + tooltip. |
| Pay page: QR code, «رمز جديد» | /bookings/cases/:id/pay | admin, receptionist, accountant | pay-by-code | |
| Pay page: demo «المريض دفع (مدى)» → case paid | /bookings/cases/:id/pay | admin, receptionist, accountant | pay-by-code | Demo only (optional step). |
| Pay page: «سجّل دفع كاش» → amount + «استلمه» → confirm | /bookings/cases/:id/pay | admin, receptionist, accountant | pay-at-clinic | |
| Pay page: «اطبع الرمز» · «رجوع للحالة» | /bookings/cases/:id/pay | admin, receptionist, accountant | none | Print dialog / plain back link. |
| Paid case «تفاصيل الدفع» | /bookings/cases/:id | everyone | pay-by-code | Read-only end of the tour. |
| «استقبال الحجوزات» pause / resume | header (shell) | admin | pause-bookings | Shell tour. |

Before: 8 tours (core: reply-request, new-booking, reschedule-cancel, check-in, no-show, case-plan, pay-at-clinic,
offer-time-booking). After: 22 (+14: list-filters, calendar-views, checkin-by-code, send-in-finish, checkin-from-detail,
open-case-code, case-notes-lines, plan-follow-up, pay-by-code, send-booking-details, withdraw-offer, cancel-waiting,
cancel-refund, new-booking-search).
