# v1.2 map · Home care vehicles + visit coverage

Read-only map for v1.2 (brief `../CODE_CHAT_PROVIDER_PORTAL_V1_2_VEHICLES.md`, log `../docs/DESIGN_LOG.md` «v1.2 Home care vehicles»).
**Figma wins** over the brief and this map. Where this map says **DECIDE**, the lead settles it in the plumbing step.

Sources read:
- The brief (all of it), the log from «v1.2 Home care vehicles» to the end, `WAVE4_MAP.md`, `TOURS.md`, `GITHUB_PAGES.md`.
- **Figma.** Every AR and EN node in brief §7. Text was read with a read-only plugin dump of the visible text layers, so the copy below is exact (U+200E/U+200F stripped).
  - File B: Home care page 2003:4 and Services page 2003:3.
  - File A: Dashboard 5:3.
  - File C: Notifications 2002:4.
  - DS: Plate 151:725.
- **Code at `ac13742`**, plus the main chat's uncommitted plumbing (`lib/domain/plate.js`, `lib/domain/coverage.js`, `components/nabdi/plate.jsx`, `tests/unit/v12-coverage.test.js`, `ds-showcase/h-v12.jsx`). Files read:
  - server and domain: `lib/server/homecare.js`, `homecare-actions.js`, `actions.js`, `store.js`, `lib/domain/{homecare,roles,tours,notifications,prefs,help}.js`, `tour-flows/home-care.js`;
  - pages and components: `components/portal/pages/routes.js`, `home-care/**`, `services/overlays.jsx`, `map-placeholder.jsx`, `tours/quick-tour-menu.jsx`;
  - messages and seed: `i18n/request.js`, `messages/ar/**`, `data/seed/{practitioners,visits,services,patients,districts,permissions}.json`, `scripts/seed/homecare.mjs`;
  - tests and build: `tests/unit/{homecare,tours-logic,finance}.test.js`, `scripts/build-pages.mjs`, `lib/static/browser-store.js`.

Conventions:
- AR «…» / EN "…".
- `B:` = file B node, `A:` = file A, `C:` = file C.
- Demo today = Sun 4 Rajab 1448 = 2026-12-13, clock 10:40.

---

## 0. Decisions for the lead (DECIDE)

| # | Issue | Recommendation |
|---|---|---|
| D1 | **NB-HV-4826 already exists.** The seed uses 4826 for a CP-0108 plan session (2026-12-14, Mona, wound). `tests/unit/homecare.test.js:121` expects the upcoming plan visits to be 4826–4859 and the next number to be 4860. Figma, the tours and Playwright need **4826 = Abeer Al-Qarni, IV drip today**. | In `scripts/seed/homecare.mjs`, shift the generated plan sessions up by one (4827–4860), add Abeer as 4826, and update the homecare test (next = 4861). |
| D2 | **Done visits today show a coverage badge in Figma.** Visits row 4819 «خلصت» + «مغطّاة», and HC-01 route stop 1 (Salma, done) «مغطّاة». Only the past rows (4811, 3 Rajab) and the cancelled row (4809) have no badge. `coverageOf` returns `null` for every closed visit. | Today's done visits keep the coverage they finished with (covered unless flagged). Return `null` only for other dates and for cancelled / not-home visits. |
| D3 | **Figma's vehicle loads disagree with the seed and with Figma's own practitioner loads.**<br>• Figma: HC-02 «1 من 8» (only 4821), HC-03 «1 من 6» (4820), HC-01 «3 من 6» (Salma, Faisal Al-Harbi, Nouf), HC-04 «2 من 6» (4822, 4826).<br>• Seed: Nawaf has 4 visits today (4815, 4821, 4814, 4813), and Figma's Practitioners table also says «4 من 6».<br>• Stats «4 من 7 زيارات عليها مركبة» only add up with exactly those 7 visits. | Keep the rule «a visit takes its practitioner's vehicle by default». Seed `vehicleCode` on **every** assigned or closed visit today of a crew member, and compute every count (Wave 4 D3 precedent). The numbers will then differ from Figma; list them in the report.<br>Alternative: put `vehicleCode` only on the 7 drawn visits, which leaves 6 assigned visits with «بدون مركبة» and inflates the gaps stat. |
| D4 | **HC-01's drawn route doesn't exist in the seed.**<br>• Figma: Salma 8:00 (4819 ✓) → **Faisal Al-Harbi 10:30, wound dressing, Badr** (seed 4818 is 12:30, *nursing*, assigned) → **Nouf Al-Otaibi 4:00 PM, IV drip, Al Naseem** (no such patient; the seed has Nouf Al-Qahtani p-212032).<br>• Mona's sheet also shows «فيصل الحربي · بدر · 10:30 ص · جاية». | Change 4818 to 10:30 + `svc-hhc-wound` (Mona already does wounds). Add patient «نوف العتيبي / Nouf Al-Otaibi» (district `naseem`) and a 16:00 IV visit on HC-01. Run the finance and wave tests after: the held / prepaid counts in `finance.test.js:134`, `wave5-*`, `wave7-plumbing.test.js:110` (held count 4, prepaid 180) change unless the new visits are seeded with no held money (e.g. `payment: 'clinic'`, unpaid). |
| D5 | **HC-05's chips** «أكسجين» / Oxygen and «نقل مريض» / Transfer are not catalogue services. The notification «زيارة نقل يوم 5 رجب» refers to a transfer visit that doesn't exist. | Add `vehicles[].extraServices: ['oxygen','transfer']` (labels `homeCare.vehicles.extraServices.*`, chips only, never in coverage). Seed the `vehicle-out-of-service` notification with `data: { day: '5 Rajab' }` as text data, with no visit row. |
| D6 | **Sample kit and cooler.** HC-04 shows ONE kit row, «عدة سحب العينات وثلاجة 2–8 °م» / "Sample kit and 2–8 °C cooler" (contents «أنابيب · إبر · ملصقات · ثلاجة صغيرة»). The Add sheet lists «عدة سحب العينات» and «ثلاجة عينات 2–8 °م» separately. | Keep 2 kit ids in data (the brief). On the vehicle detail and in the kit-check dialog, merge `sample-kit` + `sample-cooler` into one row when the vehicle has both (`kits.json` row `pairs: 'sample-kit+sample-cooler'`, or a domain helper `kitRows(vehicle)`). |
| D7 | **Kit short names.** Figma uses three name lengths:<br>• full name: kit list, sheet;<br>• short: «عدة المحلول» / "IV kit", «عدة التمريض», «عدة العلاج الطبيعي», «عدة العينات والمبرّد»;<br>• in suggestions, EN: "has the nursing bag", "has the physio kit", "has the sample kit and cooler". | `kits.json` rows get `name {ar,en}` + `short {ar,en}`. The sample pair's short = «عدة العينات والمبرّد» / "sample kit and cooler". Missing badge `what` = short. |
| D8 | **Permissions.** The brief names `vehicles.view / manage / kitCheck / reorder` and `visits.changeVehicle`. The code keys permissions by **flow** (`roles.js FLOWS`), and **tours are keyed by flow** (`tours.js`: `flow: t.key`, `tourAccess → access(role, flow)`). Settings › Permissions has no drawn vehicle row. | Add 3 flows, ids 33–35 = tour ids:<br>• 33 `vehicle-add` (manage: add, edit, out of service, back in service), roles admin, coordinator;<br>• 34 `vehicle-change` (change vehicle + reorder), admin, coordinator;<br>• 35 `vehicle-kit-check`, admin, coordinator, `partial: { field: 'own' }`.<br>`vehicles.view` = any access to 35. Matrix: fold 33 + 34 into the existing `dispatch` row and 35 into `visit-status` (no new row, since Figma C draws none). If the lead wants the brief's new row, copy is needed: «المركبات» / "Vehicles". Update `tours-logic.test.js:211` (33 → 36 tours, ids 0–35). |
| D9 | **Field user and the Vehicles tab.** The field frames (B 2070:15003) open `/home-care/vehicles/HC-01` with no tabs row. Today `homeCareTabsFor` gives a field user only `visits`. | Field: `/home-care/vehicles` redirects to their own vehicle today (`vehicleOfPractitioner`), or to Visits when they have none. Any other code → `notFound()`. Add the «مركبة اليوم» link on their own visit detail (the vehicle card) as the entry. Field is not given the tab in the tabs row. |
| D10 | **The ambulance driver has no drawn fields.** There is only the hint «لو إسعاف، نطلب اسم السائق وجواله». | With type = ambulance, show 2 DS Inputs below Type, using the Practitioner form's mobile pattern (`MOBILE_RE`). Copy (not in Figma): «اسم السائق» / "Driver name", «جوال السائق» / "Driver mobile". Store `driver: { name, mobileMasked }` via `maskMobile`, and also a practitioners row `type: 'driver'` (brief §5). |
| D11 | **Notification settings rows** (event × channel) are not drawn. | Add the group `homeCare` events `vehicleKitMissing`, `vehicleOutOfService`, `vehicleDocDue`. Labels = the notification titles (§2.10). Defaults portal on, sms off, whatsapp off, email off. |

