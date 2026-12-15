# Wave 7 final pass

This is the final pass on Wave 7, after builders A, B and C. It follows `WAVE7_MAP.md` §8.3 and the brief §8 Wave 7 row ("All Figma flows work in AR/EN at 1440 / 768; final report").
Store reset (`POST /api/dev/reset`) before and after every write run. Demo clock is Sun 4 Rajab 1448 = 2026-12-13 10:40.
Scripts are in the session scratchpad `w7final/`: `run-tours.mjs`, `links.cjs` + `links2.cjs`, `sweep.cjs`, `e2e/e2e.cjs`, `fixes.cjs`, `esc.cjs`.

## 1. Fixes

| # | Issue (builders' report) | Fix | Files |
|---|---|---|---|
| F1 | A pending tour (`prefs.tours.pending`) redirected `/` to the tour route on every load | The provider no longer navigates on mount. A tour resumed from the server **sleeps** until the user is on its step's route, or presses «كمّل» / "Continue" in Help (= `start`). If the user leaves the step's page it sleeps again. One exception: the user lands on the **next** step's page, for example by pressing the booking row the step points at; then the tour moves on. Checked: a pending `working-days` tour and a load of `/ar` stays on `/ar` with no popover. `/ar/schedule` shows step 1. Clicking the sidebar «الرئيسية» puts the tour back to sleep. | `tours/tour-provider.jsx` |
| F2 | EN `MISSING_MESSAGE tours.ui.rolesLabel / tours.ui.everyone` | The keys were already in `messages/<l>/tours/clinic.json` `ui` at HEAD: AR «لمين هالجولة» / «للكل», EN "Who this tour is for" / "Everyone". The log came from before builder B's commit. All runs now record `MISSING_MESSAGE` as an error: 0 in 66 tour runs, 280 sweep loads and all link runs. | none |
| F3 | Doctor's Dashboard KPI row with one card stretched full width | The KPI grid is always `grid-cols-2 lg:grid-cols-4`, so a lone KPI keeps its quarter width (262 px at 1440). The Q7 full-width rule stays for cards in a pair. | `dashboard/kpi-row.jsx` |
| F4 | EN Empty help card: «Contact your manager» / «Start the tour» wrapped at 1440 | The copy is unchanged. Both buttons grow (`w-full *:grow`): side by side when they fit (AR, as drawn), else each on its own full-width line (EN: 330 px each, primary last). The button labels never wrap (`whitespace-nowrap`). | `dashboard/dashboard-empty.jsx` |
| F5 | Sidebar counters still showed in the Dashboard Empty state | New `HideNavCounts` / `useNavCountsHidden` in the page→shell bridge (`page-crumbs.jsx`). Empty mounts it, and the shell passes `counts = {}` to the sidebar and rail. 0 badges on Empty, 4 on Home. | `app-shell/page-crumbs.jsx`, `app-shell/app-shell.jsx`, `dashboard/dashboard-empty.jsx` |
| F6 | The tour progress counted skipped optional steps (pause showed «خلصت» at «1 من 4») | Progress counts only the steps that show: non-optional steps, optional steps already seen, and optional steps ahead whose anchor is on the page now. Pause tour with the dialog closed: «خطوة 1 من 1» + «خلصت». Opening the dialog makes it «1 من 3» + «التالي». Check-in step 3 with the dialog closed: «خطوة 3 من 4». | `tours/tour-provider.jsx` |
| F7 | (found here) The invoices tour at 768 showed step 4 (`page-primary` on the invoice detail) on the **list** page's round button, before the route had changed, and never ended `done` | A step looks for its anchor only once its own route is on screen. | `tours/tour-provider.jsx` |
| F8 | Esc while a tour step sits over an open page dialog | **Decision: the first Esc closes the tour only. The page dialog stays open; the next Esc is the dialog's.** It is done with a `keydown` listener on `window` in the capture phase, which runs before Radix's document listener. The listener calls `stopImmediatePropagation` + `finish('closed')` (progress `dismissed`). Checked AR + EN: check-in step 3 → open the check-in dialog → Esc: popover gone, dialog open, pending null, `dismissed.check-in` stamped → Esc: dialog closes. | `tours/tour-provider.jsx` |
| F9 | Tour copy «يتابعك فيه وانت جايه» (visit-status 4; field practitioners may be women) | AR «اضغط هنا عشان ترسل للمريض رابط يتابع فيه وصولك.» · EN "Tap here to send the patient a link to follow your arrival." | `messages/<l>/tours/operations.json` |

