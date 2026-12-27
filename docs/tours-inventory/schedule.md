# Schedule: every flow and its tour (V1.4)

Roles come from `roles.js` FLOWS + the page's own checks: working-days and slot-rules = admin full, doctor «يشوف بس»
(read); staff-schedules and schedule-conflict = admin; leave-holidays = admin full, every other role `request-only`
(asks for their own leave). Tabs: admin all four · doctor Working days + Booking rules + Leave · everyone else Leave
only (`routes.js` tab flows). Staff pages: admin anyone's; everyone else their own page only (`canOpenStaffPage`).

| Flow | Page / where | Roles | Tour | Notes |
|---|---|---|---|---|
| Open a closed day (switch) + save | /schedule › week card | admin (doctor read) | working-days (core) | |
| Change a day's From / To / Break | /schedule › week row Selects | admin (doctor read) | day-hours | From is toured; To / Break are the same control (Break hidden below 1024) |
| Change a day's capacity per hour | /schedule › week row Input | admin (doctor read) | day-hours | |
| «احفظ التغييرات» | /schedule page top | admin | working-days (core), day-hours | |
| Week summary (open days, hours, slots) | /schedule side card | admin, doctor | day-hours, hours-branch | read |
| Switch branch | /schedule branch Select | admin, doctor | hours-branch | |
| Add a special-hours period | /schedule › «أضف فترة» | admin | working-days (core) | |
| Edit a special-hours period | /schedule › «عدّل» | admin (doctor read) | edit-special-hours | |
| Week grid (read) | /schedule/staff | admin | staff-schedules (core) | |
| Add a shift on a «راحة» cell | grid cell | admin | staff-schedules (core) | |
| «أضف دوام» (page top, pick staff) | /schedule/staff | admin | add-shift-form | |
| Edit a shift (chip → sheet) | grid chip | admin | edit-shift | |
| Delete a shift («احذف الدوام») | shift sheet | admin | delete-shift | |
| Repeat weekly («كرره كل أسبوع») | shift sheet checkbox | admin | none | default on; the add tours save with it as is |
| «انسخ الأسبوع اللي قبل» | /schedule/staff page top / empty week card | admin | copy-week | the empty-week card's button opens the same dialog |
| Previous / next week, «هالأسبوع» | /schedule/staff toolbar | admin | week-navigate | previous week = same control as next |
| Switch branch | /schedule/staff toolbar | admin | week-navigate | |
| Leave chip → Leave & holidays | grid chip | admin | none | a plain link to /schedule/leave (covered by the tab) |
| Resolve a conflict | conflict alert / chip | admin | schedule-conflict (core) | |
| Open a staff member's page | grid name link | admin | staff-page | |
| Staff page: stats, week, today's slots, profile, leave | /schedule/staff/:id | admin; own page for everyone | staff-page | non-admins: none: no link or route token reaches their own page (only a non-pending own leave row's «التفاصيل»; none in the seed) |
| Staff page «عدّل الدوام» | /schedule/staff/:id | admin | staff-page | |
| Staff page «أضف إجازة» | /schedule/staff/:id | admin; own page for everyone | none | same Add leave dialog as leave-holidays (core) |
| Staff page: day row → calendar, slot → new booking | /schedule/staff/:id | admin (doctor's page) | none | links into Bookings (bookings module tours) |
| Slot length + buffer + save | /schedule/rules | admin (doctor read) | slot-rules (core) | buffer is the Select next to slot length |
| Add a clinic slot length | /schedule/rules › «أضف عيادة» | admin | slot-rules (core) | |
| Edit a clinic slot length | /schedule/rules › «عدّل» | admin (doctor read) | edit-clinic-slot | |
| Booking window (days ahead, notice, same day, waitlist) | /schedule/rules | admin (doctor read) | booking-window | notice + waitlist are the same controls (Select / switch) |
| No-shows (after, auto release, block) | /schedule/rules | admin (doctor read) | no-show-rules | block switch = same control |
| Cancellation policy (free until, fee, text) | /schedule/rules | admin (doctor read) | cancel-policy | |
| Booking channels (Nabdi, online, walk-in) | /schedule/rules | admin (doctor read) | rules-channels | walk-in toured; the other two are the same switch |
| Confirming bookings (auto / review) + reminders | /schedule/rules | admin (doctor read) | confirm-mode | |
| Switch branch | /schedule/rules | admin, doctor | none | same Branch Select as hours-branch |
| «احفظ القواعد» | /schedule/rules page top | admin | slot-rules (core) + every rules tour | |
| Leave stats cards | /schedule/leave | everyone | leave-requests | |
| Filter leave by status | /schedule/leave table Select | everyone | leave-requests | |
| Approve a leave (+ what happens to bookings) | /schedule/leave row «وافق» | admin | leave-holidays (core) | |
| Decline a leave with a reason | row «ارفض» / review dialog «ارفض» | admin | leave-requests | the review dialog's «ارفض» opens the same dialog |
| Add leave (anyone / own request) | «أضف إجازة» | admin; everyone own (request-only) | leave-holidays (core) | |
| Leave row «التفاصيل» | /schedule/leave | everyone (own rows for request-only) | none | link to the staff page (staff-page covers the page) |
| Public holidays (read) | /schedule/leave | everyone | public-holidays | |
| Add a holiday | «أضف عطلة» (page top / section) | admin | public-holidays | both buttons open the same dialog |
| Edit a holiday | holiday card «عدّل» | admin | public-holidays | |
| Holiday short hours / ER open | holiday dialog | admin | public-holidays | mode toured; ER checkbox same control |

Before: 5 tours. After: 22.