---

## 1. Node → file → keys → API, per builder

Namespaces: a new part file **`messages/<l>/homeCare/vehicles.json`**. Add `'vehicles'` to `PARTS.homeCare` in `src/i18n/request.js`; builder A owns it. Shared keys go in `messages/<l>/homeCare.json` (main chat): `tabs.vehicles`, `vehicle.*`, `coverage.*`, `kits.*`, the vehicle `toasts.*`, `errors.*`.

### 1.A Builder A · Vehicles tab, detail, field view, overlays, states (§7.1–7.3)
New folder `src/components/portal/home-care/vehicles/`, routes `src/app/[locale]/(app)/home-care/vehicles/page.jsx` + `vehicles/[code]/page.jsx`.

| Figma AR → EN | Create / patch | Keys (proposed) | Data / API |
|---|---|---|---|
| List 1440 B 2068:12687 → 2073:15687 | `vehicles/vehicles-view.jsx` (stats row, filters, table) + `vehicles/page.jsx` | `homeCare.vehicles.stats.*`, `.filters.*`, `.cols.*`, `.load`, `.summary.*`, `.caption` | read `vehiclesPage(s, { q, status, type, serviceId })` |
| List 768 2068:13701 → 2073:16814 | same view, `md` cards (2 cols, last odd card full width); service filter hidden < lg; card button «افتح المركبة» | `.card.open` | — |
| Row ⋯ menu 2066:13422 → 2073:22711 | `vehicles/vehicle-row-menu.jsx` | `.menu.{open,edit,kitCheck,outOfService}` | opens overlays |
| Coverage popover 2066:13542 → 2073:22784 | **`home-care/shared/coverage-popover.jsx`** (shared; B uses it on Visits too) | `homeCare.coverage.popover.*`, `homeCare.coverage.checks.*` | data from the visit's `coverage` (+ `fix` hint) |
| Loading 2071:15407 · Empty 2071:15922 → 2073:21238 · Error 2071:16275 → 2073:21844 | `vehicles/states.jsx` + `vehicles/loading.jsx` / `error.jsx` (follow `home-care/states/route-states.jsx`) | `.empty.{title,body,action}`, `.error.{title,body}` (Try again / Contact support = existing common keys) | — |
| Detail HC-01 1440 2070:13473 → 2073:17727, 768 2070:14013 → 2073:18514, HC-04 1440 2070:14500 → 2073:19167 | `vehicles/vehicle-detail-view.jsx`: header card, coverage note, route card, map card, kits card, details card. **Order:** at 1440 the main column (route, map) comes first in reading order, then the side column; at 768 the cards stack: route, map, kits, info | `homeCare.vehicles.detail.*` | read `vehicleDetail(s, code)` |
| Tablet ⋯ menu 2072:16156 → 2073:23474 | in detail view (PageActions ⋯) | `.detail.menu.{edit,reorder,outOfService}` | — |
| Field view (Mona) 768 2070:15003 → 2073:19928 | same detail view, `mode: 'field'` from the server (no ⋯, no reorder, no note action, no doc warning, own Info, own route note) | `.detail.field.{info,routeNote}` | `vehicleDetail` returns `rights` |
| Sheet Add vehicle 2071:14775 → 2073:22961 | `vehicles/vehicle-sheet.jsx` (560 wide, Sheet; < md = Bottom Sheet), `vehicles/plate-input.jsx` | `.sheet.*` | `add-vehicle` |
| Sheet Edit vehicle 2071:15176 → 2073:23184 | same sheet, `mode='edit'` | `.sheet.editTitle`, `.sheet.save` | `edit-vehicle` |
| Dialog Kit check 2066:12840 → 2073:22449 | `vehicles/kit-check-dialog.jsx` | `.kitCheck.*` | `kit-check` `{ result: 'ok' }` |
| Kit check · flagged 2066:12981 → 2073:22532 | same dialog, flagged state | `.kitCheck.flagged.*` | `kit-check` `{ result: 'flag', missing:[kitId], note }` |
| Dialog Out of service 2066:13133 → 2073:22626 | `vehicles/out-of-service-dialog.jsx` | `.oos.*` | `out-of-service` (+ `check: true` preview of the moves) |
| Dialog Reorder route 2072:15881 → 2073:23402 | `vehicles/reorder-dialog.jsx` (keyboard DnD: ↑/↓ on a focused handle, 44 px handles < md) | `.reorder.*` | `reorder-route` (+ `check: true` → who gets notified) |
| Toasts kit ok 2066:13649 → 2073:22844 · flagged 13677 → 22870 · oos 13699 → 22897 · added 13721 → 22913 · saved 13743 → 22929 · reordered 2072:16256 → 2073:22945 | `notify.success` in each overlay | `homeCare.toasts.vehicle{KitOk,KitFlagged,OutOfService,Added,Saved,Reordered}` (+ `Desc`) | action response `toast` |

Page actions (routes.js): `/home-care/vehicles` primary «أضف مركبة» (icon `add`, flow `vehicle-add`, `create: 'home-care'`). At 768 this is an **icon-only** 36 px button (Figma `Icon/add`), so it needs an aria-label. `/home-care/vehicles/:code` primary «فحص العدة» (icon `task`, flow `vehicle-kit-check`, need `write`) + secondary «عدّل البيانات» (`vehicle-add`). At 768: icon-only `task` + ⋯ (`more`). Field: icon-only `task` only.

### 1.B Builder B · Home care patches (§7.4–7.8)

| Figma AR → EN | Patch file | Keys | Data / API |
|---|---|---|---|
| Dispatch 1440 B 2025:54 → 2037:5402, 768 2025:1151 → 2037:6738: stat swap | `dispatch/dispatch-view.jsx` | `homeCare.dispatch.stats.{gaps,gapsSub,gapsNone}` (replace use of `onTheWay*`; keep the keys for the closing-down frame) | `homeCareToday` + `kpis.gaps { total, missing, late }`; click → `/home-care/visits?coverage=gaps` |
| Suggestions + vehicle + kit line | `dispatch-view.jsx` | `homeCare.dispatch.awaiting.{nearestWithVehicle,metaKit}` | `suggestion.vehicle { code, kitShort }` |
| New card «المركبات اليوم» | **new** `dispatch/vehicles-today-card.jsx` (side column 1440; after Practitioners at 768) | `homeCare.dispatch.vehicles.*` | `homeCareToday().vehicles[]` |
| Map: vehicle pins + legend «مركبة» | `map-placeholder.jsx` (main chat or B): new kind `vehicle` (**rounded-md square**, `bg-primary`, `car`, label = code) | `PIN_KINDS.vehicle.label` «مركبة» / "Vehicle" | `map.pins` kind `vehicle` replaces practitioner car pins; legend `['awaiting','late','practitioner','vehicle']` (drawn order AR: مركبة · ممارس · متأخر · بانتظار التوزيع) |
| Visits 1440 2026:1105 → 2037:7737, 768 2026:1942 → 2037:8683 | `visits/visits-view.jsx`, `visits/params.js` | `homeCare.visits.cols.vehicle`, `.vehicleAll`, `.coverageAll`, `.coverageFilter.*` | `visitsPage(s, { vehicle, coverage })` + `facets.vehicles`, `row.vehicleCode`, `row.coverage` |
| Visit row menu 2033:5244 → 2037:17999 | `visits/visit-row-menu.jsx` («غيّر المركبة» after «بدّل الممارس», icon `car`) | `homeCare.visits.menu.changeVehicle` | opens Change vehicle |
| Visit detail 4821 2027:2910 / 3486 → 2037:12389 / 13155: «المركبة» card | **new** `visit/vehicle-card.jsx`; place in `visit/detail-view.jsx` (main column after Timeline at 1440; after the Practitioner card at 768) | `homeCare.detail.vehicle.*` | `visitDetail().vehicle` |
| Send card Info (Q6) | `visit/detail-view.jsx` | `homeCare.detail.send.vehicleNote` | — |
| Tracking line (patient message, after `startedAt`) | `send-tracking-link` action + outbox template | `homeCare.channels…` / outbox `data.vehicle { type, plate }` only when `vehicleDays.startedAt` ≤ now | `send-tracking-link` |
| Assign 2031:4365 → 2037:17300 | `dispatch/assign-dialog.jsx` (options «· HC-0x», vehicle Select, live coverage line) | `homeCare.dialogs.assign.{suggestVehicle,vehicle,vehicleOption,coverageLine}` | `assign` `check:true` → candidates + `vehicles[]` + `coverage`; submit `{ id, practitionerId, vehicleCode }` |
| Auto-assign 2031:4512 → 2037:17383 | `dispatch/auto-assign-dialog.jsx` | `homeCare.dialogs.auto.{descVehicles,row}` | `auto-assign` plan rows `+ vehicleCode` |
| **Change vehicle (new)** 2079:19237 → 2083:19609 + toast 2079:19320 → 2083:19714 | **new** `home-care/shared/change-vehicle-dialog.jsx` (shared: Visits menu, visit detail card, coverage popover, vehicle detail note). Radio rows = DS Radio; disabled rows with a reason | `homeCare.dialogs.changeVehicle.*`, `homeCare.toasts.vehicleChanged{,Desc}` | `change-vehicle` (`check:true` → `vehicleCandidates`) |
| Practitioners 1440 2026:3712 → 2037:10965, 768 2026:4308 → 2037:11771 | `practitioners/practitioners-view.jsx` | `homeCare.practitioners.cols.vehicle` | `practitionersFor` row `vehicleCode` |
| Practitioner sheet 2033:4413 → 2037:17677 | `practitioners/overlays.jsx` | `homeCare.dialogs.pracSheet.vehicleToday` | `practitionerSheet` `vehicle { code, type }` |
| Drivers (Q3) | practitioners list: type «سائق» / Driver, no load, no visits; excluded from candidates | `homeCare.profession.driver` | `practitioners[].type` |
| Care plan detail 2028:3478 / 4166 → 2037:13779 / 14629 | `home-care/shared/session-row.jsx` (date line ends «· HC-03») | none (code appended) | `planDetail` sessions `vehicleCode` from the session's visit |