**Gendered second person in the other tour copy (task h):** I read all 147 steps. «وانت جايه» was the only gendered participle or adjective that addresses the staff member. The rest use the generic imperative / present that the whole portal uses («اضغط», «تشوف», «تقدر»), and I left it as is. Past forms like «وصلت» / «خلصت» are written the same for both genders. Third-person references to «الممارس» (substitute 1 «تتصل فيه أو تراسله», track-visit 4 «لين يوصله») are generic masculine for the role. The visit screens already pick f/m from data (`homeCare/visit.json` `arrived`). I didn't change those; they are listed for the user.

## 2. Cross-page links (task 2)

How I tested: for each role (admin, receptionist, doctor, coordinator, accountant, field) × AR + EN at 1440, plus admin / receptionist / coordinator at 768, I collected every `main a[href]` on the source page (Dashboard, `?state=empty`, `?state=error`, Notifications All + Unread), opened each one, and checked: 200, no error card, no console error, and the item shown. For the item check: `?request=` / `?review=` → the card carries `aria-current="true"` (focused); `/bookings/<id>` / `/home-care/visits/<id>` → the id is on the page; `?article=` / `?support=1` → the sheet or dialog is open. Dialog entry points were clicked.
Result: **all 36 links work.** 0 were broken, so none needed fixing. The first run reported 25 "failures"; all were checker mistakes. The menu item is «تفضيلات الإشعارات», not «إعدادات…». The visit id sits in the breadcrumb, outside `main`. In EN at 768 the Next **dev** indicator (bottom-left) covers the rail's user-menu avatar, so the menu was opened with the keyboard. That one is dev only. `links2.cjs` re-checked these: 38/38 OK, 0 page errors.

