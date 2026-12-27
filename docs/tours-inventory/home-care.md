# Home care: every flow and its tour (V1.4)

Roles: A = admin, C = coordinator, D = doctor, F = field practitioner (own visits / own vehicle). Receptionist and
accountant have no home-care flow (roles.js), so they get no home-care tour. Home care has no «يشوف بس» (`read`)
partial, so no tour is a read walk-through. Core tours: dispatch (16), substitute (17), track-visit (18), visit-status
(19), care-plans (20), practitioners (21), vehicle-add (33), vehicle-change (34), vehicle-kit-check (35),
offer-time-visit (37). New tours: ids 400–425 in `src/lib/domain/tour-flows-all/home-care.js`.

| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
|---|---|---|---|---|
| Read the waiting visits + suggestion | Daily dispatch › «بانتظار التوزيع» | A, C | dispatch | |
| «عيّنها» (assign to the suggestion) | Daily dispatch › waiting visit | A, C (dispatch) | dispatch | core step `assign` takes either button |
| «اختر ممارس» → Assign dialog (radio, vehicle Select) → «وزّعها» | Daily dispatch › waiting visit | A, C | dispatch | |
| «وزّع تلقائي» → preview → «وزّع الكل» | Daily dispatch / Visits page top | A, C (dispatch; hidden for F) | auto-assign | off with a tooltip when nothing waits |
| Stat card «ناقصها تغطية» → Visits ?coverage=gaps | Daily dispatch stats | A, C (vehicle roles) | coverage-gaps | |
| Other stat cards (visits today, waiting, late) | Daily dispatch stats | A, C | none | read-only numbers, explained by dispatch / auto-assign |
| Map «الخريطة» (live pins, legend) | Daily dispatch | A, C | none | display only; the pins move (no stable target to act on) |
| «زيارات اليوم الموزّعة» rows → visit · «كل الزيارات» | Daily dispatch | A, C | track-visit | same visit page / Visits tab as tour 18 |
| «الممارسون اليوم» rows → practitioner sheet | Daily dispatch | A, C (row link needs practitioners) | practitioner-profile | same sheet |
| «المركبات اليوم» rows → vehicle page · «كل المركبات» | Daily dispatch | A, C (vehicle roles) | dispatch-vehicles | |
| Search visits | Visits | A, C, F (own) | visits-search | |
| Filter: period, status | Visits | A, C, F | visits-filter | |
| Filter: coverage, vehicle | Visits | A, C (vehicle roles) | visits-filter | steps `needs: 'vehicle-change'` |
| Filter: practitioner | Visits | A, C (not F; hidden below 1024) | visits-filter | optional step |
| Filter chips · «مسح الكل» · «مسح الفلاتر» · no-results reset | Visits | A, C, F | visits-filter | last step points at them |
| Pager | Visits | A, C, F | none | plain paging, no task |
| «صدّر» (CSV) | Visits page top (⋯ below 1024) | A, C (track-visit full) | visits-export | |
| Row → visit page / ⋯ «افتح الزيارة» | Visits | A, C, F | track-visit | |
| Row ⋯ «وزّعها» (waiting visit) | Visits | A, C (dispatch) | visit-assign-row | |
| Row ⋯ «بدّل الممارس» | Visits | A, C (substitute) | substitute | same dialog as the visit page |
| Row ⋯ «غيّر المركبة» | Visits | A, C (vehicle-change) | vehicle-change | same dialog as the coverage popover |
| Row ⋯ «أرسل رابط التتبع» | Visits | A, C, F | visit-link-row | sends at once, no dialog |
| Row ⋯ «ألغِ الزيارة» → «اقترح موعد ثاني» | Visits | A, C (offer-time-visit) | offer-time-visit | |
| Row ⋯ «ألغِ الزيارة» → «ألغِ الموعد» | Visits / visit page | A, C | visit-cancel | tour uses the visit page button |
| Row ⋯ «اسحب الاقتراح» / «ألغِ الحين» (patient-reply visit) | Visits / visit page | A, C | offer-time-visit | withdraw step of tour 37; cancel-now = visit-cancel dialog |
| Coverage badge → popover → «غيّر المركبة» / «بدّل الممارس» | Visits, Vehicles, vehicle route | A, C | vehicle-change | |
| Visit page: map «وين وصل», timeline | Visit | A, C, F | track-visit / visit-status | |
| Visit page: «بدّل الممارس» → Substitute dialog | Visit | A, C | substitute | |
| Visit page: «وزّعها» (waiting visit) | Visit | A, C | visit-assign-row | same Assign dialog |
| Visit page: «ألغِ الزيارة» → reason / refund destination → confirm | Visit (⋯ below 1024) | A, C | visit-cancel | on NB-HV-4816 |
| Visit page: «اتصل فيه» | Visit › Practitioner card | A, C (rights.call = full track-visit; off for F) | visit-contact | masked call, toast |
| Visit page: «راسله» → Message dialog → «أرسل» | Visit › Practitioner card | A, C (off for F) | visit-contact | |
| Visit page: Send tracking link card | Visit | A, C, F | track-visit | |
| Visit page: «المركبة» card → «غيّر المركبة» | Visit | A, C | visit-vehicle-card | |
| Visit page: waiting card «الأوقات اللي اقترحتها» | Visit (patient-reply) | A, C | offer-time-visit | |
| Visit page: «جرّب رد المريض» demo controls | Visit (patient-reply) | A, C | none | demo-only (stands in for the patient's app) |
| Visit page: patient «افتح الخطة» link | Visit (plan session) | A, C, D | plan-overview | same plan page |
| Visit status changes (on the way, arrived, done) | field app | F | visit-status | read-only here (Q17) |
| Plans: «خطة جديدة» → New plan sheet | Care plans top / empty state | A, C, D | new-plan | |
| Plans: search · status filter · no-results reset | Care plans | A, C, D | plans-filter | |
| Plans: card → plan page | Care plans | A, C, D | care-plans / plan-overview | |
| Plan page: stats, goals, sessions, patient | Plan | A, C, D | plan-overview | |
| Plan page: «أضف جلسة» → dialog | Plan | A, C, D | care-plans | |
| Plan page: «عدّل الخطة» → sheet | Plan | A, C, D | edit-plan | |
| Plan page: «وقّف الخطة» → alert · «رجّع الخطة» | Plan (⋯ below 1024) | A, C, D | pause-plan | toggles back |
| Practitioners: row / ⋯ «افتح الملف» → profile sheet | Practitioners | A, C | practitioner-profile | |
| Profile sheet: «وزّع له زيارة» (→ Daily dispatch) · «عدّل البيانات» · «رجّع الاستقبال» | Practitioners sheet | A, C | practitioner-profile | edit / resume = edit-practitioner / pause-practitioner |
| «أضف ممارس» → form → «أضف الممارس» | Practitioners | A, C | practitioners | |
| Row ⋯ «عدّل البيانات» → form → «احفظ التعديل» | Practitioners | A, C | edit-practitioner | |
| Row ⋯ «وقّف الاستقبال» → alert · «رجّع الاستقبال» | Practitioners | A, C | pause-practitioner | toggles back |
| Row ⋯ «شوف الجدول» → Schedule › staff | Practitioners | A only (staff-schedules); off for app-only staff | practitioner-schedule | |
| Search · role filter · chips | Practitioners | A, C | practitioners-filter | |
| Licence check badge / decision | Practitioners | A, C | practitioners | the decision comes from the authority (no button) |
| Vehicles: «أضف مركبة» → sheet | Vehicles | A, C | vehicle-add | |
| Vehicles: search · status · type · service filters · chips | Vehicles | A, C | vehicles-filter | service filter hidden below 1024 |
| Vehicles: stat cards | Vehicles | A, C | none | read-only numbers |
| Vehicles: row / «افتح المركبة» → vehicle page | Vehicles | A, C | vehicle-page / dispatch-vehicles | |
| Row ⋯ «عدّل البيانات» | Vehicles | A, C | vehicle-edit | same sheet as the vehicle page |
| Row ⋯ «فحص العدة» | Vehicles | A, C | vehicle-kit-check | same dialog |
| Row ⋯ «وقّفها عن الخدمة» → dialog (until, reason, today's visits) · «رجّعها للخدمة» | Vehicles (+ vehicle page ⋯ below 1024, maintenance alert) | A, C | vehicle-service | on HC-05, toggles back |
| Vehicle page: header, crew, route, map, kits, details | Vehicle | A, C, F (own vehicle today) | vehicle-page | |
| Vehicle page: «فحص العدة» → dialog | Vehicle | A, C, F (own) | vehicle-kit-check | |
| Vehicle page: «عدّل البيانات» → sheet | Vehicle | A, C | vehicle-edit | |
| Vehicle page: «رتّب الجولة» → reorder dialog → «احفظ الترتيب» | Vehicle (also ⋯ below 1024) | A, C | vehicle-reorder | |
| Vehicle page: note row «انقلها لـ HC-01» / «غيّر المركبة» | Vehicle (gap) | A, C | vehicle-change | same Change vehicle dialog |
| Vehicle page: route stop → visit page; coverage badge popover | Vehicle | A, C | track-visit / vehicle-change | |
| «closing down» alert | every Home care tab | A, C, D | none | a state message; creates are explained by each tour |

Before: 10 tours. After: 36.