### 1.C Builder C · Services, Dashboard, Notifications, tours (§7.9, §7.10, §10)

| Figma AR → EN | Patch file | Keys | Data / API |
|---|---|---|---|
| Add service sheet B 2021:3127 → 2023:12377: «العدة المطلوبة» Multi-select under «نوع الزيارة», only when the visit type is `home` | `services/overlays.jsx` `AddServiceSheet` (DS `multi-select.jsx`) | `services.dialogs.add.{kits,kitsHint,kitsPlaceholder}` | `services/add`, `edit-pending`: body `kitIds[]` (validate against `KIT_IDS`, home only). **There is no live edit-service sheet:** live services only have `EditPriceDialog`. «Also on the edit-service sheet» = the `edit` / `resend` modes of the same sheet. |
| Home service detail 1440 B 2079:27502 → 2083:29797, 768 2079:27893 → 2083:30188 | `services/detail-view.jsx`: KV «العدة المطلوبة» in Service details; «مين يزور ومتى» lists practitioners (with shift) for home services; log line kind `kits` | `services.detail.details.kits`, `services.detail.availability.homeTitle`, `services.log.change.kits` | `serviceDetail(s,id)` + `kits[]`, `practitioners[]` for `visitType==='home'`; `serviceLog` row `{ kind:'kits', kitIds }` |
| Dashboard Home care card, vehicles line: admin AR 56:5796 (line 105:11663) / 56:6644 → EN 61:6860 (107:11657) / 61:8188; coordinator 89:10150 (105:11677) / 89:10952 → 92:35764 (107:11671) / 92:36508; phone 89:11653 (105:11691) → 92:37209 (107:11685) | `components/portal/dashboard/home-care-card.jsx` (row under the late strip, icon `car`, whole line links to `/home-care`); keep the row's cards equal height | `dashboard.homeCare.vehicles.{out,gaps}` | `homeCareToday().kpis.vehiclesOut / vehiclesTotal / gaps.total` |
| Notifications All AR C 2026:5575 / 2026:6204 → EN 2031:22097 / 2031:22899; rows AR 2058:19647 / 19666 / 19683 → EN 2059:19667 / 19686 / 19703 | `lib/domain/notifications.js` KINDS + `hrefOf`; `notifications/row-text.js` | `notifications.kinds.{vehicleKitMissing,vehicleOutOfService,vehicleDocDue}`, `notifications.rows.<same>.{title,meta,action}` | seed 3 rows **read** (unread stays 5) |
| Notification settings | `lib/domain/prefs.js` (PREF_GROUPS homeCare + DEFAULT_PREFS), `settings/prefs/prefs-view.jsx` (rows come from the groups) | `settings.prefs.events.vehicle*` (D11) | existing prefs action |
| Tours 33–35 | `lib/domain/tour-flows/home-care.js`, `messages/<l>/tours/home-care.json` | `tours.vehicle-add.*`, `tours.vehicle-change.*`, `tours.vehicle-kit-check.*` | §4.5 |
| Quick-tour menu + Help › guided tours | no code change needed **if** the 3 tours have `module: 'home-care'` and `pages` (`sectionTours` + `toursFor` read the registry). Help tour card: `help.js helpPage().tourCard` reads `TOURS` (check that group counts aren't hard-coded) | — | — |

---

## 2. Copy (word for word; Figma)

Latin codes, plates, times, prices: LTR. **Isolate a leading Latin code** (`<bdi>`) in every AR string that starts with HC-0x / NB-HV-….

### 2.1 Tabs, page actions, statuses, types, coverage badges
| Key | AR | EN |
|---|---|---|
| tabs.vehicles | المركبات | Vehicles |
| actions.addVehicle | أضف مركبة | Add vehicle |
| actions.kitCheck | فحص العدة | Kit check |
| actions.editVehicle | عدّل البيانات | Edit details |
| actions.reorder | رتّب الجولة | Reorder route |
| actions.changeVehicle | غيّر المركبة | Change vehicle |
| vehicle.type.car / equipped / ambulance | سيارة / سيارة مجهزة / إسعاف | Car / Equipped car / Ambulance |
| vehicle.status.route | في جولة | On a route |
| vehicle.status.visit | عند زيارة | At a visit |
| vehicle.status.base *(not drawn, brief)* | بالمقر | At the base |
| vehicle.status.off *(not drawn, brief)* | مو طالعة اليوم | Off today |
| vehicle.status.maintenance (list, detail) | في الصيانة لين {date} | Maintenance until {date} |
| vehicle.status.maintenanceShort (dispatch card) | في الصيانة | Maintenance |
| coverage.covered | مغطّاة | Covered |
| coverage.missing | ناقصها: {what} | Missing: {what} |
| coverage.late | بتتأخر ~{n} د | Late by ~{n} min |
| coverage.none | بدون مركبة | No vehicle |
| summary.covered (list) | كل زياراتها مغطّاة | All visits covered |
| summary.missing | زيارة ناقصها شي | 1 visit missing something |
| summary.late | بتتأخر ~{n} د | Late by ~{n} min |
| summary.empty | ما عليها زيارات | No visits |
| services chips | تمريض · جروح · محلول · عينات · علاج طبيعي · أكسجين · نقل مريض | Nursing · Wounds · IV · Samples · Physio · Oxygen · Transfer |

Use plural forms for `summary.missing` (Figma only draws n = 1). AR: «{n, plural, one {زيارة ناقصها شي} two {زيارتين ناقصها شي} other {# زيارات ناقصها شي}}».

### 2.2 Kits (`homeCare.kits.<id>`)
| id | name AR | name EN | short AR | short EN | contents AR / EN |
|---|---|---|---|---|---|
| nursing-bag | شنطة التمريض | Nursing bag | عدة التمريض | nursing bag | جهاز ضغط · جهاز سكر · قفازات · كمامات / BP monitor · glucometer · gloves · masks |
| wound-kit | عدة الجروح | Wound kit | عدة الجروح | wound kit | شاش · ضمادات · محلول ملحي · مقص معقّم / Gauze · dressings · saline · sterile scissors |
| iv-kit | عدة المحلول الوريدي وحامل المحلول | IV kit and drip stand | عدة المحلول | IV kit | كانيولا · أنابيب · 4 محاليل 500 مل · حامل / Cannulas · lines · 4 × 500 ml bags · stand |
| sample-kit | عدة سحب العينات | Sample kit | — | — | أنابيب · إبر · ملصقات / tubes · needles · labels |
| sample-cooler | ثلاجة عينات 2–8 °م | Sample cooler 2–8 °C | — | — | — |
| sample pair (D6) | عدة سحب العينات وثلاجة 2–8 °م | Sample kit and 2–8 °C cooler | عدة العينات والمبرّد | sample kit and cooler | أنابيب · إبر · ملصقات · ثلاجة صغيرة / Tubes · needles · labels · small cooler |
| physio-kit | عدة العلاج الطبيعي المتنقلة | Portable physio kit | عدة العلاج الطبيعي | physio kit | — |
| stretcher / oxygen / aed (seed) | نقالة / أسطوانة أكسجين / جهاز الصدمات AED | Stretcher / Oxygen cylinder / AED | | | |

EN contents capitalisation follows Figma: "BP monitor…" lower-case first word on nursing; "Gauze…", "Cannulas…", "Tubes…" upper-case.

### 2.3 Vehicles list (B 2068:12687 / 2073:15687)
| Key | AR | EN |
|---|---|---|
| stats.out / outSub | المركبات الطالعة · {n} · من {total} · {code} في الصيانة | Vehicles out · {n} · of {total} · {code} in maintenance |
| stats.covered / coveredSub | زيارات مغطّاة · {n} · من {total} زيارات عليها مركبة | Visits covered · {n} · of {total} visits with a vehicle |
| stats.attention / attentionSub | فيها ملاحظة · {n} · {late} بتتأخر · {missing} ناقصها عدة | Need attention · {n} · {late} late · {missing} missing a kit |
| stats.docs / docsSub | وثائق تنتهي قريب · {n} · أقربها {doc} {code} · {date} (e.g. «أقربها فحص HC-02 · 20 رجب») | Documents due soon · {n} · Nearest: {code} {doc} · {date} ("Nearest: HC-02 inspection · 20 Rajab") |
| doc names | فحص / التأمين / الاستمارة (short, stat) | inspection / insurance / registration |
| filters.search | دوّر برقم المركبة أو اللوحة | Search by vehicle or plate |
| filters.status / type / service | كل الحالات / كل الأنواع / كل الخدمات | All statuses / All types / All services |
| cols | المركبة · الحالة · طاقم اليوم · الخدمات · زيارات اليوم · التغطية | Vehicle · Status · Crew today · Services · Today’s load · Coverage |
| load | {n} من {max} زيارات | {n} of {max} visits |
| crew on leave | {name} إجازة | {name} on leave |
| crew none | ما فيه طاقم اليوم | No crew today |
| crew pair (list) | ماجد السبيعي · ريما الحارثي | Majed Al-Subaie · Rima Al-Harthi |
| caption | يعرض {n} من {total} مركبات · فرع {branch} | Showing {n} of {total} vehicles · {branch} branch |
| card.open (768) | افتح المركبة | Open vehicle |
| menu | افتح المركبة · عدّل البيانات · فحص العدة · وقّفها عن الخدمة | Open vehicle · Edit details · Kit check · Take out of service |
| empty | لسه ما أضفت مركبات · أضف السيارات والإسعاف اللي تطلع للزيارات، ووش فيها من عدة، عشان نتأكد إن كل زيارة مغطّاة قبل موعدها. · أضف أول مركبة | No vehicles yet · Add the cars and ambulances that go out to visits and the kits on board, so we can check every visit is covered before it’s due. · Add your first vehicle |
| error | ما قدرنا نجيب المركبات · صار خلل بالاتصال. الزيارات ماشية زي ما هي، والممارسين يشوفون مركباتهم في تطبيقهم. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. · كلّم الدعم · جرّب مرة ثانية | We couldn’t load the vehicles · A connection problem. Visits carry on as planned and practitioners see their vehicles in their app. Try again; if it keeps happening, contact support. · Contact support · Try again |

### 2.4 Coverage popover (2066:13542 / 2073:22784) and checks (popover, visit vehicle card, Change vehicle)
| Key | AR | EN |
|---|---|---|
| title | = coverage badge text («ناقصها: عدة المحلول») | Missing: IV kit |
| desc | {visitId} · {service} · {code} | same order |
| checks.service / kit / crew / time | الخدمة / العدة / الطاقم / الوقت | Service / Kit / Crew / Time |
| service ok (popover) | {code} تغطي {serviceShort} («HC-04 تغطي المحلول الوريدي») | {code} covers {serviceShort} ("HC-04 covers IV drip") |
| service ok (visit card) | المركبة تغطي سحب العينات | The vehicle covers blood samples |
| service fail (Change vehicle) | ما تغطي المحلول الوريدي | Doesn’t cover IV drips |
| kit fail | {kitShort} ناقصة · بلّغ عنها {name} {time} | {kitShort} missing · reported by {name} at {time} |
| kit ok (visit card) | {kitShort} · آخر فحص {time} · {name} | {kitShort} · checked {time} · {name} |
| crew ok | {name} يقدر يسويها (popover) / نواف الزهراني يقدر يسحب العينات (card) | {name} can do it / Nawaf Al-Zahrani can take samples |
| time | توصل {eta} والموعد {due} | Arrives {eta}, due {due} |
| fix (Info) | {code} فيها العدة وتوصل {eta}. | {code} has the kit and arrives at {eta}. |
| actions | غيّر الممارس (Outline) · غيّر المركبة (Default) | Change practitioner · Change vehicle (primary last) |

### 2.5 Vehicle detail + field view
| Key | AR | EN |
|---|---|---|
| crumbs | الرئيسية › الرعاية المنزلية › HC-01 (768: الرئيسية › HC-01) | Home › Home care › HC-01 |
| header title | {code} · {type} | same |
| header meta | طالعة من {time} · فرع {branch} | Out since {time} · {branch} branch |
| crewTitle | طاقم اليوم | Crew today |
| crew role drives | {profession} · تسوق المركبة (f) / يسوق المركبة (m) | {profession} · drives the vehicle |
| crew on leave | {profession} · إجازة لين {date} | {profession} · on leave until {date} |
| note HC-01 (Info) | {from} ناقصها {kitShort}، و{code} تقدر تغطي زيارة {patient} {time} (توصل {eta}). + Outline «انقلها لـ {code}» | {from} is missing its {kitShort}; {code} can cover {patient} at {time} (arrives {eta}). + "Move it to {code}" |
| note HC-04 (Warning) | {kitShort} ناقصة، وزيارة {patient} {time} تحتاجها. غيّر المركبة أو كمّل العدة قبل الموعد. + Default «غيّر المركبة» | The {kitShort} is missing and {patient}’s {time} visit needs it. Change the vehicle or complete the kit before then. + "Change vehicle" |
| route.title | جولة اليوم | Today’s route |
| route.done | خلصت {time} | Done {time} |
| route.eta | توصل {time} (f) / يوصل {time} (m, «يوصل 10:40 ص» on Faisal Al-Qarni) | Arrives {time} |
| route.etaFuture | توصل تقريبًا {time} | ETA about {time} |
| route row meta | {service} · {district} (patient name only, never contacts) | same |
| route.note | لو رتّبت الجولة، نبلّغ بس المرضى اللي يتغيّر وقت وصولهم برسالة نصية وواتساب. | If you reorder the route, only patients whose arrival time changes get an SMS and WhatsApp. |
| route.noteField | ترتيب الجولة يحدده المنسّق، وأي تغيير يوصلك على تطبيق الممارس. | The coordinator sets the route order; any change reaches you in the practitioner app. |
| map.title / chip | وين المركبة الحين · من موقع جوال {name} | Where the vehicle is now · From {name}’s phone |
| map pin labels | HC-01 · «2 · فيصل الحربي» (stop no · patient) · المقر | HC-01 · "2 · Faisal Al-Harbi" · Base |
| kits.title | الخدمات والعدة | Services and kits |
| kits.last | آخر فحص {time} · {name} | Last checked {time} · {name} |
| kits.missing | ناقصة · بلّغ عنها {name} {time} | Missing · reported by {name} at {time} |
| info.title | بيانات المركبة | Vehicle details |
| info rows | النوع: {type} · {model} · الزيارات باليوم: {n} زيارات · الاستمارة تنتهي · التأمين ينتهي · الفحص الدوري | Type · Visits per day: {n} visits · Registration expires · Insurance expires · Periodic inspection |
| info.dueWarning | تأمين {code} ينتهي {date}، باقي {n} يوم. جدّده قبلها عشان ما توقف المركبة. | {code} insurance expires on {date}, in {n} days. Renew it so the vehicle doesn’t stop. |
| field.info | هذي مركبتك اليوم. تقدر تفحص العدة وتبلّغ عن أي نقص، وباقي التعديل عند المنسّق. | This is your vehicle today. You can run the kit check and report anything missing; other changes are up to the coordinator. |
| tablet menu | عدّل البيانات · رتّب الجولة · وقّفها عن الخدمة | Edit details · Reorder route · Take out of service |

Models: «تويوتا هايس 2024» / "Toyota Hiace 2024", «هيونداي ستاريا 2025» / "Hyundai Staria 2025". Store as `{ar,en}`.

### 2.6 Overlays
| Overlay | AR | EN |
|---|---|---|
| Kit check | فحص عدة {code} · {type} · {name} · {day} («الأحد 4 رجب») · علّم على اللي موجود · [kit rows + contents] · آخر فحص · {when} · {name} («أمس 7:05 ص · منى») · لو فيه شي ناقص، اضغط «فيه شي ناقص» وننبّه على الزيارات اللي تحتاجه. · فيه شي ناقص (Outline) · الشنطة كاملة (Default) | Kit check · {code} · {type} · {name} · Sun 4 Rajab · Tick what’s on board · Last check · Yesterday 7:05 AM · Mona · If something’s missing, tap «Something’s missing» and we’ll flag the visits that need it. · Something’s missing · Kit is complete |
| Kit check flagged | unticked row meta: ناقصة: ما فيه محاليل ولا كانيولا · وش الناقص؟ (Textarea, example «المحاليل والكانيولا خلصت أمس، ونحتاجها قبل 2:30 م») · Warning: زيارة وحدة اليوم تحتاج هالعدة: {patient} {time}. بنعلّمها «ناقصها: {kitShort}» لين تكمل العدة أو تغيّر المركبة. · رجوع · بلّغ عن النقص | Missing: no IV bags or cannulas · What’s missing? (example "The IV bags and cannulas ran out yesterday; we need them before 2:30 PM") · One visit today needs this kit: {patient} at {time}. We’ll mark it «Missing: {kitShort}» until the kit is complete or the vehicle changes. · Back · Report missing item |
| Out of service | توقّف {code} عن الخدمة؟ · {type} · {plateInline} · عليها زيارتين اليوم · السبب (Select: صيانة) · لين متى (Date Field «8 رجب 1448») · وش نسوي بزيارات اليوم؟ · Radio انقلها لمركبات تغطيها («فيصل القرني 10:30 ص → HC-01 · عبير القرني 2:30 م → HC-01») / خلّها عليها («تطلع «بدون مركبة» لين تغيّرها بنفسك») · لو تغيّر وقت وصول أي مريض، نبلّغه برسالة نصية وواتساب. · تراجع · وقّفها (Destructive) | Take HC-04 out of service? · Equipped car · B N D 4821 · 2 visits on it today · Until · 8 Rajab 1448 · Reason · Maintenance · What happens to today’s visits? · Move them to vehicles that cover them · Keep them on it · They show «No vehicle» until you change them yourself · If a patient’s arrival time changes, we tell them by SMS and WhatsApp. · Back · Take out of service |
| Reorder | رتّب جولة {code} · اسحب الزيارات اللي ما بدأت بالترتيب اللي تبيه · row «{patient} · {time}» + state (خلصت / الحين عنده / توصل {eta} / توصل {new} بدل {old}) · Info: نبلّغ بس اللي يتغيّر وقت وصوله برسالة نصية وواتساب: {names}. · إلغاء · احفظ الترتيب | Reorder HC-01 route · Drag the visits that haven’t started into the order you want · Done / With him now / Arrives {eta} / Arrives {new} instead of {old} · Only patients whose arrival time changes get an SMS and WhatsApp: {names}. · Cancel · Save order |
| Add vehicle sheet | أضف مركبة · تطلع في التوزيع أول ما تحفظها · النوع (hint لو إسعاف، نطلب اسم السائق وجواله) · رقم المركبة (disabled «HC-06», hint يطلع تلقائي) · اللوحة (hint الحروف بالعربي والإنجليزي يطلع تلقائي: {latin}) · الزيارات باليوم («6 زيارات») · الفرع · الخدمات اللي تغطيها (hint من الخدمات المنزلية في فرع {branch}) · العدة اللي فيها (checkbox list) · الطاقم الافتراضي (hint تقدر تغيّره ليوم واحد من صفحة المركبة) · الفحص الدوري · التأمين ينتهي · الاستمارة تنتهي · إلغاء · أضف المركبة | Add vehicle · Shows in dispatch as soon as you save · Vehicle code · Set automatically · Type · For an ambulance we ask for the driver’s name and mobile · Plate · Arabic letters; we fill in the Latin ones: X E D · Branch · Visits per day · 6 visits · Services it covers · From the Aziziyah branch home services · Kits on board · Default crew · You can change it for a single day on the vehicle page · Registration expires · Insurance expires · Periodic inspection · Cancel · Add vehicle |
| Edit vehicle sheet | عدّل {code} · {type} · فرع {branch} · … · احفظ التعديلات | Edit {code} · {type} · {branch} branch · … · Save changes |
| Change vehicle | غيّر المركبة · {visitId} · {patient} · {service} · {time} · Info: {code} فيها {kitShort} وتوصل {eta}، و{name} بتسوي الزيارة بدال {old}. · تقدر تغطيها · row «HC-01 · سيارة مجهزة · منى القحطاني» + «فيها عدة المحلول · منى تقدر تسويه · توصل 2:25 م» · ما تقدر تغطيها · «HC-04 · المركبة الحالية · تركي الدوسري» + «ما فيها عدة المحلول (بلّغ عنها تركي 7:05 ص)» · «HC-02 · سيارة · نواف الزهراني» + «ما تغطي المحلول الوريدي» · «HC-03 · سيارة · ماجد وريما» + «ما فيها عدة المحلول، وطاقمها علاج طبيعي» · «HC-05 · إسعاف» + «في الصيانة لين 8 رجب» · note: وقت {patient} ما تغيّر، فما بنرسل لها شي. {name} توصلها الزيارة على تطبيق الممارس. · إلغاء · انقلها | Change vehicle · Info: HC-01 carries the IV kit and arrives at 2:25 PM. Mona takes the visit instead of Turki. · Can cover it · Has the IV kit · Mona can do it · arrives 2:25 PM · Can’t cover it · HC-04 · Current vehicle · Turki Al-Dosari · No IV kit (Turki reported it at 7:05 AM) · HC-02 · Car · Nawaf Al-Zahrani · Doesn’t cover IV drips · HC-03 · Car · Majed and Rima · No IV kit, and its crew are physiotherapists · HC-05 · Ambulance · Maintenance until 8 Rajab · Abeer’s time stays the same, so we won’t message her. Mona gets the visit in the practitioner app. · Cancel · Move it |

Change-vehicle note when the time changes is not drawn. Propose: «وقت {patient} بيتغيّر إلى {eta}، فبنبلّغها برسالة نصية وواتساب.» / "{patient}’s time changes to {eta}, so we’ll tell her by SMS and WhatsApp."

### 2.7 Toasts (`homeCare.toasts.*`)
| Key | AR title · desc | EN title · desc |
|---|---|---|
| vehicleKitOk | انحفظ فحص العدة · {code} · الشنطة كاملة · {time} | Kit check saved · {code} · kit complete · {time} |
| vehicleKitFlagged | وصلنا بلاغ النقص · {code} · {kitShort} · نبّهنا على زيارة وحدة | Missing item reported · {code} · IV kit · 1 visit flagged |
| vehicleOutOfService | وقّفنا {code} عن الخدمة · لين {date} · انتقلت زيارتين لـ {to} | {code} is out of service · Until {date} · 2 visits moved to {to} |
| vehicleAdded | انضافت المركبة · {code} · {type} | Vehicle added · {code} · {type} |
| vehicleSaved | انحفظت التعديلات · {code} · {type} | Changes saved · {code} · {type} |
| vehicleReordered | انحفظ ترتيب الجولة · {code} · بلّغنا {name} بوقتها الجديد | Route order saved · {code} · {name} told her new time |
| vehicleChanged | نقلنا الزيارة إلى {code} · {visitId} · {patient} · مع {practitioner} | Visit moved to {code} · {visitId} · {patient} · with {practitioner} |

Plurals: «نبّهنا على {n, plural, one {زيارة وحدة} two {زيارتين} other {# زيارات}}», «انتقلت {n, plural, one {زيارة} two {زيارتين} other {# زيارات}} …». Reordered with 0 changes: propose «ما تغيّر وقت أحد، فما بلّغنا أحد» / "No arrival times changed, so nobody was told". Keep-them OOS desc: «تطلع «بدون مركبة» لين تغيّرها» (propose).

### 2.8 Dispatch, Visits, visit detail, dialogs, practitioners, plans (B)
| Where | AR | EN |
|---|---|---|
| Dispatch stat | ناقصها تغطية · {n} · {missing} ناقصها عدة · {late} بتتأخر | Coverage gaps · {n} · {missing} missing a kit · {late} running late |
| Suggestion | الأقرب: {name} · {code} · «{km} كم · فاضية من {time} · فيها {kitShort}» | Nearest: {name} · {code} · "{km} km · free from {time} · has the {kitShort}" |
| Vehicles card | المركبات اليوم · كل المركبات · row «{code} · {crew}» (AR full names; pair «ماجد وريما»; ambulance without crew «HC-05 · إسعاف») · «{n} من {max} · التالية {time}» / «… · عند {patient}» (at a visit) / «… · ناقصها {kitShort}» (amber) / «لين 8 رجب · بدون طاقم» | Vehicles today · All vehicles · "HC-01 · Mona" (EN short first names; "Majed +1"; "HC-05 · Ambulance") · "{n} of {max} · next {time}" / "… · in session" / "… · no IV kit" / "Until 8 Rajab" |
| Map legend | مركبة | Vehicle |
| Visits column | المركبة والتغطية | Vehicle & coverage |
| Visits filters | كل المركبات · كل التغطية | All vehicles · Any coverage |
| Visits empty vehicle | — | — |
| Row menu | غيّر المركبة | Change vehicle |
| Vehicle card | المركبة · {code} · {type} · {name} يسوق المركبة · طالعة من {time} · غيّر المركبة | Vehicle · {code} · {type} · {name} drives · out since {time} · Change vehicle |
| Send card Info | الرابط يوريها نوع المركبة ولوحتها بعد ما تطلع لها، عشان تعرفها لما توصل. | The link shows her the vehicle type and plate once it’s on the way, so she knows it when it arrives. |
| Assign | نقترح {name} ومركبتها {code} لأنها الأقرب للمريضة وعندها مكان من {time}. · option meta ends «· {code}» · المركبة · Select «{code} · {type} · مع {first}» · coverage line badge + «فيها {kitShort} · توصل {eta}» | We suggest {name} and her vehicle {code}: nearest to the patient and free from {time}. · Vehicle · "{code} · {type} · with {first}" · "Has the {kitShort} · arrives {eta}" |
| Auto-assign desc | نوزّع {n} زيارات تنتظر على ممارس ومركبة فيها عدة الخدمة، حسب القرب والزيارات اللي عند كل واحد. المركبة اللي ناقصها العدة ما ندخلها. · row «{name} · {code}» | We assign the {n} waiting visits to a practitioner and a vehicle that carries the service kit, by distance and each person’s load. Vehicles missing the kit are left out. · "{name} · {code}" |
| Practitioners col | مركبة اليوم (code or «—») | Vehicle today |
| 768 meta | {profession} · {branch} · {code} | same |
| Sheet row | مركبة اليوم · {code} · {type} | Vehicle today · {code} · {type} |
| Driver type | سائق | Driver |
| Plan session date | {date} · {code} | same |

The vehicle card's crew check in AR is «يسوق» (m) / «تسوق» (f); select by `sex` as in the existing `{sex, select…}` patterns.

### 2.9 Services (C)
| Key | AR | EN |
|---|---|---|
| dialogs.add.kits | العدة المطلوبة | Kit needed |
| dialogs.add.kitsHint | للزيارات المنزلية. ما نوزّع الزيارة إلا على مركبة فيها هالعدة. | For home visits. We only assign the visit to a vehicle that carries this kit. |
| detail.details.kits | العدة المطلوبة | Kit needed |
| detail.availability (home) | مين يزور ومتى (rows: name + «الأحد إلى الخميس · 7:00 ص إلى 3:00 م») | Who visits and when ("Sun to Thu · 7:00 AM to 3:00 PM") |
| log.change.kits | أضفنا العدة المطلوبة: {kits} | Kit needed added: {kits} |

### 2.10 Dashboard + Notifications (C)
| Key | AR | EN |
|---|---|---|
| dashboard.homeCare.vehicles.out | {n} من {total} مركبات طالعة | {n} of {total} vehicles out |
| dashboard.homeCare.vehicles.gaps | {n} زيارات ناقصها تغطية · شوفها في التوزيع | {n} visits not fully covered · see them in dispatch |
| notifications.rows.vehicleKitMissing | زيارة اليوم ناقصها عدة · {patient} {time} · ما فيها {kitShort} على {code} · action غيّر المركبة · icon `box` | Today’s visit is missing a kit · {patient} {time} · {code} has no {kitShort} · Change vehicle |
| notifications.rows.vehicleOutOfService | مركبة وقفت عن الخدمة وعليها زيارة · {type} {code} في الصيانة لين {until} · زيارة نقل يوم {day} تحتاج مركبة · وزّعها · icon `car` | A vehicle with a visit is out of service · {type} {code} in maintenance until {until} · a transfer visit on {day} needs a vehicle · Assign it |
| notifications.rows.vehicleDocDue | وثيقة مركبة تنتهي قريب · {doc} {code} الدوري ينتهي {date}، باقي {n} يوم · افتح المركبة · icon `document-text` | A vehicle document is due soon · {code} periodic inspection ends {date}, {n} days left · Open vehicle |
| source | الرعاية المنزلية | Home care |

Seed times: 7:06 ص, 6:30 ص, 6:00 ص (today). `hrefOf`:
- `vehicle-kit-missing` → `/home-care/visits/{visitId}?changeVehicle=1`;
- `vehicle-out-of-service` → `/home-care/visits?vehicle={code}`, or `/home-care` (Assign);
- `vehicle-doc-due` → `/home-care/vehicles/{code}`.

Flows (for `visibleTo`): kit-missing `vehicle-change`, oos `dispatch`, doc-due `vehicle-add`.

---

## 3. Routes, seed, server reads, roles, Pages

### 3.1 Routes (`components/portal/pages/routes.js`)
- MODULES['home-care'].tabs + `{ value: 'vehicles', label: 'tabs.vehicles', href: '/home-care/vehicles', flow: 'vehicle-kit-check', need: 'full' }`. This hides the tab for field users (D9).
- ROUTES + `/home-care/vehicles` (tab vehicles, primary addVehicle) and `/home-care/vehicles/:code` (crumbs code, primary kitCheck, secondary edit, ⋯ below lg).
- `lib/server/homecare.js`:
  - `HOME_CARE_TABS` and `HOME_CARE_TAB_HREF` + `vehicles`;
  - `homeCareTabsFor` + `if (can(s.role,'vehicle-kit-check')) tabs.push('vehicles')`;
  - the field redirect in the vehicles page itself.
- Page files: `vehicles/page.jsx`, `vehicles/[code]/page.jsx` (+ `loading.jsx`, reuse `error.jsx`). Also `?changeVehicle=<visitId>` on Visits and visit detail to open the dialog from notifications.

### 3.2 Seed (`scripts/seed/homecare.mjs` → `data/seed/*.json`; new `scripts/seed/vehicles.mjs` run after homecare)
| Collection | Rows |
|---|---|
| `kits.json` (new) | §2.2 rows `{ id, name{ar,en}, short{ar,en}, contents{ar,en}\|null, ambulanceOnly? }` |
| `vehicles.json` (new) | **HC-01** equipped, `{ar:'تويوتا هايس 2024',en:'Toyota Hiace 2024'}`, plate ر س ع 2307, services nursing·wound·iv, kits nursing-bag·wound-kit·iv-kit, defaultCrew [pr-mona, pr-hind], visitsPerDay 6, docs reg 15 Dhu al-Qadah 1448 · ins **28 Rajab 1448** · insp 3 Safar 1449.<br>**HC-02** car, ك ل م 5190, services sample, kits sample-kit·sample-cooler, crew [pr-nawaf], 8/day, insp **20 Rajab 1448**.<br>**HC-03** car, ح ط ص 7742, physio, physio-kit, crew [pr-majed, pr-rima], 6/day.<br>**HC-04** equipped, `{ar:'هيونداي ستاريا 2025',en:'Hyundai Staria 2025'}`, ب ن د 4821, services nursing·wound·sample·iv, kits nursing-bag·wound-kit·sample-kit·sample-cooler·iv-kit, crew [pr-turki], 6/day, reg 9 Rabi I 1449 · ins 1 Muharram 1449 · insp 20 Shawwal 1448.<br>**HC-05** ambulance, أ ه و 1180, services nursing·iv + extraServices oxygen·transfer (D5), kits nursing-bag·iv-kit·stretcher·oxygen·aed, defaultCrew [], driver `{ name, mobileMasked }` (fill), `outOfService { until: 8 Rajab, reason: 'maintenance', todayVisits: 'keep' }`.<br>Models and docs of HC-02/03/05: fill (all > 30 days away except HC-02 inspection). Dates are stored Gregorian ISO like the rest of the seed and shown Hijri (the brief's «hijriISO» = the existing date fields). |
| `vehicleDays.json` (new) | today:<br>• HC-01 crew [pr-mona], status route, startedAt 07:30, routeOrder [4819, 4818, Nouf];<br>• HC-02 [pr-nawaf] 07:40;<br>• HC-03 [pr-majed, pr-rima] visit (fill 07:50);<br>• HC-04 [pr-turki] 07:45, routeOrder [4822, 4826];<br>• HC-05 none (maintenance).<br>`location { source:'practitioner-app', practitionerId }` (pin from the practitioner's `location`). |
| `kitChecks.json` (new) | HC-01 yesterday 07:05 by u-mona all ok, and **today 07:10** by u-mona all ok (detail «آخر فحص 7:10 ص · منى»).<br>HC-02 today 07:05 Nawaf ok.<br>HC-04 today **07:05** Turki: iv-kit `missing`, note «المحاليل والكانيولا خلصت أمس، ونحتاجها قبل 2:30 م», rest ok.<br>HC-03 today (fill) ok. |
| `services.json` | `kitIds` on svc-hhc-nursing [nursing-bag], svc-hhc-wound [wound-kit], svc-hhc-iv [iv-kit], svc-hhc-sample [sample-kit, sample-cooler], svc-hhc-physio [physio-kit]. |
| `serviceLog.json` | nursing: «أضفنا العدة المطلوبة: شنطة التمريض» 4 Rajab · Sarah Al-Otaibi (`u-sarah`). |
| `practitioners.json` | add `type: 'practitioner'` to all. Add `svc-hhc-iv` to Mona, Turki, Hind. HC-05 driver row `type: 'driver'` (fill name). |
| `patients.json` | + «عبير القرني / Abeer Al-Qarni» (f, rawdah) and «نوف العتيبي / Nouf Al-Otaibi» (f, naseem). Channels only, no contacts. |
| `visits.json` | `vehicleCode` on today's visits (D3) and on CP-0112 sessions 1–6 (4777, 4781, 4788, 4795, 4820, 4828) → HC-03. Past 4811 → HC-03 (drawn).<br>New **4826** Abeer, svc-hhc-iv, 14:30, assigned, pr-turki, HC-04 (D1).<br>New Nouf 16:00 svc-hhc-iv, pr-mona, HC-01 (D4).<br>4818 → 10:30 + svc-hhc-wound (D4). |
| `notifications.json` | 3 rows, **readBy all seed users**:<br>• `vehicle-kit-missing` ref 4826 at 07:06;<br>• `vehicle-out-of-service` ref HC-05 at 06:30, data `{ until, day }`;<br>• `vehicle-doc-due` ref HC-02 at 06:00, data `{ doc:'inspection', date }`. |
| `permissions.json` | regenerate (D8). |

The Pages build copies `data/seed` as is: new collections need nothing. `SEED_VERSION` is a hash, so the deploy starts clean.

### 3.3 Server reads (`src/lib/server/homecare.js`, new section; reuse `readHomeCare`, `lookups`, `hcScope`)
| Function | Status | Returns |
|---|---|---|
| `readHomeCare()` | extend | + `vehicles, vehicleDays, kits, kitChecks` |
| `coverageCtx(s, data, date)` | new | `coverageForDate({ vehicles (scoped branches), days, kitChecks, practitioners, services, visits, districts, now, date })` |
| `visitRow(v, L)` | extend | + `vehicleCode`, `coverage` (`L.coverage?.byVisit.get(v.id)`) |
| `homeCareToday(s)` | extend | `kpis.gaps { total, missing, late }`, `kpis.vehiclesOut / vehiclesTotal`, `vehicles[]` (card rows: code, plate, type, crew slim, load { n, max }, next time, status, summary), suggestion `vehicle`, `map.pins` vehicle kind |
| `visitsPage` | extend | filters `vehicle`, `coverage` (+ `gaps` = missing ∪ late), `facets.vehicles` |
| `visitDetail` | extend | `vehicle { code, type, plate, driverName, startedAt, coverage, checks }`, `rights.changeVehicle` |
| `practitionersFor` / `practitionerSheet` | extend | `vehicleCode`, `vehicle { code, type }`, `type` |
| `planDetail` | extend | sessions `vehicleCode` |
| `vehiclesPage(s, { q, status, type, serviceId })` | **new** (guard `requireHomeCareTab(s,'vehicles')`) | `{ stats{ out, total, maintenanceCode, covered, withVehicle, attention, late, missing, docsDue, nearestDoc }, rows[], facets, caption, rights{ add } }` |
| `vehicleDetail(s, code)` | **new** | `null` (notFound / not own) or `{ vehicle, day, crew[{…, drives, onLeave}], route[{ visit, eta, coverage, locked, current }], map{ pins, sourceName }, kits[{ id, state, lastCheck }], docs[{ key, date, daysLeft, due }], note{ tone, fix } \| null, mode: 'manage'\|'field', rights{ edit, kitCheck, reorder, outOfService, changeVehicle } }` |
| `vehicleFormOptions(s)` | **new** | branches, home services of the branch, kits, practitioners (no drivers), next code |
| `serviceDetail(s, id)` (`lib/server/services.js`) | extend | `kits[]`, `visitors[]` (home) |
| `homeCareToday` → `dashboard.js` | — | dashboard reads the new kpis |

### 3.4 Actions (`src/app/api/actions/home-care/<name>/route.js`, `actionRoute(flow, …, { module: 'home-care' })`; helpers in `lib/server/homecare-actions.js` or a new `lib/server/vehicle-actions.js`)
| Action | Flow / need | Body → result |
|---|---|---|
| `add-vehicle` | `vehicle-add` full; branch must be on (`assertHomeCareOn`, refused while closing down) | `{ type, plate{letters,number}, branchId, visitsPerDay, serviceIds[], kitIds[], defaultCrew[], driver?{name,mobile}, docs{registration,insurance,inspection} }` → `{ vehicle, toast:'vehicleAdded' }`. Errors: `plateInvalid`, `plateTaken`, `driverRequired`, `serviceNotHome`, `kitUnknown`, `dateInvalid` |
| `edit-vehicle` | `vehicle-add` | `{ code, …same }` → `{ vehicle, toast:'vehicleSaved' }` |
| `kit-check` | `vehicle-kit-check` write (field: own vehicle today only, else 403 `notYours`) | `{ code, result:'ok'\|'flag', items{[kitId]:'ok'\|'missing'}, note? }` → `{ check, flagged:[visitId], toast }`. Flag → notification `vehicle-kit-missing` per affected visit |
| `out-of-service` | `vehicle-add` | `{ code, until, reason, todayVisits:'move'\|'keep', check? }` → check: `{ moves[{ visitId, to, eta }] }`; else `{ vehicle, moved[], outbox[], toast }` + notification `vehicle-out-of-service` when visits are left without a vehicle |
| `back-in-service` | `vehicle-add` | `{ code }` → `{ vehicle }` |
| `reorder-route` | `vehicle-change` | `{ code, order[visitId], check? }` → `{ changes[{visitId, from, to}] }` (`etaChanges`); 409 `lockedMoved` (`validReorder`); writes SMS + WhatsApp outbox for the changed patients only; toast `vehicleReordered` |
| `change-vehicle` | `vehicle-change` | `{ id, vehicleCode, check? }` → check: `{ candidates: vehicleCandidates(...) }`; else `{ visit, practitionerChanged, notified:boolean, toast:'vehicleChanged' }` (practitioner = `crewFor`; outbox only if ETA changed) |
| `assign` / `auto-assign` | `dispatch` (existing) | + `vehicleCode` (default = the practitioner's vehicle today; must cover the kit, else 409 `vehicleMissingKit`) |
| `send-tracking-link` | existing | outbox row `data.vehicle` only when the vehicle day `startedAt` ≤ now |
| services `add` / `edit-pending` / `resend` | existing | + `kitIds` |

Error copy keys go in `homeCare.errors.*` (main chat). Read the current `errors` block before adding.

### 3.5 Role checks
- Server: `can(s.role, 'vehicle-add')`, `can(s.role, 'vehicle-change')`, `access(s.role, 'vehicle-kit-check')` ('full' | 'own').
- Field ownership: `ownPractitioner(s, practitioners)` + `vehicleOfPractitioner(pr.id, { vehicles, days, date })`.
- Client: `usePageContext().role` + `can(...)`.
- Hidden for receptionist / doctor / accountant: these roles have no vehicle flow, so they get no tab or vehicle notifications. They also get no vehicle column (they never see Home care visits). The doctor's plan detail sessions show «· HC-03»; that is allowed (drawn, read-only).
- Modular branch: `homeCareClosing(s, branchId)` blocks add-vehicle and moves to new vehicles; kit-check, change-vehicle and reorder stay allowed (open visits finish).

### 3.6 Pages build
- New `page.jsx` / `route.js` files are picked up by the generated registry. Nothing else is needed.
- Use only `readCollection` / `updateCollection` / `withStoreLock` in server code.
- Use no `Buffer` or `process.cwd()`.
- Use `<Link>` for links, and `withBase` only for raw hrefs.
- Check with `npm run build:pages && npm run serve:pages`.

---

## 4. Plumbing contract (main chat before builders)

1. **DS:**
   - `components/nabdi/plate.jsx` (done, untracked), with an `/ds` entry. The Plate set has props `Number`, `Letters`, `Letters (AR)`, Size `default` 160×44 / `sm` ~100×28. In both Dir values the order is number cell | divider | letters cell | divider | KSA strip (`bg-muted` #f5f3f8). Fonts: Inter SemiBold 18 number; AR 16 over Latin 12; sm = 14 Medium, one script.
   - `map-placeholder.jsx` gets kinds `vehicle` (rounded square `bg-primary`, `car`) and `stop` (numbered), plus a `base` label «المقر» / "Base".
2. **Domain:**
   - `lib/domain/plate.js`, `coverage.js` (exist; adjust D2 and add `kitRows` / short names D6–D7).
   - `roles.js` flows 33–35 + permission rows (D8).
   - `notifications.js` KINDS `vehicle-kit-missing` (icon `box`, tone warning, event `vehicleKitMissing`, source homeCare, action `changeVehicle`), `vehicle-out-of-service` (icon `car`, tone warning, `vehicleOutOfService`, action `assign`), `vehicle-doc-due` (icon `document-text`, tone warning, `vehicleDocDue`, action `openVehicle`).
   - `prefs.js` events (D11).
3. **Seed** §3.2, plus test updates (homecare next id, tours count, finance held counts if touched).
4. **Server reads** §3.3 and **actions** §3.4, with the shapes above. Every action returns `toast` keys.
5. **Messages:**
   - create `homeCare/vehicles.json` (both locales, `{}` allowed) and register it in `PARTS`;
   - shared keys in `homeCare.json`: `tabs.vehicles`, `vehicle.type.*`, `vehicle.status.*`, `coverage.*`, `coverage.checks.*`, `kits.*`, `extraServices.*`, `toasts.vehicle*`, `errors.*`, `profession.driver`;
   - C's namespaces: `services/catalog.json`, `dashboard/home.json`, `notifications.json` + `notifications/list.json`, `settings/prefs.json`, `tours/home-care.json`.
6. **Tabs 5th tab** (routes.js + `homeCareTabsFor`).
7. **data-tour ids** (builders must put them on the real controls):

| Tour (id) | Steps → target |
|---|---|
| 33 `vehicle-add` (pages `/home-care/vehicles`) | `tab-vehicles` (manual) → `page-primary` (click) → `vehicle-plate-letters` (input) → `vehicle-plate-number` (input, match `^\d{1,4}$`) → `vehicle-plate-preview` (manual) → `vehicle-services` (input, optional) → `vehicle-kits` (manual) → `vehicle-doc-insurance` (input: Date Field → shared picker) → `vehicle-save` (gone) → `vehicle-row` (manual, the new row). Closing down: form steps optional. |
| 34 `vehicle-change` (pages `/home-care/visits`, `/home-care/visits/:id`) | route `/home-care/visits` → `visit-coverage` on the 4826 row (click; new token `:missingVisit` or a selector `[data-tour="visit-coverage"][data-state="missing"]`) → `coverage-popover` (manual) → `coverage-change-vehicle` (click) → `change-vehicle-option` (input, first can-cover Radio) → `change-vehicle-submit` (gone) → `visit-coverage` (manual: now «مغطّاة»). |
| 35 `vehicle-kit-check` (pages `/home-care/vehicles/:code`; field too) | route `/home-care/vehicles/:vehicle` (new token `vehicle` = HC-01 for admin / coordinator, the own vehicle for field) → `vehicle-kits` (manual) → `page-primary` (click; at 768 the icon button) → `kit-check-list` (manual) → `kit-check-flag` (click, optional) → `kit-check-note` (input, optional) → `kit-check-submit` (gone) → `vehicle-kit-last` (manual). |

Shared targets that already exist and are reused: `page-primary`, `page-secondary`, `visit-row`, `tab-<tab>`.

---

## 5. Gotchas

1. **Bidi.** AR strings that start with a Latin code (`HC-04 ناقصها…`, `NB-HV-4826 · …`, `HC-01 فيها العدة…`) need `<bdi>` around the code, or a leading U+200F in the message. Figma itself prefixes U+200F.
   - «انتقلت زيارتين لـ HC-01» (OOS toast) and «انقلها لـ HC-01» (detail note) keep «لـ» in Figma. The log warns that «لـ + Latin» breaks bidi, so wrap the code in `<bdi dir="ltr">`.
   - Plate letters inside prose (OOS dialog «سيارة مجهزة · ب ن د 4821»): render the inline Plate sm, or isolate the whole plate.
2. **Plate never mirrors:** root `dir="ltr"`, number left, letters right, also in AR. In EN, `sm` shows Latin letters; `default` always shows both scripts + KSA.
3. **Tabs:** 5 tabs at 768 must still fit. Figma's tablet tabs row holds 5 tabs + icon actions only.
4. **768 page actions are icon-only 36 px buttons:**
   - list `add`;
   - detail `task` + `more`;
   - field `task`.
   
   Each needs an aria-label = the 1440 label.
5. **Equal-height cards:**
   - vehicle cards at 768: the odd last card spans 2 columns;
   - dashboard Home care card + row siblings;
   - the stats row.
6. **Never patient contacts:** route stops, popovers and the Change vehicle dialog show the name only. The driver mobile is masked.
7. **Times:** ETAs come from `routeEtas` (field snapshot), never from the clock. The drawn ETAs (2:20, 2:25, 3:50, 10:24, 10:12) may differ slightly. Report them; don't hard-code them.
8. **The OOS dialog preview** («فيصل القرني 10:30 ص → HC-01») assumes HC-01 is free at 10:30, but HC-01 is drawn at Faisal Al-Harbi 10:30. The computed moves will differ.
9. **Hijri dates** use the shared Date Picker (Hijri default). The EN sheet puts the inspection date on its own row (EN Hijri dates truncate 3 in a row).
10. **Kit check dialog:** the drawn «آخر فحص أمس 7:05 ص · منى» is the state before today's check. With today's 07:10 seed row the dialog shows today's check. Either is fine.
11. **Gold never:** vehicle pins and badges use primary / info / warning / secondary only.

## 6. Figma vs brief / log differences (Figma wins)

| # | Where | Figma | Brief / log |
|---|---|---|---|
| 1 | Today's done visits (4819, HC-01 stop 1) | coverage badge «مغطّاة» | brief §7.5: past + cancelled get no badge (code: all closed → none) (D2) |
| 2 | HC-04 kits | one row «عدة سحب العينات وثلاجة 2–8 °م» | 2 catalogue kits (D6) |
| 3 | HC-01 route | Faisal Al-Harbi = **wound dressing · Badr 10:30**, Nouf = **IV drip · Al Naseem** | brief: names only; seed 4818 = nursing 12:30 (D4) |
| 4 | HC-05 | chips «أكسجين», «نقل مريض»; notification «زيارة نقل يوم 5 رجب» | not catalogue services (D5) |
| 5 | Toast OOS / note | «لـ HC-01» | log gotcha says use «إلى» |
| 6 | Field 768 (AR + EN) | Hind's avatar shows «مق» / "MQ" | bug: use «هع» / "HO" |
| 7 | Home service detail | breadcrumb «كشف جلدية» / "Dermatology consultation"; stats 86 bookings · 21,500.00 · 4.8 (64) | log: 42 · 12,600.00 · 4.9 (38). Use the real name and computed stats |
| 8 | Add service sheet AR | kit «عدة المحلول الوريدي وحامل المحلول» | log noted the earlier «…حامل المغذّي» as a fix: Figma is now correct |
| 9 | Vehicle status in the dispatch card | «في الصيانة» / "Maintenance" (short) | list «في الصيانة لين 8 رجب» (two forms) |
| 10 | Not drawn | statuses «بالمقر», «مو طالعة اليوم»; driver fields; notification settings rows; Change vehicle note when the time changes | copy proposed in §2 / D10 / D11 |
| 11 | Names | EN «Rima Al-Harithi» (dispatch, visits), «Khalid Al-Baqami» (auto-assign) | seed «Al-Harthi», «Al-Buqami»: use the seed |
| 12 | Practitioners table | Turki + Hind branch «النسيم» | seed aziziyah (pre-existing Wave 4 D2) |
| 13 | Assign dialog | «هند الشمري · ممرضة» | pre-existing collision (Wave 4 D1) |
| 14 | Vehicle loads | HC-02 «1 من 8», Nawaf «4 من 6» in Practitioners | inconsistent (D3) |
| 15 | Kit check flagged contents line | «ناقصة: ما فيه محاليل ولا كانيولا» (from the note) | brief: contents line only |
| 16 | Dashboard practitioner names | «نواف العتيبي», «ريما الشهري» | pre-existing; not in v1.2 scope |