| # | Link | Roles that see it | Result |
|---|---|---|---|
| 1 | Greeting «حجز جديد» → `/bookings/new` | admin, receptionist | ok (AR/EN, 1440/768) |
| 2 | Greeting «سجّل حضور مريض» → CheckInDialog | admin, receptionist | ok, the dialog opens |
| 3 | Awaiting «كل الطلبات الجديدة» → `/bookings` | admin, receptionist | ok |
| 4 | Awaiting row → `/bookings?request=<id>` | admin, receptionist | ok (via notifications too), focused |
| 5 | Chart «تقرير القنوات» → `/finance/statements` | admin, accountant | ok |
| 6 | Today «افتح التقويم» → `/bookings/calendar?view=day` | admin, receptionist, doctor, accountant | ok |
| 7 | Today «حضور اليوم» → `/bookings/check-ins` | admin, receptionist | ok (one transient dev `parentNode` pageerror in a single EN load; I couldn't reproduce it in 3 reloads or in the sweep) |
| 8 | Today row → `/bookings/<id>` | admin, receptionist, doctor, accountant | ok, 48/48 rows, id shown |
| 9 | Home care «افتح التوزيع» → `/home-care` · «وزّع تلقائي» → AutoAssignDialog | admin, coordinator | ok, the dialog opens |
| 10 | Home care late strip → `/home-care/visits/NB-HV-4821` | admin, coordinator | ok |
| 11 | Alert conflict → `/schedule/staff?week=2026-12-13` | admin | ok |
| 12 | Alert paused → `/settings/branches` | admin | ok |
| 13 | Alert refund → `/finance/payments?request=RQ-…` | admin, accountant | ok, focused |
| 14 | Alert reviews / «ردّ على التقييمات» → `/reviews?tab=awaiting` | admin, doctor | ok |
| 15 | Alert service → `/services/log` | admin, doctor, coordinator, accountant (link shown) | ok |
| 16 | Money «افتح التسويات» → `/finance` | admin, accountant | ok |
| 17 | Empty steps → `/settings` · `/services` · `/schedule` · `/settings/bank` · `/settings/users` | every role except field | ok. On the preview the facility step is done (badge, no link); `/settings` is checked through #31 |
| 18 | Empty «ابدأ الجولة» / Help «جولة سريعة» / Help tours «ابدأ» | all | ok: the tour engine, 66/66 runs |
| 19 | Empty FAQ rows → `/help?article=<id>` (price-review, commission, settlement) | every role except field | ok, the article sheet opens (3 × 5 roles × 2 locales) |
| 20 | Empty «كلّم مدير الحساب» → Support dialog | every role except field | ok |
| 21 | Error «كلّم الدعم» → Support | every role except field | ok, the dialog opens (`links2`) |
| 22–30 | Notification actions: `/bookings?request=`, `/home-care/visits/`, `/reviews?tab=awaiting&review=RV-1047`, `/finance/settlements/2026-12-06`, `/finance/payments?request=`, `/schedule/staff?week=`, `/services/log`, `/settings/users`, `/settings/bank` | per the Q40 visibility (admin all; receptionist requests; accountant money; doctor own reviews; coordinator / field visits) | ok, focused where there is a param |
| 31 | Reviews empty → `/settings` | admin, doctor | ok in code: the `ModuleEmpty` `href: '/settings'` shows when total = 0, which the live seed can't reach; `/settings` 200 for both roles |
| 32 | «كلّم الدعم» `SupportButton` → `/help?support=1` | all 6 | ok, the dialog opens |
| 33 | Branch row menu «ساعات العمل» → `/schedule?branch=` | admin | ok |
| 34 | Branch switcher manage item → `/settings/branches` | all 6 | ok |
| 35 | User menu «تفضيلات الإشعارات» → `/settings/notifications` | all 6 | ok (keyboard at 768 EN, see above) |
| 36 | Notifications «إعدادات الإشعارات» → `/settings/notifications` | all 6 | ok |

Field: `/` → `/home-care/visits` (D3), 200, no loop. Raw results are in `w7final/links-1440.json`, `links-768.json`, `links2.json` (272 + 156 + 38 checks).

## 3. Tours (task 3)

All 33 tours ran through the real engine with Playwright. The runner starts each tour from Help (card, or the «كل الجولات» Sheet), presses the popover primary until «خلصت», and checks `prefs.tours.done[key]` with `pending` cleared. It never presses page controls, so optional dialog steps are skipped, as designed. I ran the 1440 set twice (before and after F7), with identical results: **66/66 done, 0 console errors, 0 MISSING_MESSAGE**. Sample at 768: 18 tour runs (12 tours AR/EN, plus 3 tours AR + EN again after F7), all done after F7.
Column key: seen = steps shown; `C` = centred popover.

| id | tour | role | steps | AR 1440 | EN 1440 | 768 sample |
|---|---|---|---|---|---|---|
| 0 | firstDay | admin | 6 | done · 1,2,3,4,5,6 | done · 1,2,3,4,5,6 | AR done · 1,2,3,4,5,6; EN done · 1,2,3,4,5,6 |
| 1 | pause-bookings | admin | 4 | done · 1 | done · 1 | – |
| 2 | reply-request | receptionist | 5 | done · 1,2,3,4 | done · 1,2,3,4 | AR done · 1,2,3,4 |
| 3 | new-booking | receptionist | 6 | done · 1,2,3,4,5,6 | done · 1,2,3,4,5,6 | EN done · 1,2,3,4,5,6 |
| 4 | reschedule-cancel | receptionist | 5 | done · 1,2,3,4 | done · 1,2,3,4 | AR + EN done · 1,2,3C,4 |
| 5 | check-in | receptionist | 5 | done · 1,2,3,5 | done · 1,2,3,5 | AR done · 1,2,3,5 |
| 6 | no-show | doctor | 3 | done · 1,2 | done · 1,2 | – |
| 7 | case-plan | doctor | 6 | done · 1,2,3,4,5,6 | done · 1,2,3,4,5,6 | AR + EN done · 1,2,3,4,5C,6 |
| 8 | pay-at-clinic | receptionist | 4 | done · 1,2,3 | done · 1,2,3 | – |
| 9 | working-days | admin | 4 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 10 | staff-schedules | admin | 5 | done · 1,2,3,5 | done · 1,2,3,5 | AR done · 1,2,3,5C |
| 11 | slot-rules | admin | 4 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 12 | leave-holidays | admin | 6 | done · 1,2,3,4,5,6 | done · 1,2,3,4,5,6 | – |
| 13 | schedule-conflict | admin | 3 | done · 1 | done · 1 | – |
| 14 | edit-service | admin | 5 | done · 1,2,4,5 | done · 1,2,4,5 | – |
| 15 | hide-service | coordinator | 3 | done · 1,2,3 | done · 1,2,3 | – |
| 16 | dispatch | coordinator | 6 | done · 1,2,3,4,5,6 | done · 1,2,3,4,5,6 | AR done · 1,2,3,4,5,6 |
| 17 | substitute | coordinator | 4 | done · 1,2,4 | done · 1,2,4 | – |
| 18 | track-visit | coordinator | 4 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 19 | visit-status | field | 5 | done · 1,2,3,4,5C | done · 1,2,3,4,5C | AR done · 1,2,3,4,5C |
| 20 | care-plans | doctor | 5 | done · 1,2,3,4,5 | done · 1,2,3,4,5 | – |
| 21 | practitioners | coordinator | 4 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 22 | settlement | accountant | 5 | done · 1,2,3,4,5 | done · 1,2,3,4,5 | EN done · 1,2,3,4,5 |
| 23 | invoices | receptionist | 5 | done · 1,2,3,4,5 | done · 1,2,3,4,5 | AR + EN done · 1,2,3,4,5 (failed before fix F7) |
| 24 | refund | accountant | 4 | done · 1,2,3 | done · 1,2,3 | – |
| 25 | reports | accountant | 5 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 26 | reply-review | doctor | 4 | done · 1,2C,3C | done · 1,2C,3C | – |
| 27 | report-review | admin | 4 | done · 1,2,4 | done · 1,2,4 | – |
| 28 | facility | admin | 4 | done · 1,2,3,4 | done · 1,2,3,4 | AR done · 1,2,3,4 |
| 29 | users-permissions | admin | 4 | done · 1,2,3,4 | done · 1,2,3,4 | EN done · 1,2,3,4 |
| 30 | contract-bank | admin | 4 | done · 1,2,3,4 | done · 1,2,3,4 | – |
| 31 | booking-channels | admin | 3 | done · 1,2,3 | done · 1,2,3 | – |
| 32 | notification-prefs | receptionist | 2 | done · 2,3 | done · 2,3 | – |

reply-review was also run as **admin**, AR + EN 1440: done · 1,2,3,4, all anchored.

**Fallbacks and skips (all expected):**
- **Optional steps not seen**: these are dialogs the runner doesn't open. pause 2–4, reply-request 5, reschedule 5, check-in 4, no-show 3, pay 4, staff-schedules 4, schedule-conflict 2–3, edit-service 3, substitute 3, refund 4, reports 5, report-review 3. invoices 5 does show, because its send block is on the page. Each of these was opened by hand in the builders' scenarios (`w7b/scenarios.mjs`) and in `esc.cjs`.
- **Centred at 1440**: visit-status 5 is the text step (anchor `null`, D6). reply-review 2–3 for the **doctor** centre because the doctor's own «بانتظار الرد» list is empty in the seed («رديت على كل التقييمات»); as admin they're anchored.
- **Centred at 768**: `page-secondary` (reschedule 3 «غيّر الموعد», case-plan 5 «احفظ مسودة», staff-schedules 5 «انسخ الأسبوع اللي فات»). Under `lg` the page top keeps only the round primary (compact page top), so there is no secondary button to point at.
- **Dropped for the role**: notification-prefs step 1 `prefs-scope` is admin-only (`need: full`), so the receptionist sees 2 steps.

## 4. design-sync.json (task 4)

`frames` went from 41 to **228** entries in the existing `{ file, page, frame, route, ar, en, code }` format. Ids were read from `get_metadata` per page (read only). They cover every top-level frame, AR + EN twins: 446 node ids, no duplicates, none unmapped. Every `code` path exists.

| File | Page | Entries |
|---|---|---|
| A `WZGuyPZFRyksd2LHFG5gAY` | 0:1 Shell | 11 |
| A | 5:2 Bookings / Cases | 45 |
| A | 5:3 Dashboard | 9 |
| B `3jPeXmDynM5uXdatzI7m7Y` | 2003:2 Schedule | 26 |
| B | 2003:3 Services | 20 |
| B | 2003:4 Home care | 38 |
| C `WgW8TmYfbGcn6XhGnMy2Ux` | 2002:2 Finance | 23 |
| C | 2002:3 Reviews | 15 |
| C | 2002:4 Settings / Notifications / Help | 41 (unchanged) |

Screens use `{ "768", "1440" }`. States, overlays and toasts use one id. Detail routes use `:id`; toasts use `notify (Sonner)`. The `$comment` now describes this.

## 5. Sweep (task 5)

- **All-flows sweep** (`w7final/sweep.cjs`): `/` plus every route in design-sync (detail ids found from the list pages; states as `?state=loading|empty|error`). That is 70 routes × AR/EN × 1440/768 = **280 loads: all 200, no horizontal overflow, no console errors, no hydration warnings, no MISSING_MESSAGE**. The only thing filtered out is the deliberate dev throw on `?state=error` («[dev] … error state»).
- **Bookings e2e** (`w2lead/e2e.cjs`, run from a scratch copy so its screenshots don't land in the repo): **51/51**. No pinned figure needed changing: the awaiting badge is still 4, NB-C-2207 and NB-P-5531 are unchanged by the Wave 7 back-fill.
- `npm run lint` clean · `npx vitest run` 352/352 · `data-tour` attributes in `src`: 124.

## 6. Left / for the user

- **768 page top**: the tablet page top has no `page-secondary`, so 3 tour steps centre there. The design chat may want a ⋯ menu for the secondary action at tablet, which would give those steps an anchor.
- **Tour copy, generic masculine imperative**: see §1. The user decides whether the whole tour copy should move to neutral forms. Only «وانت جايه» was changed.
- **Transient dev pageerror** (`Cannot read properties of null (reading 'parentNode')`): seen once on `/en/bookings/check-ins`. I couldn't reproduce it, and it didn't show in the 280-load sweep or in 4 reloads. It looks like dev HMR / devtools noise.
- **Next dev indicator** covers the rail user avatar in EN at 768. Dev only; the production build has no indicator.
- `npm run build` is the lead's job (not run here).
