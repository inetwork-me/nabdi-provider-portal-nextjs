# Services: every flow and its tour (V1.4)

Roles from `roles.js`: edit-service = admin full, coordinator `home-services` (adds / edits home services only; row
rights `rights.edit`), doctor and accountant «يشوف بس» (read); hide-service = admin, coordinator (home rows only:
`rights.toggle`). Read roles see every tab with the write buttons disabled («ما عندك صلاحية لهالإجراء.»).

| Flow | Page / where | Roles | Tour | Notes |
|---|---|---|---|---|
| Stat cards (total, visible, waiting, declined) | /services | everyone with services | find-service | Waiting / Declined open Pending review |
| Search services | /services filter bar | everyone | find-service | |
| Filter by category / visit type | /services filter bar | everyone | find-service | |
| Filter chips / «مسح الكل» / «مسح الفلاتر» | /services filter bar | everyone | find-service | read step; chips remove one filter |
| Pager | /services table foot | everyone | none | 33 services, 9 a page: plain paging, nothing to learn |
| Open a service (row) | /services | everyone | service-detail | also row ⋯ «افتح التفاصيل» |
| Visible switch off (hide) / on (show) | /services row | admin, coordinator | hide-service (core) | |
| Row ⋯ «عدّل السعر» | /services | admin, coordinator (home rows) | edit-service (core) | full access step |
| Row ⋯ «اخفِ الخدمة» / «رجّعها للمرضى» | /services | admin, coordinator | none | same Hide alert as hide-service (core) |
| Row ⋯ «شوف السجل» | /services | everyone | service-row-menu | |
| «أضف خدمة» (clinic service) | page top | admin, coordinator (home only) | edit-service (core) | |
| «أضف خدمة» home visit + «العدة المطلوبة» + «الفروع» | page top | admin, coordinator | add-home-service | admin has several branches: «الفروع» starts empty, so the tour picks one |
| «صدّر القائمة» | /services page top | everyone | export-lists | |
| Service page: stats, price breakdown, when bookable, recent changes | /services/:id | everyone | service-detail | |
| Service page «السجل كامل» | /services/:id | everyone | service-detail | |
| Service page «عدّل الخدمة» (edit price) | /services/:id | admin, coordinator (home) | detail-edit-price | over 15 % asks a reason → «أرسل للمراجعة» |
| Service page «اخفِ الخدمة» / «رجّعها للمرضى» | /services/:id | admin, coordinator (home) | detail-hide | |
| Pending: read a request card (timeline, change) | /services/pending | everyone | withdraw-request, edit-request | |
| Withdraw a request («اسحب الطلب») | pending card | admin, coordinator (home) | withdraw-request | price requests: same button |
| Edit a waiting new service («عدّل الطلب») | pending card | admin, coordinator (home) | edit-request | |
| Edit a waiting price request («عدّل الطلب») | pending card | admin | none | opens the same Edit price dialog as edit-service / detail-edit-price |
| Declined: «عدّل وأرسل من جديد» | pending card | admin, coordinator (home) | resend-declined | seed's declined service is a clinic one: coordinator sees the step explained |
| Declined: «احذفها» | pending card | admin, coordinator (home) | delete-declined | same |
| Change log: filter result / period, search | /services/log | everyone | change-log | |
| Change log: row → service | /services/log | everyone | change-log | deleted services have no link |
| Change log: service chip (?service=) | /services/log | everyone | service-row-menu | |
| «صدّر السجل» | /services/log page top | everyone | export-lists | |
| Tabs «خدماتي» · «بانتظار المراجعة» · «سجل التغييرات» | page top | everyone | edit-service (core), hide-service (core), withdraw-request, export-lists | |
| Settings › Clinics «خدمات العيادة» (?clinic= chip) | /services?clinic= | admin | none | reached from Settings (settings module) |

Before: 2 tours. After: 14.
