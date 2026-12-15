# Wave 7 MAP: Dashboard «الرئيسية» + 32 guided tours + final pass

Read-only map for coding Wave 7 (brief `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md` §5b, §5c Dashboard row, §5d, §6g, §6h, §8 Wave 7).
It follows the shape of `WAVE6_MAP.md` / `WAVE6_PLUMBING.md`. Nothing in the repo was changed; nothing committed.

**Sources**

- Figma file A `WZGuyPZFRyksd2LHFG5gAY`, page **5:3 Dashboard** (get_metadata + get_design_context + screenshots; no `use_figma`).
- `docs/DESIGN_LOG.md`: flow → roles (lines 58–92), Wave 9 Dashboard choices (121), Dashboard cross-page links (122), cross-page links note (124), frame ids (129–185).
- Code at HEAD: `src/lib/domain/roles.js`, `src/lib/domain/help.js`, `src/lib/server/help.js`, `src/components/portal/pages/routes.js`, `page-top.jsx`, the `(dashboard)` route group, every module view folder (anchors).
- Live data: a read-only vitest probe against a scratch copy of `data/seed` (`PP_DATA_DIR` = OS temp), for the admin (u-sarah) and one user per role. Demo clock Sun 4 Rajab 1448 = 2026-12-13 10:40 Riyadh.
- Screenshots: `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map7\figma\` (`home-ar-1440.png`, `home-ar-768.png`, `home-en-1440.png`, `loading-ar.png`, `error-en.png`, `empty-ar-content.png`, `overlays.png`).

**Conventions**: same as Wave 6. AR first, EN after « / ». Ids are AR 1440 unless marked. "Live" = what the seed gives today. **Lead rule: seed / live data wins over drawn numbers; every difference is logged in §0.3 / §6.**

---

## 0. Summary

### 0.1 Counts

| Item | Count |
|---|---|
| Figma frames on page 5:3 | 20: Home ×4 (AR/EN × 1440/768) · states 3 × AR/EN = 6 · overlays 2 × AR/EN = 4 · toasts 3 × AR/EN = 6 |
| Dashboard cards | 4 KPI + 7 cards (Awaiting, Chart, Today, Home care, Alerts, Reviews, Money) + Empty (setup card + help card) + Error + Loading |
| Dashboard overlays | 2 (Decline, Check-in), both already built in Bookings (reuse) |
| Dashboard toasts | 3 (accepted, declined, checked in), copy already in `bookings.json` (reuse) |
| Drawn numbers vs live | 23 compared; **16 differ** (§6.2) |
| Tours | **32 flow tours + 1 «firstDay»** = 33 registry entries; 4 already listed in Help (Wave 6) |
| Tour steps | 132 (3–6 per tour, §2.6) |
| `data-tour` anchors today | **0** (`grep -rn data-tour src` = 0) |
| Proposed anchors | 9 generic patterns (shell + page top) + 2 shell dialog ids + 89 module ids (B 41, C 48) (§2.10) |
| Cross-page links (final pass) | 36 listed in §5.2: **17 work**, **17 missing** (all Dashboard, built this wave), **2 partial / wrong** (tours start, Help `?article=`) |
| `design-sync.json` frames | 41 today, all file C page 2002:4. **Missing: file A (0:1, 5:2, 5:3), file B (2003:2/3/4), file C (2002:2, 2002:3)** |
| Decisions | 30 (§0.3): 26 lead, 4 **user** (Q2, Q6, Q17, Q20) |

### 0.2 Biggest problems

1. **Redirect loop risk.** `requestsFor` and `todayFor` (`src/lib/server/bookings.js`) call `refuseTo('/')` when bookings are hidden for the role. The Dashboard IS `/`. A coordinator / field user opening `/` would redirect to `/` forever. The Dashboard read must use non-redirecting checks (§6.4).
2. **Drawn numbers don't match the seed** in 16 places (today's bookings 48 vs 24, settlement 18,545.00 vs 18,660.00, held 6,840.00 vs 35,490.00, …). Drawn countdowns «باقي 38 د» and «باقي 1 س 5 د» also **break the 15-minute reply rule** (max 15 min). Live wins.
3. **7-day chart has no data** for Mon–Wed 7–9 Dec in the seed (bookings exist only on 10, 12, 13 Dec for Al Aziziyah). Needs a seed backfill or a stored series (**user**, Q2).
4. **Coordinator and field Dashboards are not drawn.** They see no bookings or money. (**user**, Q6.)
5. **Dashboard primary «سجّل حضور مريض» has no handler** in `dashboard-top.jsx` (no dialog wired).
6. **Tours: no engine, no anchors, `messages/<l>/tours.json` = `{}`.** Wave 6 only stores `prefs.tours.pending` and navigates.
7. **Flow 19 «visit-status» has no UI** in the portal: field status changes go through the dev-only `field-event` action (WAVE4 D9). Its tour can only show the Visits list + visit detail (**user**, Q17).
8. Many tour targets are **page-top secondary / export buttons, which are hidden below 1024 px** (only the primary shows, as a round button). The engine must skip hidden anchors or centre the popover.
9. `design-sync.json` covers only Settings / Notifications / Help.

### 0.3 Decision table

"Rec." = my recommendation. "Who" = **lead** (lead decides, logs in PLUMBING) or **user** (needs the user's answer before building).

| # | Topic | Issue | Rec. | Who |
|---|---|---|---|---|
| Q1 | Live vs drawn numbers | 16 drawn values differ from the seed (§6.2). | Show live everywhere. Log every difference in `WAVE7_PLUMBING.md` "Differences". Don't touch the seed to match drawings, except Q2. | lead |
| Q2 | 7-day chart data | Seed has no Al Aziziyah bookings for Mon 7 – Wed 9 Dec; Thu 10 = 14, Fri 11 closed, Sat 12 = 11, Sun 13 = 24 → total 49 (drawn 229). | **(a)** backfill seed bookings for 7–9 Dec (done / no-show / cancelled only, ~45–55 a day, channel mix ≈ 58/27/15) so the chart is computed from `bookings`, and ALSO top up 10 + 12 Dec to realistic volumes. (b) alternative: a stored `org.analytics.daily[]` series for past days + today live. (a) keeps one source of truth with the Bookings list / calendar. | **user** |
| Q3 | «حجوزات اليوم» KPI | Drawn 48 (28 · 13 · 7); live 24 (Nabdi 15 · Online 5 · Walk-in 4). | Live `todayFor().kpis.expected` + channel split; caption from the same read. Same number as the Today card count «24 موعد». | lead |
| Q4 | Awaiting card rows | Drawn 3 requests (Lama Al-Anazi, Yasser, Amal); live 4 (NB-B-4823 لمى السبيعي, NB-B-4821 هند الغامدي, NB-B-4822 عبدالرحمن الحربي, NB-B-4824 يوسف الزهراني). Drawn countdowns 38 min / 1 h 5 min are impossible (15-min rule). | Show the **3 nearest** by `secondsLeft`, badge = live total «4 طلبات», foot «كل الطلبات الجديدة» → `/bookings`. Countdown with `CountdownChip` + `countdownTone` (same as Bookings). Expired rows drop on tick. | lead |
| Q5 | Avg reply time | Drawn 4 min; live `requestStats.avgReplyMin` = 6 (Bookings › New requests shows 6). | Use the same read as the Requests page (one source). | lead |
| Q6 | Coordinator + field Dashboards | Not drawn. Coordinator: bookings / finance / reviews hidden. Field: bookings / services / finance / reviews hidden. | Coordinator: page top without check-in / new booking; KPI row = home-care minis (visits today · done · awaiting assignment · late) as 4 StatCards; Home care card full width; Alerts card (rows they can see: service approved, visit late). Field: **redirect `/` → `/home-care/visits`** (their only tab, own visits). Alternative: an "own visits today" card. | **user** |
| Q7 | Cards per role (others) | Brief: role-only actions disabled with tooltip; hidden modules vanish. | Card gating table §1.3: a card shows when its read is allowed (flow access ≠ none, module not hidden); buttons inside follow `can` / `canWrite` (disabled + tooltip). Row pairs: if one card of a pair hides, the other spans full width; Row 3 shares width equally; equal heights kept. | lead |
| Q8 | Today's appointments rows | Drawn 6 rows from 8:40; live list differs. | 6 rows = the not-finished bookings of today, by time, starting with the most recent no-show / in-session (live: تركي البقمي no-show, رهف السلمي in-session, مها العسيري waiting, …, سلطان الحربي 10:20 confirmed). Status badge = existing `BookingsStatusPill` labels. Count = `kpis.expected` (24). | lead |
| Q9 | Practitioners in Home care card | Drawn 3 (Mona Al-Qahtani, Nawaf Al-Otaibi, Rima Al-Shehri); live 5 (Mona Al-Qahtani 2/5, Majed Al-Subaie 3/4, Nawaf Al-Zahrani 4/6, Turki Al-Dosari 3/5, Rima Al-Harthi 1/4). | Show **3**: late practitioner first, then by load (done / total) descending; card height stays as drawn. | lead |
| Q10 | Home care minis + late strip | Drawn 12 · 5 · 3 · 1, «نواف متأخر 15 دقيقة»; live 16 · 5 · 3 · 1, late = NB-HV-4821 **Nawaf Al-Zahrani 12 min**. | Live; strip text «نواف متأخر 12 دقيقة» from `field.lateMin`; strip links to `/home-care/visits/NB-HV-4821`. | lead |
| Q11 | «وزّع تلقائي» on Dashboard | Drawn as primary in the card. | Open the existing `AutoAssignDialog` in place (flow dispatch, `create: 'home-care'`), refresh the card after. «افتح التوزيع» → `/home-care`. | lead |
| Q12 | Alerts card rows | Drawn: conflict «فرع الملز», paused Sharaie, refund «فهد س. 100.00», reviews 43 h, service «محلول وريدي» approved. Live: conflict vs **فرع النسيم** (Wave 3 D2), paused ✓ (resume 10 Rajab), refund RQ-0001 **منيرة الغامدي 150.00 · سحب عينة دم بالبيت**, reviews nearest **28 h** (RV-1047), IV drip still **pending**; SL-2 knee MRI approved 5 Dec. | Build rows from live reads, max 5, sorted danger → warning → success. Service row = the latest approved log entry (SL-2, same as Wave 6 D8). Badge = number of rows the role sees. Each row links (§5.2). | lead |
| Q13 | Alerts visibility | Which role sees which alert row. | Row shows when the role can READ the target: conflict → `schedule-conflict`; paused → anyone with bookings read (info), chevron/link only for `pause-bookings` / `facility`; refund → `refund`; reviews → `reply-review`; service → `edit-service` any. No rows → card Empty «كل شي تمام، ما فيه شي يحتاجك الحين» / "All good, nothing needs you right now" (builder copy). | lead |
| Q14 | Reviews card numbers | Drawn ✓ except: latest review text (live RV-1048 ends with «الله يعطيكم العافية.»), live reply rate in `reviewSummary` = 92 % shown (the 60 % raw rate is the old formula, ignore). | `reviewSummary` as the Reviews page uses it; latest = newest visible review (RV-1048 سلمى ش. · 4 رجب), text clamped to 3 lines. | lead |
| Q15 | Money card | Drawn 5,250.00 / 6,840.00; live this week **2,464.50** (payday 2026-12-20 = 11 Rajab ✓), held **35,490.00**, refunds 30 d 1,230.00 ✓, open requests 1 ✓, Nabdi invoice NB-INV-1448-06 1,265.00 ✓. KPI «تسوية اليوم» drawn 18,545.00, live **18,660.00** sent 8:05 ✓. | `financeSummary` (same numbers as Wave 6 D21). | lead |
| Q16 | Empty state trigger | Taiba is fully set up, so Empty never shows. | Compute `setup` = {facility ✓, ≥1 approved service, working days set for ≥1 branch, verified bank, users > 1}. Show Empty when the first 4 required steps aren't all done (step 5 optional). Dev `?state=empty` forces it. Progress = done / 5, badge «1 من 5». | lead |
| Q17 | Tour for flow 19 visit-status | Field changes status in the Nabdi field app; the portal has only dev `field-event`. | Tour 19 shows the field user: Visits tab → own visit row → visit detail timeline → «ارسل رابط التتبع» → patient code note (text only). No dev buttons anchored. | **user** |
| Q18 | Tour list vs roles | Wave 6 `toursFor` lists a tour only for `access === 'full'`. Partials: receptionist open-case-only (7), request-only leave (12, all staff), own notification prefs (32, all), doctor own reviews (26), field own visits (18). Read partials (9, 11, 14, 30). | List a tour when access is **full or a doing-partial** (open-case-only, request-only, own, home-services). Not for `read` partials. Partial users get a shorter step list (`steps.filter(s => !s.need || access ok)`). Badge role labels: Q19. | lead |
| Q19 | Role labels on tours | Brief: "each tour shows its role labels". | Badge per role from ROLE_LABELS, `variant="secondary"`; partial roles get the badge with a short scope word (e.g. «الدكتور · تقييماته» / "Doctor · own"). Builder copy for the scope words, listed for the user. | lead |
| Q20 | Help tours card with 33 tours | Figma card shows 4 tour rows + «ابدأ». | Card shows the role's **4 suggested** tours (firstDay + 3 for the role's main module), + an outline «كل الجولات (N)» opening a **Sheet** grouped by module with Badge roles, minutes, done tick (Progress per tour). Wave 6 keys kept as aliases (Q21). | **user** |
| Q21 | Wave 6 tour keys | `acceptBooking`, `treatmentPlan`, `dispatch` already stored in `prefs.tours.pending` and in `help/center.json`. | New registry keys = flow keys (`reply-request`, …). Keep an alias map `{acceptBooking:'reply-request', treatmentPlan:'case-plan', dispatch:'dispatch'}` in `tours.js`, read old pending values through it. `firstDay` stays. | lead |
| Q22 | Progress storage | Brief: "progress is saved per user". | `users[].prefs.tours = { pending, step, done: { [key]: at }, dismissed: { [key]: at } }`. New actions `help/tour-step` (`{ tour, step }`) and `help/tour-end` (`{ tour, outcome: 'done' \| 'closed' }`). Keep `tour-start`. | lead |
| Q23 | Tour engine anchoring | Steps cross routes; anchors can be hidden (768 compact actions, role-disabled, module off). | Client `TourProvider` in the app layout. Each step: `{ route, anchor, title, body, need? }`. On a route change wait for the anchor (≤ 2 s, MutationObserver), scroll into view, DS `Popover` anchored (`PopoverAnchor` virtual ref). Missing / hidden anchor → show the popover centred (no arrow) with the same copy, never block. Esc / «سكّر الجولة» ends it (outcome closed). | lead |
| Q24 | Tour UI | DS only: Popover + Button + Progress + Badge. | Popover 320 wide: Badge roles row, title (Body-strong), body, `Progress` with caption «خطوة 2 من 5» / "Step 2 of 5", footer AR right→left: primary «التالي» (last step «خلصت» / "Done") · outline «رجوع» · link-style text button not allowed → use outline «سكّر الجولة» at the far end (memory: no ghost text buttons). Focus trap off; the real control stays clickable. | lead |
| Q25 | Tour actions on real data | Steps point at real buttons (Accept, Assign, Refund …). | Tours never press anything themselves and never write data. The user may click the real control; the engine just moves on when the step's `advanceOn` route/anchor appears, else waits for «التالي». | lead |
| Q26 | Loading state | Figma log: "auto → Home after 1.2 s". | Real Suspense only (no fake delay); `loading.jsx` = `StateSkeleton kind="dashboard"` as today; dev `?state=loading` stays. | lead |
| Q27 | Greeting | Drawn «صباح الخير يا سارة» + Hijri date · Gregorian · branch. | Keep `GreetingRow`; greeting by Riyadh hour: < 12 «صباح الخير» / "Good morning", else «مساء الخير» / "Good evening". Builder adds the evening string. | lead |
| Q28 | Empty help card links | FAQ «كيف أضيف خدمة وسعرها؟», «كيف تنحسب عمولة نبضي؟» have no Help article; Help has no `?article=` param. | Add `?article=<id>` to Help (opens the existing article sheet, like `?support=1`). Questions map: add-service → `price-review` (closest), commission → new article `commission` (builder copy, Saudi tone, from the contract rates 10 % / 10 % / 0 % / 0 % / 2.5 %), settlements → `settlement`. List the new copy for the user. | lead |
| Q29 | «كلّم مدير الحساب» | Drawn in the Empty help card. | Open the Support dialog preset to the account manager (Wave 6 Q36 pattern): `/help?support=1&to=manager` or in-place `SupportDialog` with subject «لعبدالله الشهري · مدير حسابكم». | lead |
| Q30 | `design-sync.json` fill | Only 41 Wave 6 frames. | Final-pass agent adds every screen / state / overlay frame of files A, B, C (except 2002:4, done) in the Wave 6 shape `{file, page, frame, route, ar:{1440,768}, en:{1440,768}, code:[…]}`, ids from DESIGN_LOG 129–185 + earlier `WAVE*_MAP` frame indexes, re-confirmed with `get_metadata`. | lead |

### 0.4 Copy defects found in Figma (Dashboard)

1. «باقي 38 د» / «باقي 1 س 5 د» break the 15-minute reply window (fixed by live data).
2. «أقربها باقي له 12 دقيقة» (KPI caption) uses a timer that can't fit "3 requests" with 38 min / 1 h 5 min; live value used.
3. «تعارض في جدول د. خالد المطيري … فرع الملز» — Malaz branch doesn't exist (Wave 3 D2: Naseem).
4. «طلب استرجاع من فهد س.» — no such request in data; live RQ-0001.
5. Home care «نواف العتيبي» vs seed «نواف الزهراني»; «ريما الشهري» vs seed «ريما الحارثي».
6. Empty FAQ «كيف تنحسب عمولة نبضي؟» has no article (Q28).
None of these change layout.

---

## 1. Routes, frames, roles

### 1.1 Routes

| Route | What | Code today |
|---|---|---|
| `/` (`src/app/[locale]/(app)/(dashboard)/page.jsx`) | Dashboard Home / Empty / Error | placeholder `<DashboardBody/>` |
| `(dashboard)/layout.jsx` | `DashboardFrame` → `PageContextProvider` + `PageStack` + `DashboardTop` | done (Wave 1) |
| `(dashboard)/loading.jsx` | `StateSkeleton kind="dashboard"` | done |
| `(dashboard)/error.jsx` | `ErrorWithIcon ns="dashboard"` | done |
| `?state=loading\|error\|empty` | dev states | `dashboard-states.jsx` handles loading/error; **add empty** |
| `/help?article=<id>` | open article sheet (Q28) | **new** |
| every route | tour steps (`TourProvider`) | **new** |

### 1.2 Frames (file A, page 5:3)

| Frame | AR 1440 | AR 768 | EN 1440 | EN 768 |
|---|---|---|---|---|
| Home | 56:5028 (Main 56:5241, Content 56:5277) | 56:5989 | 61:6721 (Content 61:6724) | 61:7995 |
| Loading | 59:5749 | – | 61:9036 | – |
| Empty (setup) | 59:6342 (Content 59:6591) | – | 61:9842 (Content 61:9845) | – |
| Error | 59:6790 (card 59:7102) | – | 61:10529 (card 61:10534) | – |
| Decline dialog | 59:7135 | – | 62:8412 | – |
| Check-in dialog | 59:7154 | – | 62:8492 | – |
| Toasts | 59:7175 / 59:7178 / 59:7181 | – | 62:8547 / 62:8577 / 62:8604 | – |

Home rows (AR 1440): Greeting 64:26474 · Stats 56:5478 · Requests row 56:5694 (Awaiting 56:5480, Chart 56:5612) · Today row 56:5844 (Today 56:5696, Home care 56:5796) · Alerts row 56:5986 (Alerts 56:5846, Reviews 56:5908, Money 56:5958).
EN rows: Stats 61:6726 · Requests 61:6732 (Awaiting 61:6807, Chart 61:6734) · Today 61:6858 · Alerts 61:6969.

Layout 1440 (content 1112): greeting row 52 · 4 StatCards in a row · Row 1 two cards 552 each, h514 · Row 2 two cards, h611 · Row 3 three cards 362 each, h435. AR order from the start (right): KPIs bookings, awaiting, acceptance, settlement · Row 1 Awaiting, Chart · Row 2 Today, Home care · Row 3 Alerts, Reviews, Money. EN mirrors.
Layout 768: KPIs 2×2 · Awaiting · Chart · Today · Home care · Alerts stacked · Reviews + Money side by side (h407). Awaiting rows put Accept / Decline inline at the row end.

### 1.3 Cards per role (Q6, Q7)

Gate = flow access via `access(role, flow)` ≠ 'none' AND module not in `hiddenModulesFor(s)`; buttons need `can`/`canWrite` (else disabled + tooltip `common.forbidden`).

| Card / control | Gate | admin | recep. | doctor | coord. | field | accnt. |
|---|---|---|---|---|---|---|---|
| Greeting secondary «حجز جديد» | new-booking | ✓ | ✓ | disabled | hidden (bookings off) | – | disabled |
| Greeting primary «سجّل حضور مريض» | check-in | ✓ | ✓ | disabled | hidden | – | disabled |
| KPI today's bookings | bookings read | ✓ | ✓ | ✓ | ✗ | – | ✓ |
| KPI awaiting | reply-request | ✓ | ✓ | ✗ | ✗ | – | ✗ |
| KPI acceptance | reply-request | ✓ | ✓ | ✗ | ✗ | – | ✗ |
| KPI settlement | settlement | ✓ | ✗ | ✗ (finance hidden) | ✗ | – | ✓ |
| Awaiting card | reply-request | ✓ | ✓ | ✗ | ✗ | – | ✗ |
| Chart card | bookings read; foot link needs `reports` | ✓ | ✓ (no foot) | ✓ (no foot) | ✗ | – | ✓ |
| Today's appointments | bookings read; «حضور اليوم» needs check-in | ✓ | ✓ | ✓ | ✗ | – | ✓ (read) |
| Home care today | track-visit any; «وزّع تلقائي» needs dispatch | ✓ | ✗ (hidden) | ✗ | ✓ | – | ✗ (hidden) |
| Alerts | per row (Q13) | ✓ 5 rows | paused only | conflict ✗, service ✓, paused ✓, reviews ✓ (own) | service | – | refund, paused |
| Reviews | reply-review any | ✓ | ✗ (hidden) | ✓ (own replies) | ✗ | – | ✗ (hidden) |
| Money | settlement | ✓ | ✗ | ✗ | ✗ | – | ✓ |

KPI row with fewer than 4 cards: grid keeps 4 columns at 1440 and the cards spread (`grid-cols-[repeat(auto-fit,minmax(0,1fr))]`), equal heights. Field = redirect (Q6). Branch manager = admin scoped to the branch (all reads already filter by `s.branchId`).

Live per-role probe (hidden modules → reads):

| Role (user) | Hidden modules | requests | today | fin | hc | rev | svc |
|---|---|---|---|---|---|---|---|
| admin u-sarah | – | 4 | 24 | ✓ | ✓ | ✓ | ✓ |
| receptionist u-noura | home-care, services, reviews | 4 | 24 | ✗ | ✗ | ✗ | ✗ |
| doctor u-khalid | finance | 4 | 24 | ✗ | ✗ (care-plans only) | ✓ | ✓ (read) |
| coordinator u-faisal-h | bookings, finance, reviews | **redirect** | **redirect** | ✗ | ✓ | ✗ | ✓ |
| field u-mona | bookings, services, finance, reviews | redirect | redirect | ✗ | own | ✗ | ✗ |
| accountant u-abdulaziz | home-care, reviews | 4 | 24 | ✓ | ✗ | ✗ | ✓ (read) |

---

## 2. Screens (copy word for word, AR / EN)

Existing strings in `messages/<l>/dashboard.json`: `greeting`, `actions.checkIn` «سجّل حضور مريض», `actions.newBooking` «حجز جديد», `error.title`, `error.body`. Everything below is new unless marked.

### 2.1 Greeting row (done; add evening — Q27)

- «صباح الخير يا سارة» / "Good morning, Sarah" + caption Hijri date · Gregorian (Latin) · branch (as `DashboardTop` today).
- New: «مساء الخير يا {name}» / "Good evening, {name}".
- Actions: secondary «حجز جديد» (add) → `/bookings/new`; primary «سجّل حضور مريض» (tick-circle) → **opens `CheckInDialog`** in lookup mode (`components/portal/bookings/check-ins/check-in-dialog.jsx`, props `open, onOpenChange, booking, lookup`). Breadcrumb «الرئيسية» / "Home" only.

### 2.2 KPI row (`nabdi/stat-card.jsx`)

| Label | Icon | Value (drawn → live) | Caption |
|---|---|---|---|
| «حجوزات اليوم» / "Today's bookings" | calendar-1 | 48 → **24** | «{nabdi} نبضي · {online} أونلاين · {walkin} حضوري» / "{nabdi} Nabdi · {online} Online · {walkin} Walk-in" → live «15 نبضي · 5 أونلاين · 4 حضوري» |
| «بانتظار ردك» / "Awaiting your reply" | timer-1 | 3 → **4** | «أقربها باقي له {min} دقيقة» / "The nearest has {min} minutes left" → live 3 (plural rules: 1 «دقيقة», 2 «دقيقتين», 3–10 «دقايق», 11+ «دقيقة»; EN "minute/minutes") |
| «نسبة القبول» / "Acceptance rate" | tick-circle | 96% ✓ | «متوسط ردك {min} دقايق» / "Your average reply is {min} minutes" → live 6 |
| «تسوية اليوم» / "Today's settlement" | wallet-money | 18,545.00 → **18,660.00** | «ر.س · انرسلت للبنك {time}» / "SAR · sent to the bank {time}" → 8:05 ص / 8:05 AM |

Zero awaiting: value 0, caption «ما فيه طلبات تنتظرك» / "No requests waiting" (builder copy). Settlement not sent yet today: caption «ر.س · تنرسل اليوم» / "SAR · goes out today" (builder copy).

### 2.3 Row 1

**Awaiting card** (Card; head + Warning badge)
- Head «بانتظار ردك» + badge «{n} طلبات» / "Awaiting your reply" + "{n} requests" (1 «طلب واحد» / "1 request"; 2 «طلبين» / "2 requests").
- Note «ردّ قبل ما تخلص المهلة، الطلب اللي ما ينرد عليه ينلغى ويأثر على ظهوركم في نبضي.» / "Reply before time runs out. Unanswered requests are cancelled and lower your place in Nabdi."
- Row: avatar initials · name · «{service} · {day} · {time}» · `CountdownChip` «باقي {n} د» / "{n} min left" · buttons outline «اعتذار» / "Decline" + primary «قبول» (tick-circle) / "Accept" (AR: primary rightmost).
  - Drawn rows (replace by live): لمى العنزي «كشف نساء وولادة · الأحد 11 رجب · 10:30 ص»; ياسر الشمري «علاج طبيعي بالبيت · اليوم · 4:00 م»; أمل الحربي «كشف عيون · الإثنين 5 رجب · 9:00 ص».
  - Live (3 nearest): NB-B-4823 لمى السبيعي كشف أطفال · اليوم 6:30 م · باقي 3 د; then by `secondsLeft`.
- Day word: «اليوم» / "Today", «بكرة» / "Tomorrow" (builder copy, matches Bookings request card), else «{weekday} {d} {month}».
- Decline → `DeclineDialog` (`bookings/requests/decline-dialog.jsx`); Accept → same action as `request-card.jsx`. Toasts reuse Bookings: «قبلت الحجز» «أرسلنا التأكيد للمريض.» / "Booking accepted" "We sent the confirmation to the patient."; «رفضت الطلب» «بلّغنا المريضة بالسبب واقترحنا أوقات ثانية.» (info) / "Request declined" "We told her why and suggested other times." (patient gender: the Bookings toast already handles him/her — reuse).
- Foot outline «كل الطلبات الجديدة» / "All new requests" → `/bookings`.
- Empty (0 requests): Empty block icon timer-1 «ما فيه طلبات تنتظر ردك» / «أول ما يوصل طلب جديد من نبضي بيطلع هنا.» — "No requests waiting for you" / "New Nabdi requests show up here as soon as they arrive." (builder copy).

**Chart card** (`portal/channel-bar-chart.jsx`, `ChannelBarChart({ title, total, data, shares, note, footer, trackHeight })`)
- «الحجوزات آخر 7 أيام» / "Bookings, last 7 days"; total «{n} حجز» / "{n} bookings" (drawn 229).
- Legend «نبضي 58%» «أونلاين 27%» «حضوري 15%» / "Nabdi 58% · Online 27% · Walk-in 15%" — from `org.channels` shares (58/27/15 ✓) or computed from the 7 days (Q2; recommend computed once data exists).
- Bars oldest → today; RTL oldest on the right. Labels «الإثنين … السبت», today «اليوم» (primary colour) / "Mon … Sat", "Today". Closed day: «مقفل» / "Closed".
- Note «الجمعة مقفل في فرع العزيزية. اليوم لين الحين {n} حجز.» / "Friday is closed at Al Aziziyah. Today so far: {n} bookings." (branch name and closed day from working days).
- Foot outline «تقرير القنوات» / "Channels report" → `/finance/statements` (has `charts.byChannel`). Only with `reports` access.

### 2.4 Row 2

**Today's appointments**
- «مواعيد اليوم» + «{n} موعد» / "Today's appointments" + "{n} appointments" (live 24).
- Rows: time (LTR `<bdi>`) · name · «{service} · {doctor} · {channel}» · status badge. Badge labels reuse Bookings: «ما حضر» destructive / "No-show"; «مع الطبيب» primary / "With the doctor"; «وصلت»/«وصل» success / "Arrived"; «مؤكد» secondary / "Confirmed".
- Drawn rows (replace by live): 8:40 ص فيصل القرني «كشف باطنية · د. سعد الدوسري · أونلاين» ما حضر; 9:00 محمد القحطاني «علاج طبيعي للركبة · د. خالد المطيري · نبضي» مع الطبيب; 9:20 نورة الدوسري «كشف جلدية · د. ريم الزهراني · نبضي» وصلت; 9:40 عبدالله الحربي «تنظيف أسنان · د. نوف الشهري · حضوري» مؤكد; 10:00 هيفاء السبيعي «كشف أطفال · د. فيصل العمري · نبضي» مؤكد; 10:20 سلطان الغامدي «رنين مغناطيسي للركبة · الأشعة · أونلاين» مؤكد. EN lines: "Internal medicine · Dr. Saad Al-Dosari · Online", "Knee physiotherapy · Dr. Khalid Al-Mutairi · Nabdi", "Dermatology · Dr. Reem Al-Zahrani · Nabdi", "Teeth cleaning · Dr. Nouf Al-Shehri · Walk-in", "Paediatrics · Dr. Faisal Al-Omari · Nabdi", "Knee MRI · Imaging · Online".
- Row click → `/bookings/{id}`.
- Foot: outline «افتح التقويم» (calendar-1) / "Open the calendar" → `/bookings/calendar?view=day`; primary «حضور اليوم» / "Today's check-ins" → `/bookings/check-ins`.
- Empty: «ما فيه مواعيد اليوم» / "No appointments today" (builder copy) + «حجز جديد».

**Home care today**
- «الرعاية المنزلية اليوم» / "Home care today".
- 4 minis: {16} «زيارة اليوم» / "Visits today"; {5} «خلصت» / "Done"; {3} warning «بانتظار التوزيع» / "Awaiting assignment"; {1} destructive «متأخرة» / "Late".
- Late strip (clock): «{first} متأخر {n} دقيقة» / «زيارة {id} · وصّلنا للمريض رابط التتبع» — "{first} is {n} minutes late" / "Visit {id} · the patient has the tracking link". Live: «نواف متأخر 12 دقيقة», NB-HV-4821. If tracking not sent: second line «زيارة {id} · ما وصله رابط التتبع» / "Visit {id} · no tracking link sent yet" (builder copy). Hidden when nobody is late.
- «الممارسين اليوم» / "Practitioners today": name · specialty · «{done} من {total} زيارات» / "{done} of {total} visits" + load bar. Live top 3 (Q9).
- Foot: outline «افتح التوزيع» / "Open dispatch" → `/home-care`; primary «وزّع تلقائي» (magic-star) / "Auto-assign" → `AutoAssignDialog` (Q11). Primary disabled when 0 awaiting.

### 2.5 Row 3

**Needs your attention** («يحتاج انتباهك» + badge {n} / "Needs your attention"). Row = IconTile (start) · title · sub · chevron (end, RTL-mirrored).

| Kind | Tone / icon | Drawn AR / EN | Live text |
|---|---|---|---|
| conflict | destructive / danger | «تعارض في جدول د. خالد المطيري» / «الثلاثاء 6 رجب · مداوم في فرع الملز بنفس الوقت» — "Schedule conflict for Dr. Khalid Al-Mutairi" / "Tue 6 Rajab · on duty at Al Malaz branch at the same time" | «… مداوم في فرع النسيم بنفس الوقت» / "… on duty at Al Naseem branch at the same time" |
| paused | warning / timer-1 | «فرع الشرائع موقف الاستقبال» / «لين 10 رجب · حجوزات نبضي مقفلة هناك» — "Al Sharaie branch is paused" / "Until 10 Rajab · Nabdi bookings are off there" | same ✓ (resumeAt 2026-12-19) |
| refund | warning / empty-wallet | «طلب استرجاع من فهد س.» / «100.00 ر.س · تنظيف أسنان · رد خلال يومين» — "Refund request from Fahd S." / "SAR 100.00 · Teeth cleaning · reply within 2 days" | «طلب استرجاع من منيرة غ.» / «150.00 ر.س · سحب عينة دم بالبيت · رد خلال يومين» (due 15 Dec 08:40) |
| reviews | warning / star-1 | «تقييمين بانتظار ردك» / «أقربها باقي له 43 ساعة» — "2 reviews awaiting your reply" / "The nearest has 43 hours left" | «… أقربها باقي له 28 ساعة» |
| service | success / tick-circle | «نبضي وافقت على خدمة جديدة» / «محلول وريدي بالبيت · 220.00 ر.س · صارت ظاهرة» — "Nabdi approved a new service" / "IV drip at home · SAR 220.00 · now visible" | SL-2 «رنين مغناطيسي للركبة · {price} ر.س · صارت ظاهرة» (Q12) |

Plurals: reviews 1 «تقييم واحد بانتظار ردك», 2 «تقييمين …», 3+ «{n} تقييمات …». Refund name format = first name + last initial «منيرة غ.» (as drawn «فهد س.»).

**Reviews card**: «التقييمات» / "Reviews"; big 4.6 + stars + «من 1,284 تقييم» / "from 1,284 reviews"; latest «{name} · {date}» + text (clamp 3) — live «سلمى ش. · 4 رجب»; rows «نسبة الرد» 92% / "Reply rate"; «بانتظار ردك» 2 / "Awaiting your reply"; «تحت المراجعة بنبضي» 1 / "Under Nabdi review". Foot «ردّ على التقييمات» (message-text) / "Reply to reviews" → `/reviews?tab=awaiting`.

**Money card**: «الفلوس» / "Money"; «{amount} ر.س» / "SAR {amount}" (live 2,464.50) «تسوية هالأسبوع · تنزل الأحد 11 رجب» / "This week's settlement · paid Sun 11 Rajab"; rows «محجوز لجلسات جاية» (35,490.00) / "Held for upcoming sessions"; «استرجاعات آخر 30 يوم» 1,230.00 / "Refunds, last 30 days"; «طلبات استرجاع مفتوحة» 1 / "Open refund requests"; strip «فاتورة نبضي الشهرية · 1,265.00 ر.س» / «عمولة الدفع بالعيادة، تنخصم من تسوية 11 رجب» — "Monthly Nabdi invoice · SAR 1,265.00" / "Pay-at-clinic commission, deducted from the 11 Rajab settlement". Foot «افتح التسويات» (wallet-money) / "Open settlements" → `/finance`.

### 2.6 Empty (setup) — 59:6342 / EN 61:9842

- Greeting row without actions: «أهلًا يا سارة» / «مستشفى طيبة · حسابكم جديد في نبضي» — "Welcome, Sarah" / "Taiba Hospital · your Nabdi account is new". Sidebar counters hidden.
- Setup card (724): «جهّزوا حسابكم عشان تطلعون للمرضى» + badge «{done} من 5» / "Get set up so patients can find you" "{done} of 5"; body «كمّلوا الخطوات الإلزامية وتطلع منشأتكم في تطبيق نبضي وتبدأ توصلكم الحجوزات. تقدرون ترجعون لها أي وقت.» / "Finish the required steps and your facility appears in the Nabdi app and starts getting bookings. You can come back to them any time."; Progress {pct}%.
  1. «بيانات المنشأة» «الاسم والشعار والترخيص وطرق التواصل» — done: success badge «خلصت» + tick / "Facility details" "Name, logo, licence and contact details" "Done". Not done: outline «كمّل البيانات» / "Finish details" → `/settings` (builder copy).
  2. «أضف خدماتك وأسعارك» «نبضي تراجع الخدمات الجديدة خلال يومين عمل» — primary «أضف خدمة» / "Add your services and prices" "Nabdi reviews new services within 2 working days" "Add a service" → `/services` + open `AddServiceSheet` (`?add=1`, new param) or just `/services`.
  3. «حدد أيام وساعات العمل» «لكل فرع، مع مدة الموعد وقواعد الإلغاء» — outline «جهّز الجدول» / "Set working days and hours" "Per branch, with slot length and cancellation rules" "Set up the schedule" → `/schedule`.
  4. «أضف الحساب البنكي» «عشان توصلكم التسويات كل أحد» — «أضف الحساب» / "Add your bank account" "So settlements reach you every Sunday" "Add the account" → `/settings/bank`.
  5. «ادعُ فريقك» «اختياري · الاستقبال والأطباء والمحاسب» — «ادعُ مستخدم» / "Invite your team" "Optional · front desk, doctors and accountant" "Invite a user" → `/settings/users`.
  The first not-done step's button is primary; the rest outline (as drawn).
- Help card (380): «تحتاجون مساعدة؟» / "Need a hand?"; عبدالله الشهري «مدير حسابكم في نبضي» (avatar «عش») / Abdullah Al-Shehri "Your Nabdi account manager" (AS); «يساعدكم في تجهيز الخدمات والأسعار ويرد خلال ساعات العمل.» / "Helps you set up services and prices and replies during working hours."; tip «جولة سريعة في البوابة» «دقيقتين تعرفون فيها وين كل شي.» / "A quick tour of the portal" "Two minutes to find your way around."; «أكثر الأسئلة عند البداية» / "Common first questions": «كيف أضيف خدمة وسعرها؟», «كيف تنحسب عمولة نبضي؟», «متى تنزل التسويات بحسابي؟» / "How do I add a service and its price?", "How is the Nabdi commission worked out?", "When do settlements reach my account?" (→ Q28); foot outline «كلّم مدير الحساب» (call) / "Contact your manager" (Q29) + primary «ابدأ الجولة» (teacher) / "Start the tour" → tour `firstDay`.

### 2.7 Error — 59:6790

Danger icon 56; title «ما قدرنا نجيب ملخص اليوم» + body (already in `dashboard.json`); outline «كلّم الدعم» (headphone) → `/help?support=1`; primary «جرّب مرة ثانية» (refresh) → `reset()`. = `ErrorWithIcon ns="dashboard"` ✓. A single card read failing does **not** fail the page: that card shows a small inline error with «جرّب مرة ثانية» (builder copy: «ما قدرنا نجيب هالجزء» / "We couldn't load this part").

### 2.8 Loading — 59:5749

Greeting skeleton, 4 stat skeletons, 2 rows × 2 card skeletons = `StateSkeleton kind="dashboard"` ✓ (Q26).

### 2.9 Tours (32 + firstDay)

Registry `src/lib/domain/tours.js`. Roles column = full roles · partial (Q18). Start = start route. Steps: `anchor` = `data-tour` id (§2.10); file = where the anchor goes. Titles are builder copy (not in Figma), shown here as proposals in Saudi tone; bodies are written by the builders and listed for the user.

| id | key | AR title / EN title | Roles | Start | Steps (anchor → file · element) |
|---|---|---|---|---|---|
| 0 | firstDay | «أول يوم في البوابة» / "Your first day in the portal" | all | `/` | 1 `nav` → portal-sidebar · nav list; 2 `branch-switcher` → branch-switcher · trigger; 3 `bookings-status` → bookings-status · switch (admin only); 4 `notifications-bell` → portal-header · bell; 5 `user-menu` → user-menu · trigger; 6 `nav-help` → sidebar · Help item |
| 1 | pause-bookings | «وقّف استقبال الحجوزات» / "Pause bookings" | admin | `/` | 1 `bookings-status` → bookings-status · switch; 2 `pause-options` → pause-dialog · RadioGroup; 3 `pause-confirm` → pause-dialog · primary; 4 `paused-banner` → portal-header/shell · warning banner «رجّع الاستقبال» (skip if not paused) |
| 2 | reply-request | «اقبل أو اعتذر عن طلب نبضي» / "Accept or decline a Nabdi request" | admin, receptionist | `/bookings` | 1 `tab-requests` → page-top · tab; 2 `request-countdown` → request-card · CountdownChip (first card); 3 `request-accept` → request-card · Accept; 4 `request-decline` → request-card · Decline; 5 `decline-reasons` → decline-dialog · RadioGroup (only if opened) |
| 3 | new-booking | «احجز موعد جديد» / "Book a new appointment" | admin, receptionist | `/bookings` | 1 `page-primary` → page-top · «حجز جديد»; 2 `booking-patient` → booking-steps · PatientStep search; 3 `booking-service` → ServiceStep list; 4 `booking-doctor` → DoctorStep list; 5 `booking-time` → TimeStep slots; 6 `booking-confirm` → ConfirmStep primary |
| 4 | reschedule-cancel | «غيّر الموعد أو ألغه» / "Reschedule or cancel" | admin, receptionist | `/bookings/list` | 1 `tab-list` → tab; 2 `booking-row` → list view · first row; 3 `page-secondary` → `/bookings/:id` «غيّر الموعد»; 4 `booking-cancel` → detail-view · cancel button; 5 `cancel-reason` → cancel-dialog · reason |
| 5 | check-in | «سجّل حضور مريض» / "Check a patient in" | admin, receptionist | `/bookings/check-ins` | 1 `tab-checkIns` → tab; 2 `board-expected` → board · Expected column; 3 `board-checkin` → board · first card check-in; 4 `checkin-code` → check-in-dialog · OTP field; 5 `board-waiting` → board · Waiting column |
| 6 | no-show | «سجّل إن المريض ما حضر» / "Mark a no-show" | admin, receptionist, doctor | `/bookings/check-ins` | 1 `board-expected`; 2 `board-noshow` → board · no-show button (shows after 15 min); 3 `noshow-confirm` → no-show-dialog · primary |
| 7 | case-plan | «افتح حالة وسوّ خطة علاج» / "Open a case and build a plan" | admin, doctor · receptionist (open case only) | `/bookings/check-ins` | 1 `board-insession` → board · In session column; 2 `board-case` → board · «افتح الحالة»; 3 `plan-add` → case-view · plan.add (need full); 4 `plan-table` → plan-table · table (full); 5 `page-secondary` → `/bookings/cases/:id` «احفظ مسودة» (full); 6 `page-primary` → «ارسل الخطة» (full) |
| 8 | pay-at-clinic | «الدفع في العيادة» / "Pay at the clinic" | admin, receptionist, accountant | `/bookings/cases/:id/pay` (first open case) | 1 `pay-code` → pay-view · payment code block; 2 `pay-newcode` → pay-view · new code; 3 `pay-cash` → pay-view · «سجّل كاش»; 4 `cash-amount` → record-cash-dialog · amount field |
| 9 | working-days | «أيام وساعات العمل» / "Working days and hours" | admin | `/schedule` | 1 `tab-workingDays`; 2 `hours-day` → working-days-view · first day row; 3 `hours-special` → special.add; 4 `page-primary` → «احفظ التغييرات» |
| 10 | staff-schedules | «جداول الطاقم والمناوبات» / "Staff schedules and shifts" | admin | `/schedule/staff` | 1 `tab-staff`; 2 `staff-grid` → staff-week-view · grid; 3 `page-primary` → «أضف دوام»; 4 `shift-form` → shift-sheet · body; 5 `page-secondary` → «انسخ الأسبوع اللي فات» |
| 11 | slot-rules | «قواعد المواعيد» / "Booking rules" | admin | `/schedule/rules` | 1 `tab-rules`; 2 `rule-card` → rules-view · first RuleCard; 3 `rule-slot-add` → slot.addClinic; 4 `page-primary` → «احفظ القواعد» |
| 12 | leave-holidays | «الإجازات والعطل» / "Leave and holidays" | admin · all staff (request only) | `/schedule/leave` | 1 `tab-leave`; 2 `page-primary` → «أضف إجازة» (all); 3 `leave-table` → leave-table · table; 4 `leave-approve` → leave-table · RowActions approve (full); 5 `page-secondary` → «أضف عطلة» (full); 6 `holidays` → holidays · list (full) |
| 13 | schedule-conflict | «حل تعارض في الجدول» / "Resolve a schedule conflict" | admin | `/schedule/staff?week=2026-12-13` | 1 `staff-conflict` → staff-week-view · conflict cell/banner; 2 `conflict-options` → resolve-conflict-dialog · options; 3 `conflict-confirm` → dialog primary |
| 14 | edit-service | «أضف خدمة أو عدّل سعرها» / "Add or edit a service" | admin · coordinator (home services) | `/services` | 1 `tab-mine`; 2 `page-primary` → «أضف خدمة»; 3 `service-sheet` → overlays · AddServiceSheet body; 4 `service-menu` → catalog-view · ServiceRowMenu; 5 `tab-pending` → tab (review within 2 working days) |
| 15 | hide-service | «اخفِ خدمة أو أظهرها» / "Hide or show a service" | admin, coordinator | `/services` | 1 `service-visible` → catalog-view · VisibleSwitch (first row); 2 `service-menu` → ServiceRowMenu · menu.hide; 3 `tab-log` → tab |
| 16 | dispatch | «وزّع زيارات اليوم» / "Dispatch today's visits" | admin, coordinator | `/home-care` | 1 `tab-dispatch`; 2 `dispatch-awaiting` → dispatch-view · AwaitingCard; 3 `dispatch-assign` → AwaitingCard first row assign → assign-dialog; 4 `page-primary` → «وزّع تلقائي»; 5 `dispatch-map` → MapCard; 6 `dispatch-practitioners` → PractitionersCard |
| 17 | substitute | «بدّل الممارس» / "Assign a substitute" | admin, coordinator | `/home-care/visits/NB-HV-4822` (first assigned) | 1 `visit-practitioner` → visit/detail-view · PractitionerCard; 2 `page-primary` → «غيّر الممارس»; 3 `substitute-channels` → overlays · SubstituteDialog channels; 4 `visit-timeline` → TimelineCard |
| 18 | track-visit | «تابع الزيارة لحظة بلحظة» / "Track a visit live" | admin, coordinator · field (own) | `/home-care/visits` | 1 `tab-visits`; 2 `visit-row` → visits-view · first row; 3 `visit-timeline` → TimelineCard; 4 `visit-sendlink` → SendLinkCard |
| 19 | visit-status | «حدّث حالة زيارتك» / "Update your visit status" | field | `/home-care/visits` | (Q17) 1 `tab-visits`; 2 `visit-row`; 3 `visit-timeline`; 4 `visit-sendlink`; centred info step about the patient code |
| 20 | care-plans | «خطط الرعاية» / "Care plans" | admin, coordinator, doctor | `/home-care/plans` | 1 `tab-plans`; 2 `plan-card` → plans-view · PlanCard; 3 `page-primary` → «خطة جديدة»; 4 `plan-sessions` → plan-detail-view · sessions table; 5 `page-secondary` → `/home-care/plans/:id` «وقّف الخطة» |
| 21 | practitioners | «الممارسين» / "Practitioners" | admin, coordinator | `/home-care/practitioners` | 1 `tab-practitioners`; 2 `practitioner-row` → practitioners-view · first row; 3 `practitioner-licence` → licence badge; 4 `page-primary` → «أضف ممارس» |
| 22 | settlement | «راجع التسوية الأسبوعية» / "Review the weekly settlement" | admin, accountant | `/finance` | 1 `tab-settlements`; 2 `settle-weeks` → settlements-view · WeeksCard; 3 `settle-bank` → BankCard; 4 `settle-pdf` → PdfButton; 5 `page-secondary` → `/finance/settlements/:id` «بلّغ عن مشكلة» |
| 23 | invoices | «الفواتير وإرسالها للمريض» / "Invoices and sending them" | admin, receptionist, accountant | `/finance/invoices` | 1 `tab-invoices`; 2 `invoice-row` → invoices-view · first row; 3 `invoice-actions` → row-actions · menu; 4 `page-primary` → `/finance/invoices/:id` «ارسل للمريض»; 5 `send-channels` → send.jsx · channels |
| 24 | refund | «طلبات الاسترجاع» / "Refunds" | admin, accountant | `/finance/payments` | 1 `tab-payments`; 2 `refund-request` → payments-view · RequestCard; 3 `refund-approve` → RequestCard approve; 4 `refund-form` → refund-dialog · amount/reason |
| 25 | reports | «التقارير المالية» / "Financial reports" | admin, accountant | `/finance/statements` | 1 `tab-statements`; 2 `report-range` → statements-view · period control; 3 `report-channels` → byChannel ChartCard; 4 `page-primary` → «نزّل الكشف»; 5 `statement-format` → statement-dialog · format |
| 26 | reply-review | «ردّ على تقييم» / "Reply to a review" | admin · doctor (own) | `/reviews?tab=awaiting` | 1 `tab-awaiting`; 2 `review-card` → review-card · first card; 3 `review-reply` → ReviewActions card.reply; 4 `review-composer` → composer · textarea + send |
| 27 | report-review | «بلّغ عن تقييم» / "Report a review" | admin | `/reviews` | 1 `review-card`; 2 `review-report` → ReviewActions card.report; 3 `report-reason` → reviews/overlays · ReportDialog reasons; 4 `tab-reported` → tab |
| 28 | facility | «بيانات المنشأة والفروع والعيادات» / "Facility, branches and clinics" | admin | `/settings` | 1 `settings-nav` → settings-nav · card / «القسم» Select; 2 `facility-preview` → facility-view · Nabdi preview; 3 `branch-menu` → `/settings/branches` branches-view · RowMenu; 4 `clinic-visible` → `/settings/clinics` clinics-view · VisibilitySwitch |
| 29 | users-permissions | «ادعُ مستخدم وحدد صلاحياته» / "Invite a user and set permissions" | admin | `/settings/users` | 1 `users-invite` → users-view · invite button; 2 `users-table` → users-view · table; 3 `permissions-link` → users-view · permissions link; 4 `permissions-matrix` → `/settings/users/permissions` permissions-view · matrix |
| 30 | contract-bank | «العقد والحساب البنكي» / "Contract and bank account" | admin · accountant (read) — **read partial excluded by Q18 → admin only** | `/settings/contract` | 1 `contract-rates` → contract-view · commission table; 2 `bank-account` → `/settings/bank` bank-view · AccountCard; 3 `bank-change` → AccountCard change button; 4 `bank-methods` → MethodsCard |
| 31 | booking-channels | «قنوات الحجز» / "Booking channels" | admin | `/settings/channels` | 1 `channel-card` → channels-view · ChannelCard (Nabdi); 2 `channel-branch` → per-branch switch; 3 `channel-copy` → CopyLink |
| 32 | notification-prefs | «إعدادات التنبيهات» / "Notification settings" | admin · all (own) | `/settings/notifications` | 1 `prefs-scope` → prefs-view · ScopeToggle (admin; skip for own); 2 `prefs-matrix` → Matrix; 3 `prefs-quiet` → QuietCard |

Step total = 132 (firstDay 6 + tours 1–32 = 126).
Minutes per tour (shown in Help): 2 for ≤ 4 steps, 3 for 5–6 steps (firstDay 3 as in Wave 6).
Copy keys: `tours.<key>.title`, `tours.<key>.steps.<n>.title|body`, `tours.ui.{next,back,close,done,stepOf,partial.<scope>}`, `tours.roles.*` reuse ROLE_LABELS. Engine copy (proposal): «التالي» / "Next", «رجوع» / "Back", «سكّر الجولة» / "Close tour", «خلصت» / "Done", «خطوة {n} من {total}» / "Step {n} of {total}", toast on finish «خلصت الجولة» «تقدر ترجع لها من المساعدة أي وقت.» / "Tour finished" "You can replay it from Help any time." Body example (tone): «اضغط هنا عشان تقبل الطلب قبل ما تخلص المهلة.» / "Tap here to accept the request before time runs out."

Data the steps need: tours 4, 7, 8, 17, 20, 22, 23 open a detail route; the registry gives `route: (ctx) => …` resolved on the server in `tourStart` from live data (first list row; e.g. 8 → the first case with `pay` open, 17 → first `assigned` visit NB-HV-4822, 13 → `?week=2026-12-13`). No row → that step is centred with a note «ما فيه {x} الحين، بس هنا بيطلع» / "Nothing here right now, but this is where it shows" (builder copy).

### 2.10 `data-tour` anchors

**Generic (shell + page top, one edit each, cover ~60 of 132 steps):**

| Pattern | Where | Element |
|---|---|---|
| `nav`, `nav-<module>` | `portal/portal-sidebar.jsx` (`PortalNavItem`) / `nabdi/sidebar-item.jsx` | nav list; each item (`nav-dashboard`, `nav-bookings`, … `nav-help`) |
| `branch-switcher` | `portal/branch-switcher.jsx` | trigger |
| `bookings-status` | `portal/bookings-status.jsx` | header switch / pill |
| `notifications-bell` | `portal/portal-header.jsx` | bell button |
| `user-menu` | `portal/user-menu.jsx` | trigger |
| `paused-banner` | shell banner (where «رجّع الاستقبال» renders) | banner |
| `tab-<value>` | `portal/page-top.jsx` `TabsRow` | each tab (values from `routes.js`: requests, calendar, list, checkIns, workingDays, staff, rules, leave, mine, pending, log, dispatch, visits, plans, practitioners, settlements, invoices, payments, statements, all, awaiting, reported, unread) |
| `page-primary`, `page-secondary`, `page-export` | `portal/page-top.jsx` `PageActions` (+ compact round primary keeps `page-primary`) | buttons |
| `greeting-primary`, `greeting-secondary` | `pages/dashboard/dashboard-top.jsx` / `GreetingRow` | buttons |

Tab values clash between modules (`all` in reviews + notifications) — harmless, only one page is mounted.

**Module anchors (71)**, grouped by folder → builder:

- Shell (`portal/pause-dialog.jsx`): `pause-options`, `pause-confirm`.
- Bookings (`portal/bookings/**`): `request-countdown`, `request-accept`, `request-decline` (request-card); `decline-reasons` (decline-dialog); `booking-patient`, `booking-service`, `booking-doctor`, `booking-time`, `booking-confirm` (booking-steps); `booking-row` (list view); `booking-cancel` (detail-view); `cancel-reason` (cancel-dialog); `board-expected`, `board-waiting`, `board-insession`, `board-checkin`, `board-noshow`, `board-case` (board); `checkin-code` (check-in-dialog); `noshow-confirm` (no-show-dialog); `plan-add` (case-view); `plan-table` (plan-table); `pay-code`, `pay-newcode`, `pay-cash` (pay-view); `cash-amount` (record-cash-dialog). = 26
- Schedule (`portal/schedule/**`): `hours-day`, `hours-special`, `staff-grid`, `staff-conflict`, `shift-form`, `conflict-options`, `conflict-confirm`, `rule-card`, `rule-slot-add`, `leave-table`, `leave-approve`, `holidays`. = 12
- Services (`portal/services/**`): `service-sheet`, `service-menu`, `service-visible`. = 3
- Home care (`portal/home-care/**`): `dispatch-awaiting`, `dispatch-assign`, `dispatch-map`, `dispatch-practitioners`, `visit-practitioner`, `visit-timeline`, `visit-sendlink`, `substitute-channels`, `visit-row`, `plan-card`, `plan-sessions`, `practitioner-row`, `practitioner-licence`. = 13
- Finance (`portal/finance/**`): `settle-weeks`, `settle-bank`, `settle-pdf`, `invoice-row`, `invoice-actions`, `send-channels`, `refund-request`, `refund-approve`, `refund-form`, `report-range`, `report-channels`, `statement-format`. = 12
- Reviews (`portal/reviews/**`): `review-card`, `review-reply`, `review-composer`, `review-report`, `report-reason`. = 5
- Settings (`portal/settings/**`, `pages/settings/settings-nav.jsx`): `settings-nav`, `facility-preview`, `branch-menu`, `clinic-visible`, `users-invite`, `users-table`, `permissions-link`, `permissions-matrix`, `contract-rates`, `bank-account`, `bank-change`, `bank-methods`, `channel-card`, `channel-branch`, `channel-copy`, `prefs-scope`, `prefs-matrix`, `prefs-quiet`. = 18

Totals: shell 2 (lead, plumbing) + module 89 = bookings 26 + schedule 12 + services 3 (builder B, 41) + home care 13 + finance 12 + reviews 5 + settings 18 (builder C, 48).

Rule for list anchors: only the **first** row / card gets the id (`data-tour={i === 0 ? 'request-accept' : undefined}`), so `querySelector` is unique.

---

## 3. Overlays

| Overlay | Figma | Code to reuse | Notes |
|---|---|---|---|
| Decline | 59:7135 / EN 62:8412 | `bookings/requests/decline-dialog.jsx` | Title «ترفض طلب {name}؟» / "Decline {name}'s request?"; body «نبلّغها بالسبب ونقترح عليها أوقات ثانية متاحة.» / "We'll tell her why and suggest other open times."; «وش السبب؟» radios «ما فيه وقت متاح عند الطبيب» / «الطبيب في إجازة» / «الخدمة ما تتوفر في هالفرع» / «سبب ثاني»; «ملاحظة للمريضة» placeholder «اكتب لها كلمة (اختياري)»; «تراجع» / "Go back" + destructive «ارفض الطلب» / "Decline request". Same as Bookings ✓ |
| Check-in | 59:7154 / EN 62:8492 | `bookings/check-ins/check-in-dialog.jsx` (`lookup` mode) | «سجّل حضور المريض» / "Check in a patient"; «امسح رمز الحجز من جوال المريض أو اكتبه.»; scanner «وجّه الكاميرا على الرمز», «أو», «رمز الحجز (6 أرقام)»; «تراجع» + «سجّل الحضور» / "Go back" · "Check in". |
| Auto-assign | not drawn on 5:3 | `home-care/dispatch/auto-assign-dialog.jsx` | Q11 |
| Support (manager) | Help 2029:8528 | Help `SupportDialog` | Q29 |
| Article sheet | Help 2029:8681 | `help/article-sheet.jsx` | Q28 |
| Tours list Sheet | not drawn | DS Sheet | Q20 (user) |
| Tour popover | not drawn | DS Popover | Q23–Q25 |

## 4. Toasts

| Toast | Figma | Copy | Source |
|---|---|---|---|
| Accepted | 59:7175 / 62:8547 | «قبلت الحجز» «أرسلنا التأكيد للمريض.» / "Booking accepted" "We sent the confirmation to the patient." | reuse `bookings.json` |
| Declined (info) | 59:7178 / 62:8577 | «رفضت الطلب» «بلّغنا المريضة بالسبب واقترحنا أوقات ثانية.» / "Request declined" "We told her why and suggested other times." | reuse |
| Checked in | 59:7181 / 62:8604 | «سجّلنا حضور {name}» «صار في قائمة الانتظار عند {doctor}.» / "{name} checked in" "He's now waiting for {doctor}." (drawn: عمر باوزير, د. ريم) | reuse |
| Auto-assign | – | reuse home-care toast | reuse |
| Tour started | Help (Wave 6) | «الجولة بتبدأ» | exists |
| Tour finished | – | «خلصت الجولة» «تقدر ترجع لها من المساعدة أي وقت.» / "Tour finished" "You can replay it from Help any time." | new (builder) |

Memory rule: no «تم» anywhere.

## 5. States, links, final pass

### 5.1 States

| State | Trigger | Render |
|---|---|---|
| Loading | Suspense | `StateSkeleton kind="dashboard"`; per-card Suspense optional (each card has its own skeleton block) |
| Home | data | §2 |
| Empty (setup) | Q16 or `?state=empty` | §2.6 |
| Error (page) | `dashboardFor` throws / `?state=error` | `ErrorWithIcon ns="dashboard"` |
| Card error | one sub-read throws | inline card error (§2.7) |
| Card empty | 0 rows | §2.3–2.5 empties |
| 768 | breakpoint | §1.2 |
| Coordinator / field | Q6 | user decision |

### 5.2 Cross-page links (brief §5d + DESIGN_LOG 122 / 124)

| # | From | To | Status |
|---|---|---|---|
| 1 | Dashboard greeting «حجز جديد» | `/bookings/new` | **works** (DashboardTop) |
| 2 | Dashboard greeting «سجّل حضور مريض» | CheckInDialog | **missing** (no handler) |
| 3 | Awaiting «كل الطلبات الجديدة» | `/bookings` | missing (card not built) |
| 4 | Awaiting row | `/bookings?request=<id>` (`useFocusParam('request')` exists) | missing |
| 5 | Chart «تقرير القنوات» | `/finance/statements` | missing |
| 6 | Today «افتح التقويم» | `/bookings/calendar?view=day` | missing |
| 7 | Today «حضور اليوم» | `/bookings/check-ins` | missing |
| 8 | Today row | `/bookings/<id>` | missing |
| 9 | Home care «افتح التوزيع» / «وزّع تلقائي» | `/home-care` / AutoAssignDialog | missing |
| 10 | Home care late strip | `/home-care/visits/NB-HV-4821` | missing |
| 11 | Alert conflict | `/schedule/staff?week=2026-12-13` (`sp.week` read exists) | missing |
| 12 | Alert paused | `/settings/branches` | missing |
| 13 | Alert refund | `/finance/payments?request=RQ-0001` (focus exists) | missing |
| 14 | Alert reviews / «ردّ على التقييمات» | `/reviews?tab=awaiting` (`?review=` focus exists) | missing |
| 15 | Alert service | `/services/log` (approved) · `/services/pending` (pending) | missing |
| 16 | Money «افتح التسويات» | `/finance` | missing |
| 17 | Empty steps 1–5 | `/settings` · `/services` · `/schedule` · `/settings/bank` · `/settings/users` | missing |
| 18 | Empty «ابدأ الجولة» / Help «جولة سريعة» / Help tours «ابدأ» | tour engine | **partial**: `help/tour-start` stores pending + navigates, no steps run |
| 19 | Empty FAQ rows | `/help?article=<id>` | **wrong**: Help has no `?article=` param (Q28) |
| 20 | Empty «كلّم مدير الحساب» | Support dialog | missing |
| 21 | Error «كلّم الدعم» | `/help?support=1` | works |
| 22–30 | Notification actions (`notifications.js` `hrefOf`): `/bookings?request=`, `/home-care/visits/`, `/reviews?tab=awaiting&review=`, `/finance/settlements/`, `/finance/payments?request=`, `/schedule/staff?week=`, `/services/log`, `/settings/users`, `/settings/bank` | | works (9) |
| 31 | Reviews empty → Settings | `/settings` | works |
| 32 | «كلّم الدعم» `SupportButton` anywhere | `/help?support=1` | works |
| 33 | Branch menu «ساعات العمل» | `/schedule?branch=` | works |
| 34 | Branch switcher manage | `/settings/branches` | works |
| 35 | User menu → notification settings | `/settings/notifications` | works |
| 36 | Notifications page «إعدادات التنبيهات» | `/settings/notifications` | works |

Count: works 17 (#1, #21, #22–30, #31–36), missing 17 (#2–17, #20), partial / wrong 2 (#18 tours, #19 `?article=`).
Note on 11: the staff week opens on the week but doesn't highlight the conflict cell; add `&conflict=<id>` focus (lead, small) or accept.

### 5.3 `design-sync.json`

Today: keys `$comment, dsSource, figmaFiles, tokens, icons, sets (77), local (19), frames (41)`; frames = file C page 2002:4 only.
To add (final pass), from DESIGN_LOG 129–185 and the brief §5c table, verify each id with `get_metadata`:

| File / page | Frames to add (AR 1440 / 768 + EN twins) |
|---|---|
| A 0:1 Shell | expanded 9:54, collapsed 9:2808, rail tooltip 9:3376, tablet rail 9:3815, tablet overlay 9:4225, paused 11:2092, pause dialog 11:2781, branch switcher 12:2528, user menu 12:2529, toasts 12:2530 / 12:2531 |
| A 5:2 Bookings / Cases | 6 tab screens + detail + new booking + 3 states + 5 overlays + case draft / sent / pay + 2 states + 5 overlays (ids in brief §5c) |
| A 5:3 Dashboard | §1.2 (Home ×4, Loading, Empty, Error, Decline, Check-in, toasts) |
| B 2003:2 Schedule | 4 tabs + doctor schedule + 3 states + overlays 2013:3881…2015:4997 |
| B 2003:3 Services | 3 tabs + detail + 3 states + overlays 2021:3127…4257 |
| B 2003:4 Home care | 4 tabs + visit + plan + 3 states + overlays 2031:4365…2035:5834 |
| C 2002:2 Finance | 4 tabs + 2 details + 3 states + overlays 2010:4366…5430 |
| C 2002:3 Reviews | 3 tabs + 3 states + 4 overlays |
| C 2002:4 | done (41) |

`code:[…]` = the page file + main view component(s) for each frame (e.g. Dashboard Home → `src/app/[locale]/(app)/(dashboard)/page.jsx`, `src/components/portal/dashboard/*`).

---

## 6. Data

### 6.1 New server read `src/lib/server/dashboard.js`

```
dashboardFor(s) → {
  setup: { done, steps: [{ key, done, href }] },          // Q16
  kpis: { today?, awaiting?, acceptance?, settlement? },   // undefined = hidden for role
  awaiting?: { total, rows: [3 nearest] },
  chart?: { days: [{ date, label, closed, nabdi, online, walkin }], total, shares, closedNote },
  today?: { count, rows: [6] },
  homeCare?: { minis, late?, practitioners: [3] },
  alerts: [{ kind, tone, icon, title, sub, href? }],
  reviews?: { avg, count, latest, replyRate, awaiting, underReview },
  money?: { week, payday, held, refunds30, openRequests, nabdiInvoice },
}
```

- **No `refuseTo`** inside: call module reads only after `canReadBookings(s)` / `access(...) !== 'none'` + `!hiddenModulesFor(s).includes(m)`; or split the guarded reads into `requestsForUnguarded` used by both (lead picks; the Requests page keeps its redirect).
- Reuse: `requestsFor`, `requestStats` (Bookings), `todayFor`, `homeCareToday`, `staffWeekFor(...).conflicts`, branches, `refundRequests`, `reviewSummary`, `financeSummary`, `serviceLog`.
- Field: page redirects before reading (Q6).

### 6.2 Drawn vs live (Al Aziziyah, admin, 2026-12-13 10:40)

| Item | Drawn | Live | Diff |
|---|---|---|---|
| Today's bookings | 48 (28/13/7) | 24 (15/5/4) | **≠** |
| Awaiting count | 3 | 4 | **≠** |
| Nearest countdown | 12 min | 3 min | **≠** |
| Acceptance | 96% | 96% | = |
| Avg reply | 4 min | 6 min | **≠** |
| Today's settlement | 18,545.00 | 18,660.00 (08:05, TRF-1448-0704-7731) | **≠** |
| 7-day total | 229 | 49 (data gap) | **≠** (Q2) |
| Channel shares | 58/27/15 | 58/27/15 (`org.channels`) | = |
| Today rows | 6 drawn names | live names | **≠** |
| Home care visits | 12 | 16 | **≠** |
| Done / awaiting / late | 5 / 3 / 1 | 5 / 3 / 1 | = |
| Late visit | Nawaf 15 min | Nawaf Al-Zahrani 12 min | **≠** |
| Practitioners | 3 names | 5 (different surnames) | **≠** |
| Conflict branch | Al Malaz | Al Naseem | **≠** |
| Paused Sharaie until 10 Rajab | ✓ | ✓ | = |
| Refund | Fahd S. 100.00 | Munira Al-Ghamdi 150.00 | **≠** (counted with conflict as text diffs) |
| Reviews nearest | 43 h | 28 h | **≠** |
| Service approved | IV drip 220.00 | SL-2 knee MRI (IV drip pending) | **≠** |
| Reviews 4.6 · 1,284 · 92% · 2 · 1 | ✓ | ✓ | = |
| Week settlement | 5,250.00 | 2,464.50 | **≠** |
| Held | 6,840.00 | 35,490.00 | **≠** |
| Refunds 30 d / open | 1,230.00 / 1 | 1,230.00 / 1 | = |
| Nabdi invoice | 1,265.00 | 1,265.00 | = |

16 of 23 rows differ.

### 6.3 Tours data

- `src/lib/domain/tours.js`: `TOURS = [{ key, id, flow, module, start, minutes, steps: [{ anchor, route?, need? }] }]`, `TOUR_ALIASES`, `toursFor(role, overrides)` (Q18), `tourRoles(key)` → [{ role, scope }].
- `src/lib/domain/help.js`: `TOURS` → re-export / replace with the registry (Help card reads it).
- `src/lib/server/help.js`: `startTour` resolves `start` route from live data (§2.9 end); add `stepTour`, `endTour`; `helpPage` returns `{ tours: [{ key, roles, minutes, done, pending }] }`.
- Actions: `help/tour-step`, `help/tour-end` (need 'any'), validate key ∈ `toursFor(role)`.
- `messages/<l>/tours.json`: fill.

### 6.4 Seed changes

- Only if the user picks Q2 (a): backfill `bookings` for 7–9 Dec (+ top up 10 / 12 Dec). Ids continue the existing sequence; channels match the shares; status done / no-show / cancelled; no impact on today's numbers.
- Nothing else.

## 7. Rules (apply in Wave 7)

1. DS only: `ui/*`, `nabdi/*`, `portal/*` compositions. Tour = Popover + Button + Progress + Badge. **No tour library** (user decided DS-only).
2. RTL: logical classes; AR button groups right→left primary · secondary · ⋯; tour footer the same.
3. No outline-less "ghost" text buttons; every button Outline or Primary (memory).
4. Equal-height rows: Row 1/2/3 cards stretch; charts grow, lists pin foot to bottom.
5. Latin digits; times / ids / amounts in `<bdi dir="ltr">`.
6. Hijri default in dates; Gregorian second.
7. Saudi tone, no «تم», «اضغط هنا عشان…» style for tours.
8. Live data wins; log differences.
9. Role-only actions disabled with tooltip; hidden modules vanish; no redirect loops on `/`.
10. Tours never write data.
11. No fake loading delay.

## 8. Work split

### 8.1 Lead plumbing (sequential, before builders)

1. `src/lib/server/dashboard.js` `dashboardFor(s)` with non-redirecting gates (§6.1) + unit probe per role (no loop for coordinator).
2. `(dashboard)/page.jsx`: field redirect (if Q6 chosen), Empty / Home switch, `?state=empty` dev state.
3. `src/lib/domain/tours.js` registry (33 entries, anchors from §2.9) + `toursFor` + aliases; switch Help to it.
4. `src/lib/server/help.js` `startTour` route resolve + `stepTour` / `endTour`; actions `help/tour-step`, `help/tour-end`; `prefs.tours` shape (Q22).
5. Generic anchors (§2.10 generic table) in `page-top.jsx`, `portal-sidebar.jsx`, `sidebar-item.jsx`, `portal-header.jsx`, `branch-switcher.jsx`, `bookings-status.jsx`, `user-menu.jsx`, `dashboard-top.jsx`, `pause-dialog.jsx`.
6. `messages/<l>/dashboard.json` keys skeleton + `messages/<l>/tours.json` key skeleton (titles from §2.9; bodies empty for builders).
7. Help `?article=<id>` param (Q28).
8. Write `docs/WAVE7_PLUMBING.md` (decisions, differences).

### 8.2 Builders (parallel, disjoint folders)

| Builder | Owns (writes only here) | Work |
|---|---|---|
| **A — Dashboard** | `src/components/portal/dashboard/**` (new), `src/components/portal/pages/dashboard/**`, `src/app/[locale]/(app)/(dashboard)/**`, `messages/<l>/dashboard.json` | KPI row, 7 cards, Empty (setup + help card), card errors / empties, check-in dialog wiring, Accept / Decline reuse, AutoAssign reuse, links §5.2 #2–17, #20, 768 layout, role gating §1.3. Reads `dashboardFor`. |
| **B — Tour engine + entries + tours 0–16** | `src/components/portal/tours/**` (new: `tour-provider.jsx`, `tour-popover.jsx`, `tours-sheet.jsx`), `src/components/portal/help/**`, app layout mount (one line), anchors in `portal/bookings/**`, `portal/schedule/**`, `portal/services/**`, `messages/<l>/tours.json` keys `ui.*` + `firstDay` + tours 1–16, `messages/<l>/help/**` | Engine (Q23–Q25), progress actions client, Help card + Sheet (Q20), «جولة سريعة», Empty «ابدأ الجولة» hook (`useTourStart` export for A), 41 module anchors for bookings / schedule / services, copy for 17 tours. |
| **C — Tours 17–32** | anchors in `portal/home-care/**`, `portal/finance/**`, `portal/reviews/**`, `portal/settings/**`, `portal/pages/settings/**`; `messages/<l>/tours.json` keys tours 17–32 | 48 module anchors + copy for 16 tours; test each tour per role with `?as=`. |

`tours.json` is shared by B and C: lead pre-creates the key skeleton; B edits `ui`, `firstDay`, 1–16 blocks; C edits 17–32 blocks (separate top-level keys, merge-safe). A uses B's `useTourStart` (lead stubs the export in plumbing so A isn't blocked).

### 8.3 Final pass (after A, B, C)

- Walk §5.2: click every link per role (admin, receptionist, doctor, coordinator, accountant, field) AR + EN, 1440 + 768; mark works / missing / wrong.
- Run all 33 tours as each listed role; record skipped (centred) steps.
- Fill `design-sync.json` frames for files A, B, C (§5.3).
- `grep -rn data-tour src | wc -l` ≥ 98 (9 generic patterns expand to ~30 elements + 89 module ids — expect ~120).
- Report: tour copy AR + EN list for the user; differences list.

## 9. DS gaps

None blocking. Use:
- `ui/popover.jsx` (tour; needs a virtual anchor — Radix `PopoverAnchor` with `virtualRef`, already in the Radix API), `ui/progress.jsx`, `ui/badge.jsx`, `ui/button.jsx`, `ui/sheet.jsx`.
- `nabdi/stat-card.jsx`, `portal/channel-bar-chart.jsx`, `portal/countdown-chip.jsx`, existing LoadBar / IconTile / ListRow / Empty / Skeleton.
- Note for the design chat (not blocking): the tour popover and the "all tours" Sheet are not drawn; built from DS parts per brief §6g.
