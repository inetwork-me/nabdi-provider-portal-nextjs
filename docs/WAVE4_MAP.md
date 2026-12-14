# Wave 4 map · Home care (Figma file B `3jPeXmDynM5uXdatzI7m7Y`, page Home care `2003:4`)

Read-only map for coding Wave 4. Builders code from this. **Figma wins** over every doc. Where this map says **UNSURE** or **INCONSISTENT**, follow the lead decision list in §0.3 (the lead settles them in `WAVE4_PLUMBING.md`, as in Waves 2 and 3).

Sources read:
- Brief `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md`: §5b, §5c (routes), §6a/§6b (data, money), §6e (home care), §6f (send to patient), §6g (roles, modules, tours), §6h (states), §7 (rules) and the §8 Wave 4 row («Dispatch → assign / auto → substitute approval → visit timeline → code confirm → amount held»).
- `docs/DESIGN_LOG.md`: the Wave 5 Home care choices (line 116) and the AR / EN node-id lines (173–174). The Dashboard Home-care card choice (line 121) was also checked against Figma file A node `56:5796`.
- Figma file B page `2003:4`: every AR and EN frame (6 screens × 1440 / 768), 6 state frames, 15 overlays and 14 toasts. Each was read with `get_design_context` on its Content frame or the whole overlay, plus a screenshot. Nothing was rate-limited or left unread.
- Code at `4c88cac`: `routes.js`, `tab-access.js`, `roles.js`, `counts.js`, `session.js`, `actions.js`, `repo.js`, `settlement.js`, `commission.js`, `ids.js`, `scripts/seed/core.mjs`, `data/seed/{users,patients,services,shifts,leaves,branches}.json`, the existing compositions `load-bar.jsx`, `map-placeholder.jsx`, `visit-timeline.jsx`, `send-to-patient.jsx` and `services/shared/branches-multi-select.jsx`, the home-care stub pages, `messages/<l>/homeCare.json`, and `WAVE3_MAP.md` / `WAVE3_PLUMBING.md` for format.

**Screenshots** (for builders and reviewers): `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map4\figma\`, 60 PNGs:
- Screens: `dispatch-*`, `visits-*`, `careplans-*`, `practitioners-*`, `visitdetail-*`, `plandetail-*`, each `{ar,en}-{1440,768}`.
- States: `states-{loading,empty,error}-{ar,en}`.
- Overlays: `overlay-<name>-{ar,en}`.
- Toasts were not screenshotted. Their copy is in §3.

The scratchpad can be cleared. **Copy the folder to `docs/figma/wave4/` if it must last.**

Conventions:
- AR «…» / EN "…". Times and money are written as drawn.
- Icons are Iconsax names.
- "Default" = primary purple Button; "Outline" = secondary. Ghost text buttons are never used.
- Demo today = **Sun 4 Rajab 1448 / 13 Dec 2026**, clock **10:40** (`settings.now`).
- "File A Dashboard" = `WZGuyPZFRyksd2LHFG5gAY` `56:5028`, Home care card `56:5796`.

---

## 0. Summary and the lead's decisions

### 0.1 Counts
| | Screens (AR+EN × 1440+768) | States (AR+EN, 1440 only, on Daily dispatch) | Overlays (AR+EN) | Toasts (AR+EN) |
|---|---|---|---|---|
| Home care | 6 × 4 = 24 frames | 3 × 2 | 15 × 2 (5 dialogs, 3 alerts, 5 sheets, 2 menus) | 14 × 2 |

### 0.2 Biggest problems (details in §2–§7)

1. **The practitioner roster in Figma B matches neither the seed nor file A.**

   | Source | Practitioners |
   |---|---|
   | B (Dispatch, Practitioners, overlays) | Mona Al-Qahtani · **Majed Al-Subaie** (physio) · Nawaf Al-Zahrani (phlebotomist) · **Turki Al-Dosari** (nurse, *Al Naseem*) · **Rima Al-Harthi / "Al-Harithi"** (physio) · **Hind Al-Omari** (nurse, *Al Naseem*, on leave until 6 Rajab) |
   | Seed field users | Mona Al-Qahtani · Nawaf Al-Zahrani · Rima **Al-Anazi** · Lama Al-Harthi (all four "filled", except Mona) |
   | File A Dashboard | Mona Al-Qahtani 2/5 · **Nawaf Al-Otaibi** 3/5 · **Rima Al-Shehri** 1/4 |

   Name collisions in the seed:
   - Turki Al-**Rashed** is the Naseem branch manager.
   - Dr. **Majed** Al-Otaibi is an internist.
   - **Hind** Al-**Shammari** is the Naseem receptionist. The Assign dialog lists «هند الشمري · ممرضة», which collides with her.

   Recommendation: D1.
2. **Al Naseem has home care switched off** (brief §6a, `branches.modulesOff`), yet B shows Turki and Hind with Branch «النسيم» / Al Naseem. Mona's covered areas are «النسيم · الروضة · المنار», while all her visits are in Al Shifa, Badr and Namar. Recommendation: D2.
3. **Who is late, and the KPIs, disagree across A and B.**

   | | File B (this module) | File A Dashboard |
   |---|---|---|
   | Visits today | 18 (6 on shift) | 12 |
   | Late | 1: Turki, NB-HV-4822, 10 min | 1: «نواف متأخر 15 دقيقة», NB-HV-4821 |
   | Done | – | 5 |
   | Awaiting | 3 | 3 |

   In B, NB-HV-4821 is Nawaf «في الطريق» (arrives in 12 min, ETA 10:12). But B's Auto-assign dialog says «نواف متأخر الحين 12 دقيقة», and the design log says «Visit detail NB-HV-4821 (Nawaf late)».

   The rows in B don't add up either:
   - Loads 2+3+4+3+1+0 = 13 assigned, + 3 awaiting = **16**, not 18.
   - Only 5 practitioners are on shift (Hind is on leave), not 6.
   - "On the way 4", but only Nawaf is on the way.
   - The Visits table lists only 7 visits for today, and Mona's 10:30 visit to Faisal Al-Harbi (from her sheet) is not among them.

   Recommendation: D3 / D4. Compute every count from the data, and take lateness from the field snapshot, not the clock.
4. **Demo clock vs drawn ETAs.** The clock is 10:40. Visit 4821 (10:00) "arrives in 12 min / ETA 10:12" only works at about 10:00. Visit 4822 (10:30) "10 min late" works at 10:40. Mona's 10:30 visit is still «جاية» at 10:40. **Do not derive lateness or ETA from the clock**: store a mocked GPS / field snapshot per visit (D4).
5. **New patients:** none of the 15 home-care patients exist in `patients.json`. The closest are different people: Haya Al-Zahrani, Munira Al-Otaibi, Abdulrahman Al-Harbi, Latifa Al-Harbi. All 15 must be added (§6.2).
   - One collision: the patient «فيصل الحربي» (Mona's sheet) has the same name as the coordinator `u-faisal-h`. Recommendation: D7.
6. **Services:**
   - "Wound dressing" «تغيير ضماد جرح» / «غيار جروح» has no catalog row; the catalog has 32 services, which Wave 3 counts.
   - Home physio is 350.00 in the catalog, but the plan bills 180.00 per session.
   - Blood sample 150.00 matches (`svc-hhc-sample` «سحب عينة بالبيت» vs visit label «سحب عينة دم»).

   Recommendation: D6.
7. **Flows / permissions disagree:**
   - `roles.js` gives `visit-status` to **field only**, while Settings › Permissions (`permissions.json`, Wave 1, Figma C) gives `visit-status` = coordinator **can** + field **can**.
   - Nothing in Figma lets the portal user change a visit's field status (left / arrived / code / done), but the brief's done-when needs "code confirm → amount held".

   Recommendation: D9 (dev-only "practitioner app" simulator).
8. **768 drops actions:**
   - Visit detail loses «ألغِ الزيارة» and Care plan detail loses «وقّف الخطة». Only one icon primary is drawn.
   - Visits loses Export and the Practitioner filter, and its rows lose the practitioner name.
   - Practitioners loses the Rating column.

   Recommendation: D10. Put the secondary in a ⋯ overflow (DS DropdownMenu) next to the icon primary, as Wave 2/3 detail pages did. Report it as a difference.
9. **Figma copy defects:**
   - «مأكدة بالرمز» → «مؤكدة بالرمز».
   - «ما عنده زيارات» for Hind (f) → «ما عندها زيارات».
   - AR avatars «من» / «ما» / «عب» break the first + last initial rule → «مق» / «مس» / «عع».
   - EN "Rima Al-Harithi" vs "Al-Harthi".
   - Filter «كل التخصصات» vs "All roles".
   - «قيمة الخطة» vs "Plan total".
   - Care plans filter shows «النشطة» / "Active" while a Paused and a Done card are listed.
   - Nawal's «الجلسة الجاية» label shows a finish date.
   - Visits pager: 10 pages for 31 rows, page 2 active, arrows pointing inward.
   - The loading skeleton doesn't mirror the dispatch layout.
   - Cancel visit menu item is not drawn in the destructive style.

   All are listed with fixes in §12.

### 0.3 Lead decisions needed (put them in `WAVE4_PLUMBING.md`)
| # | Decision | Recommendation |
|---|---|---|
| D1 | Practitioner roster / identities | **File B wins** (it is the module). Add a new `practitioners` collection (`pr-*`), separate from portal users. A practitioner works from the practitioner app, and `userId` is optional. Link as follows. **Users stay 24, field users stay 4.** <br>• `pr-mona` → `u-mona` (unchanged). <br>• `pr-nawaf` → `u-nawaf` (unchanged). <br>• `pr-rima` → `u-rima`, **renamed** «ريما الحارثي» / Rima Al-Harthi (initials رح / RH; filled, referenced nowhere). <br>• `pr-majed` → `u-lama`, **re-identified** as `u-majed-s` «ماجد السبيعي» / Majed Al-Subaie (m, initials مس / MS; filled, referenced nowhere; drop it from FEMALE). <br>• `pr-turki` «تركي الدوسري» / Turki Al-Dosari and `pr-hind` «هند العمري» / Hind Al-Omari: **no portal user** (app-only). <br>The Assign dialog's «هند الشمري» becomes Hind Al-Omari. File A Dashboard names («نواف العتيبي», «ريما الشهري») are a Dashboard defect, logged for Wave 7. |
| D2 | Turki / Hind «النسيم» while Naseem has home care off; Mona's areas | Practitioners get `branchId` **aziziyah** (the home-care branch) and `homeBranchId` = naseem for Turki and Hind. The Branch column shows **`branchId`**, which reads «العزيزية» for everyone. Log it as a Figma difference and ask the user. Areas: seed Mona = «الشفا · بدر · نمار» (the districts of her visits), not the drawn «النسيم · الروضة · المنار». The drawn values stay only as the Add sheet example. |
| D3 | Dispatch KPIs (18 / 6 on shift / 4 on the way) vs file A (12 / 5 done) | **Compute from data** (Wave 3 rule). Today's seed (§6.3) gives **16 visits today · 5 done · 1 in session · 1 on the way · 1 late · 5 assigned upcoming · 3 awaiting**, with 5 on shift. Each KPI follows from its status, and the Dashboard (Wave 7) reads the same helpers. Differences from both files are logged. Also lets "5 done / 3 awaiting / 1 late" match file A. |
| D4 | Late / ETA / live position | Store a **field snapshot** on each active visit: `field: { state, leftAt, etaAt, km, lateMin, pin{x,y}, at }`. This is the mocked practitioner-app feed. "Late" = `field.lateMin > 0`; the badge is «متأخر {n} دقايق». Nothing is derived from the demo clock. Seed: 4821 Nawaf on the way (left 9:48, ETA 10:12, 4.6 km, «يوصل بعد 12 دقيقة»); 4822 Turki **late 10 min**. The Auto-assign dialog's «نواف متأخر الحين 12 دقيقة» line is driven by data: show the late note for any proposed practitioner with `lateMin > 0`, which in the seed is **Turki**, not Nawaf. The text changes, and that is logged. |
| D5 | Lateness threshold for the "suggest a substitute" note | Note only (no auto-substitute). Show when the proposed practitioner has an active visit with `lateMin ≥ 10`. **UNSURE** (not in Figma). |
| D6 | Wound dressing service; physio price | Add `svc-hhc-wound` «تغيير ضماد جرح» / "Wound dressing" (home-care, live, 45 min, 120.00 **filled**). The catalog becomes 33; the Services stats are computed, so that is fine, but log it. *Alternative*: map wound dressing onto `svc-hhc-nursing`. Care plans carry their own `priceHalalas` per session (180.00 as drawn). `svc-hhc-physio` 350.00 stays the single-visit price. The Practitioner "services offered" checkboxes map: «زيارة تمريض منزلية» → nursing · «غيار جروح» → wound · «سحب عينة دم» → sample. Physio practitioners get `svc-hhc-physio` (not drawn as a checkbox; add the 4th option «علاج طبيعي بالبيت»? **UNSURE**, ask). |
| D7 | Patient «فيصل الحربي» / Faisal Al-Harbi (Mona's 10:30, Badr) has the same name as coordinator `u-faisal-h` | Keep the patient as drawn (patients and staff are separate lists), **or** rename him «فيصل الحارثي». Recommend keeping it; flag. |
| D8 | Visit ids for filled (undrawn) today visits | Drawn: 4819–4825 today, 4811, 4809, 4806. Filled ids: 4807, 4808, 4810, 4812–4818 (§6.3). The Visits list is sorted by **date + time, newest first**, so page 1 will not equal the drawn page 1. Logged. |
| D9 | How the field timeline advances (left → arrived → code → done) | Portal UI shows it read-only. Add **dev-only** action `home-care/field-event` (`devOnly()`, flow `visit-status`, like `pay-simulate` / `nabdi-decide`) to simulate the practitioner app: `left`, `arrived`, `confirm` (6-digit code checked against `visit.code`), `done`, `not-home`. That makes the e2e acceptance runnable. **Keep `visit-status` field-only in `roles.js`**; the permissions matrix row (coordinator «can») is a Settings display only. Ask the user whether the coordinator should get a portal "mark done" (not drawn). |
| D10 | 768 detail pages drop the secondary action | Icon primary + a ⋯ (DS DropdownMenu, `more`) with the secondary, aria-labelled. Same as the Wave 2/3 detail pages, if they did this; else show both as icon buttons. Visits 768 keeps Export inside ⋯ too. Rating at 768 stays hidden (as drawn). |
| D11 | Care plans default filter | Default **«كل الخطط» / "All plans"** so the 6 drawn cards show. The drawn selected value «النشطة» is a defect. Options: All · Active · Paused · Done; the status Select copy for the other options is written by the builder and listed. |
| D12 | Done plan card label | Keep the drawn «الجلسة الجاية» label? Recommend «خلصت» / "Finished" as the label and the date as the value. **UNSURE**: tiny copy change, list it for the user. |
| D13 | Practitioners filter meaning | «كل التخصصات» vs "All roles": the filter is the **profession** (nurse / physio / phlebotomist). Use AR «كل التخصصات», EN "All roles" as drawn, with options = professions. |
| D14 | Gendered copy | Every AR string that refers to the patient or practitioner follows `sex`. Masculine / feminine pairs for patient: «المريض/المريضة», «برمزه/برمزها», «جواله/جوالها», «بريده/بريدها», «في ملفه/ملفها», «يوافق/توافق», «رفض/رفضت»; for practitioner: «متاح/متاحة», «فاضي/فاضية», «ممرض/ممرضة», «أخصائي/أخصائية», «ما عنده/ما عندها», «زياراته/زياراتها», «يغطيها/تغطيها», «يقدمها/تقدمها», «اتصل فيه/فيها», «راسله/راسلها». Use ICU `select` on `sex` in messages. EN is neutral except "her"/"his" (pass `{pronoun}`). |
| D15 | Auto-assign button when nothing awaits | Disabled with tooltip «ما فيه زيارات تنتظر» / "No visits waiting" (builder copy, listed) on empty, error and 0 awaiting. Figma keeps it enabled. |
| D16 | Today-visits default for the Visits filter | Default «اليوم وأمس» / "Today and yesterday" = 3–4 Rajab. Other options: «اليوم», «آخر 7 أيام», «آخر 30 يوم» (builder copy, listed). |
| D17 | Rating source | `practitioners[].rating { value, count }` is seeded: Mona 4.9 in the table vs 4.8 · 126 in her sheet. **INCONSISTENT**: pick 4.8 · 126 (sheet) or 4.9. Recommend **4.9 · 126** (table and sheet must agree). The star icon uses the `warning` token (amber), never `offer` gold. |

---

## 1. Frame index

Routes follow `routes.js` (Wave 1). The brief's `/home-care/dispatch` already redirects to `/home-care` (`next.config.mjs` ALIASES). **No practitioner profile route is drawn**: the profile is a Sheet (`2033:4413`) opened from the Practitioners rows and the Dispatch rows. Optional deep link: `/home-care/practitioners?open=pr-mona`.

| Screen | Route | AR 1440 / AR 768 | EN 1440 / EN 768 | Content (AR / EN) |
|---|---|---|---|---|
| Daily dispatch | `/home-care` (alias `/home-care/dispatch`) | 2025:54 / 2025:1151 | 2037:5402 / 2037:6738 | 2025:507 / 2037:5405 |
| Visits | `/home-care/visits` | 2026:1105 / 2026:1942 | 2037:7737 / 2037:8683 | 2026:1354 / 2037:7740 |
| Care plans | `/home-care/plans` | 2026:2517 / 2026:3146 | 2037:9382 / 2037:10240 | – |
| Practitioners | `/home-care/practitioners` | 2026:3712 / 2026:4308 | 2037:10965 / 2037:11771 | 2026:3961 / 2037:10968 |
| Visit detail NB-HV-4821 | `/home-care/visits/[id]` | 2027:2910 / 2027:3486 | 2037:12389 / 2037:13155 | – |
| Care plan detail (Abdulrahman) | `/home-care/plans/[id]` (id `CP-…`) | 2028:3478 / 2028:4166 | 2037:13779 / 2037:14629 | – |
| States (Daily dispatch tab, 1440 only) | Loading / Empty / Error | 2034:4415 / 2034:4951 / 2034:5342 | 2037:15337 / 2037:16042 / 2037:16673 | – |

| Overlay | AR | EN | Opened from |
|---|---|---|---|
| Dialog · Assign | 2031:4365 | 2037:17300 | Dispatch awaiting «اختر ممارس»; Practitioner sheet «وزّع لها زيارة» (practitioner preselected, visit Select, **UNSURE**: not drawn) |
| Dialog · Auto-assign | 2031:4512 | 2037:17383 | Page primary «وزّع تلقائي» (Dispatch, Visits; Dashboard card in Wave 7) |
| Dialog · Substitute | 2031:4636 | 2037:17443 | Visit detail primary «بدّل الممارس»; Visit row menu |
| Dialog · Add session | 2031:4824 | 2037:17554 | Care plan detail «أضف جلسة» |
| Alert · Cancel visit | 2031:4975 | 2037:17625 | Visit detail secondary; Visit row menu |
| Alert · Pause plan | 2031:5031 | 2037:17653 | Care plan detail secondary |
| Sheet · Practitioner (profile) | 2033:4413 | 2037:17677 | Practitioners row / menu «افتح الملف»; Dispatch practitioners rows |
| Sheet · Add practitioner | 2033:4578 | 2037:17758 | Practitioners primary «أضف ممارس» |
| Sheet · Care plan (new) | 2033:4807 | 2037:17894 | Care plans primary «خطة جديدة» |
| Menu · Visit row | 2033:5244 | 2037:17999 | Visits table ⋯ |
| Menu · Practitioner row | 2033:5385 | 2037:18066 | Practitioners table ⋯ |
| Sheet · Edit plan | 2035:5307 | 2037:18293 | Care plan detail primary «عدّل الخطة» |
| Sheet · Edit practitioner | 2035:5381 | 2037:18398 | Practitioner menu / sheet «عدّل البيانات» |
| Dialog · Message | 2035:5679 | 2037:18530 | Visit detail practitioner card «راسله» |
| Alert · Pause practitioner | 2035:5834 | 2037:18563 | Practitioner menu «وقّف الاستقبال» |

Toasts (AR / EN): assigned 2033:5538 / 2037:18127 · auto 2033:5560 / 2037:18154 · substitute 2033:5588 / 2037:18170 · link 2033:5610 / 2037:18197 · cancelled 2033:5632 / 2037:18213 · prac 2033:5654 / 2037:18229 · plan 2033:5676 / 2037:18245 · session 2033:5698 / 2037:18261 · paused 2033:5720 / 2037:18277 · export 2035:5889 / 2037:18587 · call 2035:5911 / 2037:18603 · msg 2035:5938 / 2037:18619 · pracSaved 2035:5960 / 2037:18635 · pracPaused 2035:5982 / 2037:18651.

### 1.1 Page tops in code (`routes.js`) vs Figma: what must change
| Route | Now | Figma | Change |
|---|---|---|---|
| `/home-care` | primary Auto-assign (`magic-star`, flow dispatch) | same; 768 icon-only | ✔ (+ D15 disabled state) |
| `/home-care/visits` | export + Auto-assign | Export (Outline, `export` icon) + Auto-assign | ✔; export needs `flow`-less but module-visible; 768 export into ⋯ (D10) |
| `/home-care/plans` | New plan (`add`, care-plans) | same | ✔ |
| `/home-care/practitioners` | Add practitioner (`user-add`, practitioners) | same | ✔ |
| `/home-care/visits/:id` | secondary Cancel (`close-circle`, dispatch) + primary Change practitioner (`arrow-swap-horizontal`, substitute) | same | ✔; crumb label = visit id (LTR) |
| `/home-care/plans/:id` | secondary Pause plan **icon `timer`** + primary Edit plan (`compactIcon edit-2`) | Pause = **`timer-1`**, Edit = `edit-2` icon on 1440 too | icon `timer` → `timer-1`; give Edit plan `icon: 'edit-2'`; crumb label = patient name; when the plan is paused the secondary becomes «رجّع الخطة» / "Resume plan" (builder copy, not drawn) |
| Tabs | no `flow` on tabs | – | add `flow` per tab for role gating (§9): dispatch → `dispatch`; visits → `track-visit` need `any`; plans → `care-plans`; practitioners → `practitioners` |

Breadcrumb (all tabs): «الرئيسية › الرعاية المنزلية» / "Home › Home care". The tab is **not** a crumb. Details: «… › NB-HV-4821» and «… › عبدالرحمن العتيبي». At 768 the middle crumb collapses to «•••».

---

## 2–4. Screens, overlays, toasts and states, word for word

The four read passes are merged below without edits, so the copy stays exactly as read.
- **Key namespace (final):** `homeCare.*`, split into part files (one per builder, §11) `messages/<locale>/homeCare/{dispatch,visit,practitioners,plans}.json` (add `PARTS.homeCare = ['dispatch', 'visit', 'practitioners', 'plans']` in `src/i18n/request.js`).
- The "proposed key" column in each pass is **relative**. Map it as follows:

| Pass section | Part file (builder) → key prefix |
|---|---|
| Daily dispatch, Visits tab, Visit row menu, Assign, Auto-assign, toasts assigned / auto / export | `dispatch.json` (A) → `homeCare.dispatch.*`, `homeCare.visits.*`, `homeCare.dialogs.{assign,auto}.*`, `homeCare.toasts.{assigned,auto,export}` |
| Visit detail, Substitute, Cancel visit, Message, toasts substitute / link / cancelled / call / msg | `visit.json` (B) → `homeCare.detail.*`, `homeCare.dialogs.{substitute,cancelVisit,message}.*`, `homeCare.toasts.{substitute,link,cancelled,call,msg}` |
| Practitioners tab, Practitioner sheet, Add / Edit practitioner, Practitioner row menu, Pause practitioner, toasts prac / pracSaved / pracPaused | `practitioners.json` (B) → `homeCare.practitioners.*`, `homeCare.dialogs.{pracSheet,pracForm,pausePrac}.*`, `homeCare.toasts.{prac,pracSaved,pracPaused}` |
| Care plans tab, Care plan detail, Add session, Pause plan, New / Edit plan, toasts plan / session / paused | `plans.json` (C) → `homeCare.plans.*`, `homeCare.planDetail.*`, `homeCare.dialogs.{addSession,pausePlan,planForm}.*`, `homeCare.toasts.{plan,session,paused}` |
| States (Loading / Empty / Error) | base `homeCare.json` (lead): `empty`, `error` exist; add `error.retry`, `error.support` if not common |
| Shared (lead, base `homeCare.json`) | `homeCare.{title, tabs, actions, empty, error}` (exist) + `homeCare.status.*` (visit statuses), `homeCare.pracStatus.*`, `homeCare.planStatus.*`, `homeCare.sessionStatus.*`, `homeCare.profession.*` (gendered), `homeCare.services.*`, `homeCare.districts.*`, `homeCare.errors.*`, `homeCare.channels.*` (reuse `SEND_CHANNELS`) |

Toasts are notify.success / info as drawn. Copy with names or numbers becomes ICU (`{patient}`, `{practitioner}`, `{time}`, `{id}`, `{n}`, `{date}`, `{channels}` joined with « · »).


### 2.1 Pass 1 · Shell, Daily dispatch, States (§4 states are here)


Screenshots: `figma/dispatch-ar-1440.png`, `figma/dispatch-ar-768.png`, `figma/dispatch-en-1440.png`, `figma/dispatch-en-768.png`, `figma/states-loading-ar.png`, `figma/states-empty-ar.png`, `figma/states-error-ar.png`, `figma/states-loading-en.png`, `figma/states-empty-en.png`, `figma/states-error-en.png` (all under `C:/Users/MIRO/AppData/Local/Temp/claude/s/831781336439/scratchpad/map4/`).
Read: get_design_context on AR Content 2025:507, EN Content 2037:5405, AR Header 2025:445, EN Header 2037:5404, Empty cards 2034:5340 / 2037:16049, Error cards 2034:5694 / 2037:16680, Stats-loading 2034:4844. Loading body + sidebars came from meta.xml and screenshots. 768 frames: screenshots only, because the copy is the same as 1440. No rate limits hit.

---

#### Shell (header + sidebar) on the dispatch frames

- **Header breadcrumb** (DS Breadcrumb inside Portal Header. Last crumb = current page, Label sm foreground. First crumb = link, Body sm muted. Separator chevron flips in RTL)
  - AR: `الرئيسية` › `الرعاية المنزلية` (current page = «الرعاية المنزلية»)
  - EN: `Home` › `Home care` (current page = "Home care")
  - The crumb does **not** include the tab name. It is the same on every Home care tab and state frame.
- **Header, other items** (shared Portal Header, listed for completeness)
  - Bookings pill: AR `تستقبل حجوزات` / EN `Accepting bookings` (Switch on, success-soft)
  - Search: AR `دوّر على مريض، حجز أو فاتورة` / EN `Search patients or bookings`, plus `⌘K` hint
  - Language switch: AR frame shows `English`, EN frame shows `العربية`
  - Account initials: AR `سع` / EN `SA`
  - At 768 the search field is hidden.
- **Sidebar counters** (1440, AR and EN identical)
  - **Home care = `3`**: active item, solid primary badge. It equals the 3 visits awaiting assignment.
  - Other counters: Bookings `4`, Reviews `2`, Notifications `5`. Home, Schedule, Services, Finance, Settings and Help have no counter.
  - At 768 the sidebar is a 64-px icon rail with **no counters drawn**.
- **Sidebar labels**
  - Group "Daily work" / «العمل اليومي»: Home «الرئيسية», Bookings «الحجوزات», Schedule & availability «الجدول والتوفر», Home care «الرعاية المنزلية»
  - Group "Services & finance" / «الخدمات والمال»: Services & prices «الخدمات والأسعار», Finance & settlements «المالية والتسويات», Reviews «التقييمات»
  - Group "System" / «النظام»: Notifications «الإشعارات», Settings «بيانات المنشأة», Help «المساعدة»
  - Brand: Taiba Hospital / Aziziyah branch = «مستشفى طيبة» / «فرع العزيزية»
  - User: Sarah Al-Otaibi / System admin = «سارة العتيبي» / «مديرة النظام»

---

### Daily dispatch (AR 1440 2025:54 / AR 768 2025:1151 / EN 1440 2037:5402 / EN 768 2037:6738)

**Layout**
- Content padding is 32 at 1440 and 24 at 768. Sections are stacked with a 24 gap.
- **Tabs row** (justify-between)
  - Tabs: DS Tabs, Segmented glass track; the active tab is a white pill with primary label. Order is Daily dispatch (active) · Visits · Care plans · Practitioners. In AR the first tab is on the right.
  - Page action: one **Primary** Button (Default, 36 high, icon `magic-star`) labelled Auto-assign. It sits at the far end: left in AR, right in EN.
  - At 768 the page action becomes an **icon-only 36×36 button** (magic-star).
- **Stats**
  - 4 × DS **Stat Card**, equal height, 16 gap, flex-1 (268 wide at 1440). Height is 162 in AR and 146 in EN because Arabic line-heights are taller.
  - Reading order (AR right→left = EN left→right): Visits today · Awaiting assignment · On the way · Late.
  - At 768 the cards go 2×2: row 1 is Visits today + Awaiting, row 2 is On the way + Late.
- **Body** (1440): 2 columns, gap 16.
  - **Main column** (flex-1, ≈724) holds the Awaiting card, then the "Assigned visits today" card.
  - **Side column** (fixed 380) holds the Map card, then the "Practitioners today" card.
  - AR: side column on the LEFT, main on the right. EN: main on the left, side on the right.
  - The columns are not equal height. The side column ends early, at about 760 against a main column of 1034.
- **768**: one column, in this order: Stats 2×2 → Awaiting → Map → Assigned visits today → Practitioners today.
- **Awaiting card** (24 padding, 12 gap)
  - Head: title, plus a Warning soft badge with the count.
  - Each visit is a bordered sub-card (radius-lg, 12 padding, 10 gap) with:
    - Top row: patient name, then `district · service` caption, then a Secondary badge with the time at the far end.
    - **Suggestion** block (primary-soft bg, magic-star icon, primary text): `Nearest: <name>` + `<km> · free from <time>`.
    - Action row with two sm Buttons: **Assign** (Default) + **Choose practitioner** (Outline). EN: Assign first (left). AR: «عيّنها» rightmost, outline to its left.
- **Assigned visits today card** (no padding, overflow clip)
  - Head (20/16 padding): title + Outline sm Button "All visits".
  - Rows are clickable links with a top border, 20/12 padding. Each row has: time (64 wide, Label sm), a text block (`patient · district` / `service · practitioner`), and a status Badge at the far end.
  - EN puts the time first on the left. AR puts the time rightmost.
- **Map card**
  - Head: title + Success badge "Live".
  - Map placeholder is 240 high, muted bg with white "roads" and 28-px round pins:
    - Branch: primary, `hospital` icon, with a white label "Branch"
    - Practitioners: info blue. Nawaf = `car`, Majed = `profile-circle`.
    - Late: destructive red, `car` (Turki).
    - Awaiting: warning amber, `location` (Haya, Munira).
  - Legend: 8-px dots. EN order is Awaiting assignment · Late · Practitioner (left→right). AR mirrors it, so بانتظار التوزيع is rightmost.
- **Practitioners today card**
  - Rows (gap 12) have:
    - DS Avatar, 40, initials on primary-soft
    - name (Label 16) + role (caption)
    - a load block: caption `x of y visits` and an 80×6 bar
    - a status Badge at the far end

**DS components seen**
- Tabs / Tab Trigger (Segmented)
- Button: Default 36 with icon (page action); Default sm + Outline sm (visit actions, "All visits"); icon-only 36 at 768
- Stat Card ×4
- Badge Soft: Success / Warning / Info / Destructive / Primary / Secondary
- Avatar (Initials)
- Progress-like load bar. This is a raw frame "Bar · load |r=0.400", not a DS Progress instance.
- Card containers
- Portal Header (Breadcrumb, Switch, Input Group search, Language Switch, Icon Button bell)
- Sidebar

**Icons (Iconsax linear)**
- Stats: `routing-2` (Visits today), `timer-1` (Awaiting), `car` (On the way), `danger` (Late). The icon tile is primary-soft on all 4.
- `magic-star` on the Auto-assign button and on suggestions
- `hospital`, `car`, `profile-circle` and `location` for map pins

**Copy table** (reading order)

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.homeCare | الرعاية المنزلية | Home care |
| tabs.dispatch | التوزيع اليومي | Daily dispatch |
| tabs.visits | الزيارات | Visits |
| tabs.carePlans | خطط الرعاية | Care plans |
| tabs.practitioners | الممارسون | Practitioners |
| dispatch.autoAssign | وزّع تلقائي | Auto-assign |
| stat.visitsToday.label | زيارات اليوم | Visits today |
| stat.visitsToday.value | 18 | 18 |
| stat.visitsToday.sub | 6 ممارسين شغالين | 6 practitioners on shift |
| stat.awaiting.label | بانتظار التوزيع | Awaiting assignment |
| stat.awaiting.value | 3 | 3 |
| stat.awaiting.sub | أقربها 11:00 ص | Next at 11:00 AM |
| stat.onTheWay.label | في الطريق | On the way |
| stat.onTheWay.value | 4 | 4 |
| stat.onTheWay.sub | متوسط الوصول 14 دقيقة | Avg. arrival 14 min |
| stat.late.label | متأخرة | Late |
| stat.late.value | 1 | 1 |
| stat.late.sub | تركي الدوسري · 10 دقايق | Turki Al-Dosari · 10 min |
| awaiting.title | بانتظار التوزيع | Awaiting assignment |
| awaiting.countBadge | 3 زيارات | 3 visits |
| awaiting.haya.name | هيا المطيري | Haya Al-Mutairi |
| awaiting.haya.meta | نمار · زيارة تمريض منزلية | Namar · Home nursing visit |
| awaiting.haya.time | 11:00 ص | 11:00 AM |
| awaiting.haya.suggest | الأقرب: منى القحطاني | Nearest: Mona Al-Qahtani |
| awaiting.haya.suggestMeta | 2.8 كم · فاضية من 10:30 ص | 2.8 km · free from 10:30 AM |
| awaiting.khalid.name | خالد البقمي | Khalid Al-Buqami |
| awaiting.khalid.meta | المنصورية · جلسة علاج طبيعي | Al Mansuriyah · Physiotherapy session |
| awaiting.khalid.time | 12:00 م | 12:00 PM |
| awaiting.khalid.suggest | الأقرب: ريما الحارثي | Nearest: Rima Al-Harthi |
| awaiting.khalid.suggestMeta | 4.1 كم · فاضية من 11:30 ص | 4.1 km · free from 11:30 AM |
| awaiting.munira.name | منيرة الغامدي | Munira Al-Ghamdi |
| awaiting.munira.meta | الشفا · سحب عينة دم | Al Shifa · Blood sample |
| awaiting.munira.time | 1:30 م | 1:30 PM |
| awaiting.munira.suggest | الأقرب: نواف الزهراني | Nearest: Nawaf Al-Zahrani |
| awaiting.munira.suggestMeta | 3.5 كم · فاضي من 12:00 م | 3.5 km · free from 12:00 PM |
| awaiting.assign | عيّنها | Assign |
| awaiting.choose | اختر ممارس | Choose practitioner |
| assigned.title | زيارات اليوم الموزّعة | Assigned visits today |
| assigned.all | كل الزيارات | All visits |
| assigned.salma.time | 8:00 ص | 8:00 AM |
| assigned.salma.line1 | سلمى الشهري · الشفا | Salma Al-Shehri · Al Shifa |
| assigned.salma.line2 | زيارة تمريض منزلية · منى القحطاني | Home nursing visit · Mona Al-Qahtani |
| assigned.salma.status | خلصت | Done |
| assigned.abdulrahman.time | 9:30 ص | 9:30 AM |
| assigned.abdulrahman.line1 | عبدالرحمن العتيبي · بدر | Abdulrahman Al-Otaibi · Badr |
| assigned.abdulrahman.line2 | علاج طبيعي · الجلسة 5 من 12 · ماجد السبيعي | Physio · session 5 of 12 · Majed Al-Subaie |
| assigned.abdulrahman.status | في الجلسة | In session |
| assigned.noura.time | 10:00 ص | 10:00 AM |
| assigned.noura.line1 | نورة الخالدي · العزيزية | Noura Al-Khalidi · Aziziyah |
| assigned.noura.line2 | سحب عينة دم · نواف الزهراني | Blood sample · Nawaf Al-Zahrani |
| assigned.noura.status | في الطريق · 12 دقيقة | On the way · 12 min |
| assigned.faisal.time | 10:30 ص | 10:30 AM |
| assigned.faisal.line1 | فيصل القرني · الدار البيضاء | Faisal Al-Qarni · Ad Dar Al Baida |
| assigned.faisal.line2 | تغيير ضماد جرح · تركي الدوسري | Wound dressing · Turki Al-Dosari |
| assigned.faisal.status | متأخر 10 دقايق | 10 min late |
| map.title | على الخريطة | On the map |
| map.live | مباشر | Live |
| map.branchPin | الفرع | Branch |
| map.legend.awaiting | بانتظار التوزيع | Awaiting assignment |
| map.legend.late | متأخر | Late |
| map.legend.practitioner | ممارس | Practitioner |
| prac.title | الممارسون اليوم | Practitioners today |
| prac.mona.name / role | منى القحطاني / ممرضة | Mona Al-Qahtani / Nurse |
| prac.mona.initials | من | MQ |
| prac.mona.load | 2 من 5 زيارات | 2 of 5 visits |
| prac.mona.status | متاحة | Available |
| prac.majed.name / role | ماجد السبيعي / علاج طبيعي | Majed Al-Subaie / Physiotherapist |
| prac.majed.initials | ما | MS |
| prac.majed.load | 3 من 4 زيارات | 3 of 4 visits |
| prac.majed.status | في زيارة | On a visit |
| prac.nawaf.name / role | نواف الزهراني / سحب عينات | Nawaf Al-Zahrani / Phlebotomist |
| prac.nawaf.initials | نز | NZ |
| prac.nawaf.load | 4 من 6 زيارات | 4 of 6 visits |
| prac.nawaf.status | في الطريق | On the way |
| prac.turki.name / role | تركي الدوسري / ممرض | Turki Al-Dosari / Nurse |
| prac.turki.initials | تد | TD |
| prac.turki.load | 3 من 5 زيارات | 3 of 5 visits |
| prac.turki.status | متأخر | Late |
| prac.rima.name / role | ريما الحارثي / علاج طبيعي | Rima Al-Harithi / Physiotherapist |
| prac.rima.initials | رح | RH |
| prac.rima.load | 1 من 4 زيارات | 1 of 4 visits |
| prac.rima.status | متاحة | Available |

**Data seen**
- **KPIs**
  - Visits today: 18 (6 practitioners on shift)
  - Awaiting: 3 (next at 11:00 AM)
  - On the way: 4 (avg. arrival 14 min)
  - Late: 1 (Turki Al-Dosari, 10 min)
- **Awaiting visits** (each: patient AR/EN · district · service · time · suggested practitioner · distance · free from)
  1. هيا المطيري / Haya Al-Mutairi · نمار/Namar · home nursing visit · 11:00 AM → Mona Al-Qahtani, 2.8 km, free from 10:30 AM
  2. خالد البقمي / Khalid Al-Buqami · المنصورية/Al Mansuriyah · physiotherapy session · 12:00 PM → Rima Al-Harthi, 4.1 km, free from 11:30 AM
  3. منيرة الغامدي / Munira Al-Ghamdi · الشفا/Al Shifa · blood sample · 1:30 PM → Nawaf Al-Zahrani, 3.5 km, free from 12:00 PM
- **Assigned visits today** (each: time · patient · district · service · practitioner · status)
  - 8:00 AM · Salma Al-Shehri · Al Shifa · home nursing · Mona · Done (Success)
  - 9:30 AM · Abdulrahman Al-Otaibi · Badr · physio session 5 of 12 · Majed · In session (Info)
  - 10:00 AM · Noura Al-Khalidi · Aziziyah · blood sample · Nawaf · On the way · 12 min (Primary soft)
  - 10:30 AM · Faisal Al-Qarni · Ad Dar Al Baida · wound dressing · Turki · 10 min late (Destructive)
- **Practitioners** (name · role · load · bar ratio · status badge)
  - Mona Al-Qahtani · nurse (f) · 2/5 · r=0.40 · Available (Success)
  - Majed Al-Subaie · physio · 3/4 · r=0.75, **amber bar** · On a visit (Info)
  - Nawaf Al-Zahrani · phlebotomist · 4/6 · r=0.667 · On the way (Primary)
  - Turki Al-Dosari · nurse (m) · 3/5 · r=0.60 · Late (Destructive)
  - Rima Al-Harthi · physio (f) · 1/4 · r=0.25 · Available (Success)
- **Map pins**: Branch; Nawaf (info/car); Majed (info/profile-circle); Turki (destructive/car); Haya and Munira (warning/location).

**Behaviour / rules visible**
- Each awaiting visit gets an auto suggestion: the nearest free practitioner, with distance and free-from time.
  - Assign accepts the suggestion.
  - Choose practitioner opens a manual pick (that overlay is covered elsewhere).
- Auto-assign, the page primary action, assigns all awaiting visits.
- Assigned rows are links (`<a>`) that open the visit.
- "All visits" goes to the Visits tab.
- **Load bar colour rule**: fill is primary below 0.75 and warning (amber) at 0.75 or above (Majed 3/4).
- Status → badge tone:
  - Done = success
  - In session / On a visit = info
  - On the way = primary soft
  - Late = destructive
  - Available = success
  - Time = secondary
  - Awaiting count = warning
  - Live = success
- The pin colour scheme matches the legend: practitioner = info, late = destructive, awaiting = warning, branch = primary.
- AR wording follows gender: «فاضية» for women, «فاضي» for Nawaf; «متاحة» for women, «متأخر» for Turki; «ممرضة» / «ممرض».

**Flags**
- **Name spelling mismatch (EN):** "Rima Al-Harthi" in the suggestion vs "Rima Al-Harithi" in Practitioners today. AR is «ريما الحارثي» in both. Pick one; the suggestion spelling looks like the intended one.
- **EN 1440 practitioner names wrap to 2 lines** ("Mona Al- / Qahtani", "Majed Al- / Subaie", "Nawaf Al- / Zahrani", "Rima Al- / Harithi") in the 380 side column. This is a layout defect: the name column is squeezed by the load block and badge. At 768 (full width) the names fit.
- **Counts don't fully add up:**
  - "6 practitioners on shift", but Practitioners today lists 5.
  - "On the way 4", but only 1 practitioner (Nawaf) and 1 assigned row show on the way. The list is probably partial, so this may be fine.
  - 3 awaiting visits, but only 2 awaiting (amber) pins on the map. Khalid has none.
- AR minute wording is mixed: «10 دقايق» (stat + late badge) vs «12 دقيقة» / «14 دقيقة». Saudi tone allows «دقايق», but it should be consistent.
- EN "Physio · session 5 of 12" (abbreviated, lowercase) vs the Awaiting card's "Physiotherapy session". Minor.
- The header search placeholder differs: AR «دوّر على مريض، حجز أو فاتورة» (patient, booking or invoice) vs EN "Search patients or bookings". This is the shared Portal Header, so it is likely out of scope.
- The load bar is a hand-built frame, not a DS Progress instance. Code should use the DS Progress (h-1.5, w-20) with the 0.75 warning rule.
- Equal heights: stat cards are equal. The body columns are not, and don't need to be (stacked cards).
- No gold, no ghost buttons, no formal «تم». Button order in AR is correct (primary rightmost).

---

### States (AR Loading 2034:4415 / AR Empty 2034:4951 / AR Error 2034:5342 / EN Loading 2037:15337 / EN Empty 2037:16042 / EN Error 2037:16673)

**Which tab?**
- All 6 frames are drawn on the **Daily dispatch** tab: it is active in the Tabs, and the Auto-assign page action is present and enabled.
- Header, breadcrumb (Home › Home care) and sidebar (Home care counter **3**) are the same as on the dispatch frames.

**Loading: skeleton shape**
- **Stats · loading**: 4 equal cards (120 high, 20 padding, 12 gap). Each has 3 Skeleton bars:
  - 120×14 (label)
  - 80×28 (value)
  - 160×12 (sub-line)
  - Bar alignment looks wrong in both languages. In AR the bars sit on the LEFT (x=21), even though Arabic text is right-aligned. In EN they sit on the RIGHT (x=127/167/87 in a 268 card). So the bars sit at the END side in both, opposite to where the text starts. In code, start-align them.
- **Body · loading** (1120 wide, 393 high, gap 16) has two parts:
  - **Visits · loading** (664 wide), a table-like list:
    - 1 header row (46 high) with 3 bars, 14 high: 90 · 460 · 40
    - 5 data rows (69 high), each with bars 90×20 · 460×36 · 40×20 (AR) and 40 · 460 · 90 (EN)
    - So: a short status/time cell, a wide two-line text cell, and another short cell.
  - **Map · loading** (440 wide): a card holding one "Map skeleton" 406×359.
  - **Column placement**: AR has visits on the LEFT and map on the RIGHT; EN has map on the left and visits on the right.
- No Awaiting-card or Practitioners-card skeleton is drawn.

**Empty**
- Drawn as a single **Empty card**: a full-width card with 64 vertical padding, holding the DS **Empty** component (360 wide):
  - icon `home-2` in a primary-soft circle
  - Title
  - one line of body text
  - one Default Button
- Stats and body are hidden; only the tabs row + Auto-assign remain.

**Error**
- A single **Error card**: full width, 64 vertical padding, 16 gap, centred. It holds:
  - a 56 destructive-soft circle with `danger` 28 (destructive)
  - Title
  - description
  - actions: **Retry** (Default, icon `refresh`) + **Support** (Outline, icon `headphone`)
- Button order: EN is Try again (left) then Contact support. AR has «جرّب مرة ثانية» rightmost and «كلّم الدعم» to its left. Correct.

**DS components seen**
- Skeleton (type Line)
- Empty
- Button Default/Outline 36 with icons
- Card
- Tabs, Portal Header, Sidebar

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| dispatch.empty.title | ما فيه زيارات منزلية اليوم | No home visits today |
| dispatch.empty.body | أول ما يحجز مريض زيارة منزلية من نبضي أو تضيفها أنت، تطلع هنا عشان توزعها على الممارسين. | When a patient books a home visit on Nabdi or you add one, it shows here so you can assign it. |
| dispatch.empty.cta | شوف خطط الرعاية | View care plans |
| dispatch.error.title | ما قدرنا نجيب زيارات اليوم | We couldn’t load today’s visits |
| dispatch.error.body | صار خلل بالاتصال. الممارسين يقدرون يكملون زياراتهم من تطبيقهم. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. | A connection problem. Practitioners can carry on from their app. Try again; if it keeps happening, contact support. |
| dispatch.error.retry | جرّب مرة ثانية | Try again |
| dispatch.error.support | كلّم الدعم | Contact support |

(The EN error title uses a curly apostrophe ’.)

**Behaviour / rules visible**
- Empty → the CTA goes to the Care plans tab.
- The empty body text states the rule: visits come from Nabdi bookings or are added manually.
- Error tells the user that practitioners keep working from their app. Retry refetches; Support opens Help / contact.
- Auto-assign stays enabled in all three states. In code it should probably be disabled while loading, on empty and on error (nothing to assign). Note this as a decision for the lead.

**Flags**
- **The loading skeleton does not mirror the real dispatch layout** (the DS Skeleton rule is "Mirror real layout while loading"):
  - Body columns are swapped. Real AR has the side column (map) on the LEFT and the main column on the right; the skeleton puts the map on the RIGHT in AR and on the LEFT in EN.
  - Widths are 664/440, against 724/380 in the real layout.
  - It draws a table plus a map, while the real layout is the Awaiting cards + Assigned list in the main column and Map + Practitioners in the side column.
  - Stat skeletons are 120 high against 146–162 real.
  - Recommendation: in code, build the skeleton to the real layout (4 stat skeletons; main column = awaiting-card blocks + list rows; side = 240 map block + 5 avatar rows).
- **Skeleton render artifact:** the Skeleton instances are type "Line", which contains two 240/180×12 bars. Resized to 120×14 etc., they overflow, so the screenshot shows stacked double bars. Row skeletons also bleed past the visits card into the map card (around x 640–712 in AR). In code, use single `Skeleton` blocks at the stated sizes.
- The Map skeleton renders as two short lines in an empty white card, not a block. Use a 240-high block in code.
- Empty / Error body lines are `whitespace-nowrap` and wider than the 360 Empty container: they overflow visually but are centred within the card. In code, let them wrap with a max width.
- The AR empty body uses «تطلع هنا عشان توزعها»; the tone is fine. No formal «تم», no imperative toast, no gold, no ghost buttons.
- No 768 state frames exist. Only 1440 is drawn for the states.

---

### 2.2 Pass 2 · Visits tab + Practitioners tab


Read pass on 2026-12-14. Full get_design_context on the four 1440 "Content" frames. Screenshots for all 8 frames. No rate limits hit; every node in scope was read.
Screenshots: `C:/Users/MIRO/AppData/Local/Temp/claude/s/831781336439/scratchpad/map4/figma/` → `visits-ar-1440.png`, `visits-ar-768.png`, `visits-en-1440.png`, `visits-en-768.png`, `practitioners-ar-1440.png`, `practitioners-ar-768.png`, `practitioners-en-1440.png`, `practitioners-en-768.png`.

Both tabs share this header and tab strip:
- Breadcrumb (header): AR `الرئيسية` › `الرعاية المنزلية` | EN `Home` › `Home care`. The crumb does not name the tab.
- Tabs (DS `Tabs`, Segmented glass track. AR first tab on the right): AR `التوزيع اليومي` · `الزيارات` · `خطط الرعاية` · `الممارسون` | EN `Daily dispatch` · `Visits` · `Care plans` · `Practitioners`. The active tab is drawn as a white pill with its label in primary.

---

### Visits tab (AR 1440 2026:1105 / AR 768 2026:1942 / EN 1440 2037:7737 / EN 768 2037:8683)
Content frame ids: AR 2026:1354, EN 2037:7740. Table AR 2026:1585, EN 2037:7749. Foot AR 2026:1940, EN 2037:7924.

- **Layout (1440)**: Content padding 32, vertical gap 24.
  - Row 1 "Tabs row" (space-between): the Tabs sit at the start (AR right / EN left). "Page actions" sits at the end with Export (Outline) and Auto-assign (Primary), gap 8. AR order from the left edge is `صدّر` then `وزّع تلقائي`, so the primary is innermost and the RTL rule holds. EN order is `Export`, `Auto-assign`.
  - Row 2 "Filters" (gap 12): Search Input (flex-1), then three Selects at 180 px each. AR reads right→left: search, `اليوم وأمس`, `كل الحالات`, `كل الممارسين`. EN reads left→right: search, `Today and yesterday`, `All statuses`, `All practitioners`.
  - Row 3 is a table card: radius-xl 14, border, shadow-sm, overflow clip.
    - Head row: bg muted, px 20 py 10, gap 12.
    - Columns in reading order: Visit ID 110 · When 150 · Patient flex-1 · Service 180 · Practitioner 160 · Status 160 · actions 52 (an empty header cell).
    - Body rows: px 20 py 12, border-top, about 71 px tall. Each whole row is a link (`<a>`, cursor pointer).
    - Foot: px 20 py 12, space-between. The caption sits at the start and the Pagination at the end.
- **Layout (768)**:
  - The Tabs stay. Page actions collapse to one round primary icon button with the magic-star icon at the end. **Export is dropped at 768.**
  - Filters: search (flex) + `Today and yesterday` + `All statuses`. **The Practitioner select is dropped.**
  - The table becomes a stacked list card. Each row shows:
    - line 1: `Patient · District` (medium)
    - line 2: `Service · When` (muted, small)
    - line 3: the Visit ID in primary
    - the status badge at mid-row, and the row menu at the end
  - **The practitioner name is not shown at 768.** The foot is the same as at 1440 (caption + full pager).
- **DS components**:
  - `Tabs`/`Tab Trigger` (Segmented)
  - `Button` Outline + Icon/export (iconsax `export`)
  - `Button` Primary + Icon/magic-star (iconsax `magic-star`)
  - `Select` default 36 with Icon/arrow-down-2
  - `Input` default 36, placeholder state
  - `Badge` Soft: Warning, Destructive, Primary, Info, Success, Secondary
  - `Icon Button` Outline 32 with Icon/more ("Row menu")
  - `Pagination` (Prev/Next are Outline buttons with icon arrow-left-2/arrow-right-2; active page uses primary-soft + primary border)
  - Fonts: AR IBM Plex Sans Arabic; EN Inter. IDs use Inter Medium 14 in primary in both languages.

**Copy table — chrome**
| proposed key | AR | EN |
|---|---|---|
| homecare.visits.export | صدّر | Export |
| homecare.visits.autoAssign | وزّع تلقائي | Auto-assign |
| homecare.visits.filter.practitioner (all) | كل الممارسين | All practitioners |
| homecare.visits.filter.status (all) | كل الحالات | All statuses |
| homecare.visits.filter.date (default) | اليوم وأمس | Today and yesterday |
| homecare.visits.search.placeholder | دوّر برقم الزيارة أو اسم المريض | Search by visit ID or patient |
| homecare.visits.col.id | رقم الزيارة | Visit ID |
| homecare.visits.col.when | الموعد | When |
| homecare.visits.col.patient | المريض | Patient |
| homecare.visits.col.service | الخدمة | Service |
| homecare.visits.col.practitioner | الممارس | Practitioner |
| homecare.visits.col.status | الحالة | Status |
| homecare.visits.unassigned | ما تعيّن | Not assigned |
| homecare.visits.footer.showing | يعرض 10 من 31 زيارة | Showing 10 of 31 visits |
| pagination.previous | السابق | Previous |
| pagination.next | التالي | Next |
| pagination pages shown | 1 · 2 (active) · 3 · … · 10 | 1 · 2 (active) · 3 · … · 10 |

**Copy table — status badges (variant)**
| key | AR | EN | Badge variant |
|---|---|---|---|
| status.awaitingAssignment | بانتظار التوزيع | Awaiting assignment | Warning soft |
| status.late (with minutes) | متأخر 10 دقايق | 10 min late | Destructive soft |
| status.onTheWay | في الطريق | On the way | Primary soft |
| status.inSession | في الجلسة | In session | Info soft |
| status.done | خلصت | Done | Success soft |
| status.cancelled | انلغت | Cancelled | Secondary soft |
| status.patientNotHome | المريض ما كان موجود | Patient not home | Destructive soft |

**Copy table — services**
| key | AR | EN |
|---|---|---|
| service.bloodSample | سحب عينة دم | Blood sample |
| service.physio | جلسة علاج طبيعي | Physiotherapy session |
| service.nursingVisit | زيارة تمريض منزلية | Home nursing visit |
| service.woundDressing | تغيير ضماد جرح | Wound dressing |

**Data seen — all 10 rows, word for word (in drawn order)**
| ID | When AR | When EN | Patient AR | Patient EN | District AR | District EN | Service | Practitioner AR | Practitioner EN | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| NB-HV-4825 | اليوم · 1:30 م | Today · 1:30 PM | منيرة الغامدي | Munira Al-Ghamdi | الشفا | Al Shifa | سحب عينة دم / Blood sample | ما تعيّن (muted) | Not assigned (muted) | بانتظار التوزيع / Awaiting assignment |
| NB-HV-4824 | اليوم · 12:00 م | Today · 12:00 PM | خالد البقمي | Khalid Al-Buqami | المنصورية | Al Mansuriyah | جلسة علاج طبيعي / Physiotherapy session | ما تعيّن | Not assigned | بانتظار التوزيع / Awaiting assignment |
| NB-HV-4823 | اليوم · 11:00 ص | Today · 11:00 AM | هيا المطيري | Haya Al-Mutairi | نمار | Namar | زيارة تمريض منزلية / Home nursing visit | ما تعيّن | Not assigned | بانتظار التوزيع / Awaiting assignment |
| NB-HV-4822 | اليوم · 10:30 ص | Today · 10:30 AM | فيصل القرني | Faisal Al-Qarni | الدار البيضاء | Ad Dar Al Baida | تغيير ضماد جرح / Wound dressing | تركي الدوسري | Turki Al-Dosari | متأخر 10 دقايق / 10 min late |
| NB-HV-4821 | اليوم · 10:00 ص | Today · 10:00 AM | نورة الخالدي | Noura Al-Khalidi | العزيزية | Aziziyah | سحب عينة دم / Blood sample | نواف الزهراني | Nawaf Al-Zahrani | في الطريق / On the way |
| NB-HV-4820 | اليوم · 9:30 ص | Today · 9:30 AM | عبدالرحمن العتيبي | Abdulrahman Al-Otaibi | بدر | Badr | جلسة علاج طبيعي / Physiotherapy session | ماجد السبيعي | Majed Al-Subaie | في الجلسة / In session |
| NB-HV-4819 | اليوم · 8:00 ص | Today · 8:00 AM | سلمى الشهري | Salma Al-Shehri | الشفا | Al Shifa | زيارة تمريض منزلية / Home nursing visit | منى القحطاني | Mona Al-Qahtani | خلصت / Done |
| NB-HV-4811 | 3 رجب · 4:00 م | 3 Rajab · 4:00 PM | بدر الحربي | Badr Al-Harbi | العزيزية | Aziziyah | جلسة علاج طبيعي / Physiotherapy session | ريما الحارثي | Rima Al-Harithi | خلصت / Done |
| NB-HV-4809 | 3 رجب · 11:00 ص | 3 Rajab · 11:00 AM | لطيفة السهلي | Latifa Al-Sahli | نمار | Namar | زيارة تمريض منزلية / Home nursing visit | منى القحطاني | Mona Al-Qahtani | انلغت / Cancelled |
| NB-HV-4806 | 2 رجب · 5:30 م | 2 Rajab · 5:30 PM | سعود الشمري | Saud Al-Shammari | الشفا | Al Shifa | سحب عينة دم / Blood sample | نواف الزهراني | Nawaf Al-Zahrani | المريض ما كان موجود / Patient not home |

- Dates are Hijri day + month name only (`3 رجب` / `3 Rajab`), with no year and no Gregorian date. "Today" = اليوم. Times use the 12 h clock with ص/م (AR) or AM/PM (EN). Digits are Latin in both languages.
- Districts: الشفا Al Shifa, المنصورية Al Mansuriyah, نمار Namar, الدار البيضاء Ad Dar Al Baida, العزيزية Aziziyah, بدر Badr.
- Row 768 format: AR `منيرة الغامدي · الشفا` / `سحب عينة دم · اليوم · 1:30 م` / `NB-HV-4825`. EN `Munira Al-Ghamdi · Al Shifa` / `Blood sample · Today · 1:30 PM` / `NB-HV-4825`.

**Behaviour/rules visible**
- Unassigned rows show the practitioner as muted `ما تعيّن` / `Not assigned`, and the status is always "Awaiting assignment". These rows are what Auto-assign targets.
- The late badge carries the minute count (`متأخر 10 دقايق` / `10 min late`), so code needs an interpolated `{n}`.
- Rows are sorted by time, newest first, and span today plus 2–3 Rajab. The default date filter is "today and yesterday", but rows dated 2 Rajab appear as well (see flags).
- Every row has a row ⋯ menu (Outline icon button 32). Its menu items are not drawn on these frames.
- The whole row is a link, which implies it opens the visit detail.

**Flags (Visits)**
1. **Pager arrows point inward, against the DS rule** ("Arrows point outward in both languages").
   - EN `Previous` has a right-pointing chevron. It should point left.
   - In AR, `السابق` (rightmost) has a left-pointing chevron and `التالي` (leftmost) has a right-pointing chevron. Both point inward.
   - Same at 1440 and 768.
2. **Pager numbers don't add up.** The caption says 10 of 31 visits, which is 4 pages. The pager shows 10 pages with page 2 active, yet the rows look like the first page (newest first).
3. The default date filter is "Today and yesterday", but rows dated `3 رجب` and `2 رجب` are listed. If today is the "اليوم" rows, at most one of those dates can be "yesterday", so the filter does not match the data.
4. EN select `Today and yesterday` is truncated to "Today and yester…" at 1440 (180 px) and "Today and ye…" at 768. AR fits.
5. At 768, Export and the Practitioner filter disappear and the practitioner name is not shown in rows. Confirm this is intended.
6. The AR status `خلصت` is feminine past tense (refers to the visit, زيارة, which is feminine), which is fine. `انلغت` is also fine and Saudi conversational. No formal «تم» was found. No gold is used. No ghost buttons (Export is Outline).

---

### Practitioners tab (AR 1440 2026:3712 / AR 768 2026:4308 / EN 1440 2037:10965 / EN 768 2037:11771)
Content frame ids: AR 2026:3961, EN 2037:10968. Table AR 2026:4092, EN 2037:10975.

- **Layout (1440)**:
  - Row 1: Tabs at the start; the end has one Primary button `أضف ممارس` / `Add practitioner` with Icon/user-add.
  - Row 2 "Filters":
    - AR: search Input (flex-1) on the right and a Select (200 px) on the left.
    - EN: search (flex-1) then a Select (200 px).
  - Row 3 table card, same card style as Visits.
    - Columns in reading order: Practitioner flex-1 · Branch 130 · Visits today 170 · Rating 90 · Status 180 · actions 52.
    - Rows are `<button>` elements (whole row clickable), py 12.
    - Practitioner cell:
      - Avatar 40 with initials on a primary-soft background.
      - Name in Label 16 medium; role on a caption line below.
    - Load cell:
      - A caption `x of y visits` above a 6 px progress bar (muted track, radius-full).
      - Bar fill colour: primary, or **warning (amber) when the ratio is ≥ 0.75**. Layer name `Bar · load |r=0.750`.
      - The AR bar fills from the right.
    - Rating cell: the number (Inter medium 14) next to Icon/star-1 at 14 px, drawn in amber/yellow outline. AR order is number then star (star on the left); EN order is star then number.
  - **No pagination/footer and no stat cards** on this tab. The table has 6 rows and no foot row.
- **Layout (768)**:
  - The Add button collapses to a round primary icon button (user-add).
  - Filters: search + select.
  - Rows show: avatar · name / `role · branch` · load caption + bar · status badge · ⋯.
  - **The Rating column is dropped at 768**, and Branch is merged into the role line.
- **DS components**:
  - `Tabs`
  - `Button` Primary + Icon/user-add (iconsax `user-add`)
  - `Input`, `Select`
  - `Avatar` Initials
  - `Badge` Soft: Success, Info, Primary, Destructive, Secondary
  - Progress bar (raw frames named "Bar · load", not a DS Progress instance)
  - Icon/star-1 (iconsax `star-1`)
  - `Icon Button` Row menu with Icon/more

**Copy table — chrome**
| proposed key | AR | EN |
|---|---|---|
| homecare.prac.add | أضف ممارس | Add practitioner |
| homecare.prac.search.placeholder | دوّر باسم الممارس | Search practitioners |
| homecare.prac.filter.role (all) | كل التخصصات | All roles |
| homecare.prac.col.practitioner | الممارس | Practitioner |
| homecare.prac.col.branch | الفرع | Branch |
| homecare.prac.col.load | زيارات اليوم | Visits today |
| homecare.prac.col.rating | التقييم | Rating |
| homecare.prac.col.status | الحالة | Status |
| homecare.prac.load | {x} من {y} زيارات | {x} of {y} visits |
| homecare.prac.load.none | ما عنده زيارات | No visits |

**Copy table — practitioner statuses**
| key | AR | EN | Badge |
|---|---|---|---|
| prac.status.available | متاحة | Available | Success soft |
| prac.status.onVisit | في زيارة | On a visit | Info soft |
| prac.status.onTheWay | في الطريق | On the way | Primary soft |
| prac.status.late | متأخر | Late | Destructive soft |
| prac.status.onLeaveUntil | إجازة لين 6 رجب | On leave until 6 Rajab | Secondary soft |

**Copy table — roles**
| key | AR | EN |
|---|---|---|
| role.nurse (f) | ممرضة | Nurse |
| role.nurse (m) | ممرض | Nurse |
| role.physio (m) | أخصائي علاج طبيعي | Physiotherapist |
| role.physio (f) | أخصائية علاج طبيعي | Physiotherapist |
| role.phlebotomist | سحب عينات | Phlebotomist |

**Data seen — all 6 rows**
| Row layer | Name AR | Name EN | Avatar AR / EN | Role AR / EN | Branch AR / EN | Load AR / EN (bar ratio, colour) | Rating | Status AR / EN |
|---|---|---|---|---|---|---|---|---|
| Mona | منى القحطاني | Mona Al-Qahtani | من / MQ | ممرضة / Nurse | العزيزية / Aziziyah | 2 من 5 زيارات / 2 of 5 visits (0.40 primary) | 4.9 | متاحة / Available |
| Majed | ماجد السبيعي | Majed Al-Subaie | ما / MS | أخصائي علاج طبيعي / Physiotherapist | العزيزية / Aziziyah | 3 من 4 زيارات / 3 of 4 visits (0.75 warning) | 4.8 | في زيارة / On a visit |
| Nawaf | نواف الزهراني | Nawaf Al-Zahrani | نز / NZ | سحب عينات / Phlebotomist | العزيزية / Aziziyah | 4 من 6 زيارات / 4 of 6 visits (0.667 primary) | 4.7 | في الطريق / On the way |
| Turki | تركي الدوسري | Turki Al-Dosari | تد / TD | ممرض / Nurse | النسيم / Al Naseem | 3 من 5 زيارات / 3 of 5 visits (0.60 primary) | 4.6 | متأخر / Late |
| Rima | ريما الحارثي | Rima Al-Harithi | رح / RH | أخصائية علاج طبيعي / Physiotherapist | العزيزية / Aziziyah | 1 من 4 زيارات / 1 of 4 visits (0.25 primary) | 4.9 | متاحة / Available |
| Hind | هند العمري | Hind Al-Omari | هع / HO | ممرضة / Nurse | النسيم / Al Naseem | ما عنده زيارات / No visits (no bar) | 4.8 | إجازة لين 6 رجب / On leave until 6 Rajab |

There is no "areas" field. The only location per practitioner is **Branch** (العزيزية / النسيم), and there are no service-area chips. No stats strip is drawn.

**Behaviour/rules visible**
- Load = today's assigned visits out of the daily capacity. The bar turns warning at ≥ 75 %. A practitioner on leave shows "no visits" with no bar.
- Status is live field state (available / on a visit / on the way / late / on leave until a Hijri date).
- The statuses agree with the Visits tab:
  - Nawaf is "on the way", matching visit 4821.
  - Majed is "on a visit", matching 4820 "in session".
  - Turki is "late", matching 4822.
- Each row is clickable (button) and has a ⋯ menu. Menu items are not drawn.

**Flags (Practitioners)**
1. **AR/EN filter mismatch**: AR `كل التخصصات` ("all specialties") vs EN `All roles`. AR search `دوّر باسم الممارس` ("search by practitioner name") vs EN `Search practitioners`. Pick one meaning (role vs specialty).
2. **AR avatar initials are inconsistent**. Four rows use first + last-name initials (نز, تد, رح, هع, matching EN NZ/TD/RH/HO). Mona = `من` and Majed = `ما` use the first two letters of the first name instead; by the same pattern they should be `مق`/`مس`, matching EN MQ/MS.
3. **Gender agreement**: Hind (female, ممرضة) has load text `ما عنده زيارات` (masculine). It should be `ما عندها زيارات`, or use a neutral form such as `ما فيه زيارات`. The other AR statuses agree with gender: متاحة for Mona/Rima (f), متأخر for Turki (m).
4. **Row menu buttons are squished**: the instance has h 32 but no width, so they render as narrow tall pills at 1440 and 768, in both AR and EN. On the Visits tab they are proper 32×32 squares. Code should use the 32×32 icon button.
5. The star icon is amber/yellow. The DS rule says gold is for offers only; this looks like the warning/amber star, not the offer gold. Confirm the token (`warning` vs `offer`).
6. No pagination or footer, while Visits has one. There are no stats either, even though the brief expected them.
7. The progress bar is built from raw frames, not a DS Progress component. Implement with the DS Progress component (warning tone ≥ 0.75).
8. At 768 the Rating column is dropped. Confirm this is intended.

---

### 2.3 Pass 3 · Visit detail, Care plans tab, Care plan detail


How this was read: get_design_context on each 1440 "Content" frame (AR and EN), and screenshots of all 12 frames. The header crumbs and the 768 layouts come from the screenshots. No reads failed and there were no rate limits.
Screenshots are in `C:/Users/MIRO/AppData/Local/Temp/claude/s/831781336439/scratchpad/map4/figma/`:
`visitdetail-{ar,en}-{1440,768}.png`, `careplans-{ar,en}-{1440,768}.png`, `plandetail-{ar,en}-{1440,768}.png`.

Shared shell: the sidebar shows Home care as active with count badge 3. The header has the crumbs, the "Accepting bookings" switch, search, the language button, the bell and the avatar. All three pages follow the compact page top: there is no title block, and the page CTAs sit at the end of the tabs row (left in AR, right in EN).

---

### Visit detail NB-HV-4821 (AR 1440 2027:2910 / AR 768 2027:3486 / EN 1440 2037:12389 / EN 768 2037:13155)

**Layout**
- Content padding is 32 and the gap is 24. Order: Tabs row (page actions only, no tabs), then Body.
- 1440 Body is a 2-column flex with gap 16:
  - **Main column** (flex-1, about 724 wide): Map card, then Timeline card.
  - **Side column** (fixed 380): Patient card, then Practitioner card, then Send-tracking-link card. Gap 16.
  - In AR the main column is on the right and the side column on the left. EN mirrors this (main left, side right).
- Cards: card bg, 1px border, radius-xl 14, Shadow/sm, padding 24, inner gap 12.
- Map: muted bg, height 280, radius 12. White "road" bars sit on it. There are 2 pins, each 28px round with a 2px white border:
  - Practitioner pin: info blue, Icon/car, with a white label chip.
  - Patient pin: warning amber, Icon/location, with a label chip.
- ETA row (gap 16) has 3 icon+text items. In EN they read left to right: Left 9:48 AM (timer-1), 4.6 km (routing-2), Arrives in 12 min (clock). AR mirrors them right to left as طلع 9:48 ص, 4.6 كم, يوصل بعد 12 دقيقة.
- Timeline: 7 rows. Each row has a 12px dot plus 2 lines of text (Label sm 14 and Caption 12), gap 10. The dot sits on the start side (right in AR).
- **768 (AR and EN)**: there is one column, full width. Card order: Map, Timeline, Patient, Practitioner, Send link.
  - The page actions shrink to ONE icon-only round primary button (arrow-swap = Change practitioner). **Cancel visit is not drawn at 768** (see Flags).
  - The crumbs collapse to `Home > ••• > NB-HV-4821` (AR `الرئيسية ••• > NB-HV-4821`).
  - The sidebar becomes the icon rail.

**DS components seen**
- Button default (Primary, size default 36) "Change practitioner", Icon/arrow-swap-horizontal.
- Button Outline (Secondary, default 36) "Cancel visit", Icon/close-circle.
- Button Outline sm 32 ×2: Call (Icon/call) and Message (Icon/message).
- Button default sm 32 "Send link", Icon/send-2.
- Badge Soft Primary "On the way".
- Avatar initials 40, twice.
- Alert warning tone with Icon/danger (patient note).
- Choice Row + Checkbox, 4 of them:
  - 3 are checked.
  - Email is unchecked and the whole row is at opacity 50%, which is the disabled state.
- Icons: car, location, clock, routing-2, timer-1.
- Text styles: Title 18 SemiBold for card titles, Label 16 for names, Caption 12 for meta.

**Copy table**
| key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.homeCare | الرعاية المنزلية | Home care |
| crumb.visitId | NB-HV-4821 | NB-HV-4821 |
| action.cancelVisit | ألغِ الزيارة | Cancel visit |
| action.changePractitioner | بدّل الممارس | Change practitioner |
| map.title | وين وصل | Live location |
| map.badge.onTheWay | في الطريق | On the way |
| map.pin.practitioner | نواف الزهراني | Nawaf Al-Zahrani |
| map.pin.patientHome | بيت المريضة | Patient’s home |
| eta.arrivesIn | يوصل بعد 12 دقيقة | Arrives in 12 min |
| eta.distance | 4.6 كم | 4.6 km |
| eta.left | طلع 9:48 ص | Left 9:48 AM |
| timeline.title | مراحل الزيارة | Visit timeline |
| step1.title | انطلبت من نبضي | Booked on Nabdi |
| step1.meta | 3 رجب · 8:12 م | 3 Rajab · 8:12 PM |
| step2.title | توزّعت على نواف الزهراني | Assigned to Nawaf Al-Zahrani |
| step2.meta | 4 رجب · 7:40 ص · تلقائي | 4 Rajab · 7:40 AM · auto |
| step3.title | طلع للمريضة | Left for the patient |
| step3.meta | 9:48 ص | 9:48 AM |
| step4.title | في الطريق | On the way |
| step4.meta | يوصل تقريبًا 10:12 ص | ETA 10:12 AM |
| step5.title | وصل وسجّل دخول | Arrived and checked in |
| step5.meta | بالموقع | By location |
| step6.title | المريضة أكدت الجلسة برمزها | Patient confirmed with her code |
| step6.meta | 6 أرقام من تطبيق نبضي أو رسالة | 6 digits from the Nabdi app or SMS |
| step7.title | خلصت وسجّل خروج | Done and checked out |
| step7.meta | المبلغ يدخل تسوية الأسبوع | Amount joins the weekly settlement |
| patient.title | المريضة | Patient |
| patient.name | نورة الخالدي | Noura Al-Khalidi |
| patient.meta | أنثى · 34 سنة | Female · 34 yrs |
| patient.avatar | نخ | NK |
| patient.district.label | الحي | District |
| patient.district.value | العزيزية | Aziziyah |
| patient.service.label | الخدمة | Service |
| patient.service.value | سحب عينة دم | Blood sample |
| patient.payment.label | الدفع | Payment |
| patient.payment.value | مدفوعة في نبضي · 150.00 ر.س | Paid on Nabdi · SAR 150.00 |
| patient.note | ملاحظة المريضة: صايمة من 10 ساعات للتحليل. | Patient note: fasting for 10 hours for the test. |
| patient.privacy | العنوان الكامل ورقم الجوال يطلعون للممارس بس وقت الزيارة. | Full address and phone are shown to the practitioner only during the visit. |
| prac.title | الممارس | Practitioner |
| prac.name | نواف الزهراني | Nawaf Al-Zahrani |
| prac.meta | سحب عينات · تقييمه 4.7 | Phlebotomist · rated 4.7 |
| prac.avatar | نز | NZ |
| prac.call | اتصل فيه | Call |
| prac.message | راسله | Message |
| send.title | أرسل رابط التتبع للمريضة | Send tracking link to patient |
| send.desc | القنوات من بيانات المريضة في ملفها | Channels from the patient’s profile |
| send.sms.label | رسالة نصية | SMS |
| send.sms.desc | على جوالها المسجّل | To her registered mobile |
| send.whatsapp.label | واتساب | WhatsApp |
| send.whatsapp.desc | على نفس الرقم | Same number |
| send.app.label | تطبيق نبضي | Nabdi app |
| send.app.desc | إشعار بالتطبيق | App notification |
| send.email.label | البريد | Email |
| send.email.disabledReason | ما عندنا بريدها | No email on file |
| send.submit | أرسل الرابط | Send link |

**Data seen**
- Visit NB-HV-4821, status On the way.
- Patient: Noura Al-Khalidi / نورة الخالدي, female, 34. District Aziziyah / العزيزية. Service Blood sample / سحب عينة دم. Paid on Nabdi, SAR 150.00.
- Practitioner: Nawaf Al-Zahrani / نواف الزهراني, phlebotomist, rating 4.7.
- Times:
  - Booked 3 Rajab 8:12 PM.
  - Assigned 4 Rajab 7:40 AM (auto).
  - Left 9:48 AM.
  - ETA 10:12 AM, arriving in 12 min, 4.6 km away.
- Only Hijri dates are shown on this page.
- Channels: SMS, WhatsApp and Nabdi app are checked. Email is unavailable.

**Behaviour / rules visible**
- Timeline states:
  - Steps 1–3 are done (green dot).
  - Step 4 is current (primary purple dot).
  - Steps 5–7 are pending: border-grey dot, and both lines of text are muted.
- Check-in happens by location (step 5).
- The session is confirmed by a 6-digit patient code from the Nabdi app or SMS (step 6).
- At checkout, the amount joins the weekly settlement (step 7).
- Privacy: the full address and phone reach the practitioner only during the visit.
- Channels come from the patient profile. A channel with no data is disabled: unchecked, 50% opacity, with the reason shown as its description.
- Assignment can be "auto" (تلقائي).

**Flags**
- 768: "Cancel visit" is missing. Only the icon-only primary (swap) button is drawn, so there is no visible way to cancel at tablet size (overflow menu not drawn).
- The 768 icon-only primary has no visible label or tooltip. It needs an aria-label.
- Gender agreement is hard-coded in AR («المريضة», «برمزها», «جوالها», «بريدها»). The code needs gender-aware strings.
- AR ETA meta «يوصل تقريبًا 10:12 ص» vs EN "ETA 10:12 AM". The meaning matches.
- No formal «تم». No gold used. No ghost buttons (all are Outline or default).

---

### Care plans tab (AR 1440 2026:2517 / AR 768 2026:3146 / EN 1440 2037:9382 / EN 768 2037:10240)

**Layout**
- **Tabs row** (justify-between):
  - Glass segmented Tabs: white 55% track, the active tab is a white chip with primary text.
  - Page action: one Primary button "New plan" with Icon/add. In AR it sits on the left and the tabs on the right; EN mirrors this.
- **Filters row** (gap 12):
  - Search Input, flex-1.
  - Status Select, fixed 200.
  - In AR the search is on the right and the select on the left; EN has search left and select right.
- **Plan cards**: 2 rows × 3 cards. Each card is flex-1, gap 16, fixed height 323, padding 24, gap 14.
  - Card structure, top to bottom:
    - **Plan top**: Avatar 40, name (Label 16) and condition (Caption), with the status Badge at the far end.
    - **Progress**: label "Session x of y" plus a % caption, then a 6px bar.
    - **3 label/value rows**.
    - **Spacer**.
    - **Outline sm "Open plan"**, pinned to the bottom start (left in EN, left/end in AR).
  - Cards are equal height. The bar fill starts on the start side: right in AR (justify-end), left in EN.
- The whole card is a link (`<a>`, cursor-pointer).
- Card order is identical in AR (right→left) and EN (left→right):
  - Row 1: Abdulrahman, Salma, Hessa.
  - Row 2: Fahd, Ibrahim, Nawal.
- **No stats row and no counts** on this tab.
- **768**:
  - 2 columns, 3 rows, in this order: Abdulrahman | Salma, Hessa | Fahd, Ibrahim | Nawal. AR puts the first card on the right.
  - Cards are still equal height per row.
  - "New plan" becomes an icon-only round "+" button.
  - Tabs stay in one row. Filters stay in one row.

**DS components seen**
- Tabs (Segmented, glass) with 4 Tab Triggers.
- Button default 36 "New plan" with Icon/add; icon-only round at 768.
- Select (Filled) "Active", Icon/arrow-down-2.
- Input (Placeholder).
- Avatar initials.
- Badge Soft variants:
  - Success "Active".
  - Warning "Paused".
  - Secondary (muted with a border) "Done".
- Progress bar, custom: muted track 6px, rounded-full. Fill colours:
  - primary normally.
  - success at 100%.
  - warning when paused.
- Button Outline sm "Open plan".

**Copy table**
| key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.homeCare | الرعاية المنزلية | Home care |
| tab.dispatch | التوزيع اليومي | Daily dispatch |
| tab.visits | الزيارات | Visits |
| tab.plans (active) | خطط الرعاية | Care plans |
| tab.practitioners | الممارسون | Practitioners |
| action.newPlan | خطة جديدة | New plan |
| filter.status.value | النشطة | Active |
| filter.search.placeholder | دوّر باسم المريض | Search by patient |
| card.frequency.label | التكرار | Frequency |
| card.practitioner.label | الممارس | Practitioner |
| card.nextSession.label | الجلسة الجاية | Next session |
| card.progress | الجلسة {n} من {total} | Session {n} of {total} |
| card.open | افتح الخطة | Open plan |
| status.active | نشطة | Active |
| status.paused | موقفة مؤقتًا | Paused |
| status.done | خلصت | Done |

Six cards, word for word, in order: row 1 (Abdulrahman, Salma, Hessa), then row 2 (Fahd, Ibrahim, Nawal).
| # | field | AR | EN |
|---|---|---|---|
| 1 | name / avatar | عبدالرحمن العتيبي / عب | Abdulrahman Al-Otaibi / AO |
| 1 | condition | علاج طبيعي بعد عملية الركبة | Physio after knee surgery |
| 1 | status | نشطة | Active |
| 1 | progress / % | الجلسة 5 من 12 / 42% | Session 5 of 12 / 42% |
| 1 | frequency | مرتين بالأسبوع | Twice a week |
| 1 | practitioner | ماجد السبيعي | Majed Al-Subaie |
| 1 | next | الثلاثاء 6 رجب · 9:30 ص | Tue 6 Rajab · 9:30 AM |
| 2 | name / avatar | سلمى الشهري / سش | Salma Al-Shehri / SS |
| 2 | condition | رعاية جرح سكري | Diabetic wound care |
| 2 | status | نشطة | Active |
| 2 | progress / % | الجلسة 8 من 20 / 40% | Session 8 of 20 / 40% |
| 2 | frequency | يوم بعد يوم | Every other day |
| 2 | practitioner | منى القحطاني | Mona Al-Qahtani |
| 2 | next | بكرة 5 رجب · 8:00 ص | Tomorrow 5 Rajab · 8:00 AM |
| 3 | name / avatar | حصة الدوسري / حد | Hessa Al-Dosari / HD |
| 3 | condition | تأهيل بعد جلطة | Stroke rehabilitation |
| 3 | status | نشطة | Active |
| 3 | progress / % | الجلسة 14 من 24 / 58% | Session 14 of 24 / 58% |
| 3 | frequency | 3 مرات بالأسبوع | 3 times a week |
| 3 | practitioner | ريما الحارثي | Rima Al-Harithi |
| 3 | next | الاثنين 5 رجب · 4:00 م | Mon 5 Rajab · 4:00 PM |
| 4 | name / avatar | فهد السلمي / فس | Fahd Al-Salmi / FS |
| 4 | condition | متابعة ضغط وسكر | BP and diabetes follow-up |
| 4 | status | نشطة | Active |
| 4 | progress / % | الجلسة 3 من 8 / 38% | Session 3 of 8 / 38% |
| 4 | frequency | مرة بالأسبوع | Weekly |
| 4 | practitioner | تركي الدوسري | Turki Al-Dosari |
| 4 | next | الخميس 8 رجب · 10:00 ص | Thu 8 Rajab · 10:00 AM |
| 5 | name / avatar | إبراهيم الشهراني / إش | Ibrahim Al-Shahrani / IS |
| 5 | condition | مضاد حيوي وريدي | IV antibiotics |
| 5 | status | موقفة مؤقتًا (warning) | Paused (warning) |
| 5 | progress / % | الجلسة 2 من 7 / 29% (bar warning) | Session 2 of 7 / 29% |
| 5 | frequency | كل يوم | Daily |
| 5 | practitioner | تركي الدوسري | Turki Al-Dosari |
| 5 | next | موقفة لين يطلع من المستشفى | Paused until discharged |
| 6 | name / avatar | نوال العنزي / نع | Nawal Al-Anazi / NA |
| 6 | condition | علاج طبيعي للظهر | Back physiotherapy |
| 6 | status | خلصت (secondary) | Done (secondary) |
| 6 | progress / % | الجلسة 10 من 10 / 100% (bar success) | Session 10 of 10 / 100% |
| 6 | frequency | مرتين بالأسبوع | Twice a week |
| 6 | practitioner | ماجد السبيعي | Majed Al-Subaie |
| 6 | next | خلصت 28 جمادى الآخرة | Finished 28 Jumada II |

**Data seen**
- Today is implied to be Sunday 4 Rajab: tomorrow is 5 Rajab, which is a Monday.
- The % values are rounded from n/total: 0.583, 0.400, 0.417, 0.375, 0.286, 1.000. Bar names carry `|r=` with the exact ratio.
- Practitioners on this tab: Majed Al-Subaie (2 plans), Mona Al-Qahtani, Rima Al-Harithi, Turki Al-Dosari (2 plans).

**Behaviour / rules visible**
- Status drives the bar colour: Active is primary, Paused is warning, Done at 100% is success.
- A paused plan shows its reason in place of the next session. A done plan shows its finish date there.
- Clicking a card or "Open plan" opens Care plan detail (the card is an `<a>`).

**Flags**
- The status filter shows "Active" / «النشطة», yet the grid includes a Paused plan and a Done plan. Either the default filter should be "All" or those two cards shouldn't show. The lead needs to decide.
- Nawal's card keeps the label "Next session" / «الجلسة الجاية» but its value is a finish date. A "Finished" label is probably better.
- EN 768 Salma card: "Next session" and its value collide with no gap ("Next sessionTomorrow 5 Rajab · 8:00 AM"). In code, add a min gap or let the value wrap.
- EN 768 Abdulrahman: the name wraps to 2 lines, so the progress rows across the two cards in that row don't line up. Heights are still equal.
- AR avatar «عب» for عبدالرحمن العتيبي uses the first 2 letters of the first name. The other avatars use first+last initials (e.g. «حد»). By that rule it would be «عع». Minor.
- 768 "New plan" is icon-only. It needs an aria-label.
- No gold used. No formal «تم».

---

### Care plan detail: Abdulrahman Al-Otaibi (AR 1440 2028:3478 / AR 768 2028:4166 / EN 1440 2037:13779 / EN 768 2037:14629)

**Layout**
- **Tabs row**: page actions only. Secondary "Pause plan" (Icon/timer-1) and Primary "Edit plan" (Icon/edit-2). In AR they sit on the left with the primary to the right of the secondary.
- **Stats**: 4 Stat Cards in one row. Equal height (self-stretch), padding 20, Heading 2 value 30.
  - Order in EN (left→right) and AR (right→left): Sessions, Next session, Attendance, Plan value/total.
  - Icon tile is primary-soft 36. In EN the icon tile sits at the end of the top row; in AR it sits on the left.
- **Body** (gap 16):
  - **Main column** (flex-1): the Sessions card.
  - **Side column** (fixed 400): Goals card, then Patient card.
  - AR has main on the right and side on the left; EN has main left and side right.
- **Sessions card**: padding 0, overflow clip.
  - Card head (px 20, py 16): title plus Outline sm "Add session" with Icon/add.
  - 12 rows, each with a top border, px 20, py 10, gap 12. Each row has:
    - a Num circle 28;
    - date (Label sm) and a caption line;
    - a status Badge at the far end.
  - The current row (5) has a primary-soft row background.
  - Num circle tones:
    - done: success-soft with success text;
    - current: primary-soft with primary text;
    - scheduled: muted with muted text.
- **Goals card** (gap 14): 3 goals. Each goal has a name, a "now" caption on the far side, and a 6px bar. Bar widths in px are on a 350 track.
- **Patient card**: avatar, name and meta; 3 label/value rows; an Info Alert "release note".
- **768**:
  - Stats become 2×2: Sessions | Next session, then Attendance | Plan total. AR puts the first item on the right.
  - Then Goals card (full width), then Sessions card (full width), then Patient card (full width).
  - Page actions become ONE icon-only round primary (edit). **Pause plan is not drawn at 768.**
  - Crumbs become `Home > ••• > Abdulrahman Al-Otaibi`.

**DS components seen**
- Stat Card ×4, with icons:
  - Icon/task: Sessions.
  - Icon/calendar-1: Next session.
  - Icon/tick-circle: Attendance.
  - Icon/wallet-money: Plan value.
- Button Outline default "Pause plan" (timer-1) and Button default "Edit plan" (edit-2).
- Button Outline sm "Add session" (add).
- Badge Soft:
  - Success: done, code confirmed.
  - Info: in session.
  - Secondary: scheduled.
- Avatar.
- Alert Info with Icon/info-circle.
- Progress bars: primary, and success when the goal is reached.

**Copy table**
| key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.homeCare | الرعاية المنزلية | Home care |
| crumb.patient | عبدالرحمن العتيبي | Abdulrahman Al-Otaibi |
| action.pausePlan | وقّف الخطة | Pause plan |
| action.editPlan | عدّل الخطة | Edit plan |
| stat.sessions.label | الجلسات | Sessions |
| stat.sessions.value | 5 / 12 | 5 / 12 |
| stat.sessions.sub | الحين في الجلسة الخامسة | Session 5 in progress |
| stat.next.label | الجلسة الجاية | Next session |
| stat.next.value | 6 رجب | 6 Rajab |
| stat.next.sub | الثلاثاء · 9:30 ص | Tue · 9:30 AM |
| stat.attendance.label | الالتزام | Attendance |
| stat.attendance.value | 100% | 100% |
| stat.attendance.sub | ما فاتته ولا جلسة | No missed sessions |
| stat.value.label | قيمة الخطة | Plan total |
| stat.value.value | 2,160.00 | 2,160.00 |
| stat.value.sub | ر.س · 12 × 180.00 | SAR · 12 × 180.00 |
| sessions.title | الجلسات | Sessions |
| sessions.add | أضف جلسة | Add session |
| badge.doneConfirmed | خلصت · مأكدة بالرمز | Done · code confirmed |
| badge.inSession | في الجلسة | In session |
| badge.scheduled | مجدولة | Scheduled |
| goals.title | أهداف الخطة | Plan goals |
| goal1.name | ثني الركبة لين 120° | Knee flexion to 120° |
| goal1.now | الحين 95° | Now 95° |
| goal2.name | المشي بدون عكاز | Walk without a crutch |
| goal2.now | تحقق بالجلسة 4 | Reached in session 4 |
| goal3.name | الألم من 7 إلى 3 | Pain from 7 to 3 |
| goal3.now | الحين 4 من 10 | Now 4 of 10 |
| patient.title | المريض | Patient |
| patient.name | عبدالرحمن العتيبي | Abdulrahman Al-Otaibi |
| patient.avatar | عب | AO |
| patient.meta | ذكر · 52 سنة · بدر | Male · 52 yrs · Badr |
| patient.referrer.label | الطبيب المحيل | Referring doctor |
| patient.referrer.value | د. خالد المطيري · عظام | Dr. Khalid Al-Mutairi · Ortho |
| patient.surgery.label | العملية | Surgery |
| patient.surgery.value | تبديل مفصل الركبة · 10 جمادى الآخرة | Knee replacement · 10 Jumada II |
| patient.payment.label | الدفع | Payment |
| patient.payment.value | مدفوعة في نبضي · تنصرف بعد كل جلسة | Paid on Nabdi · released per session |
| patient.releaseNote | كل جلسة تتأكد برمز المريض، وبعدها مبلغها يدخل تسوية الأسبوع. | Each session is confirmed with the patient’s code; its amount then joins the weekly settlement. |

All 12 session rows:
| # | AR date | AR caption | EN date | EN caption | badge AR / EN | tone |
|---|---|---|---|---|---|---|
| 1 | 18 جمادى الآخرة | ثني الركبة 70° | 18 Jumada II | Knee flexion 70° | خلصت · مأكدة بالرمز / Done · code confirmed | success |
| 2 | 21 جمادى الآخرة | ثني 78° · ألم 6 من 10 | 21 Jumada II | Flexion 78° · pain 6/10 | same | success |
| 3 | 25 جمادى الآخرة | ثني 85° · بدأ تمارين التوازن | 25 Jumada II | Flexion 85° · balance work started | same | success |
| 4 | 28 جمادى الآخرة | ثني 95° · يمشي بدون عكاز | 28 Jumada II | Flexion 95° · walking without crutch | same | success |
| 5 | 4 رجب · اليوم 9:30 ص | ماجد السبيعي عنده الحين | 4 Rajab · Today 9:30 AM | Majed Al-Subaie is with him now | في الجلسة / In session | info, row bg primary-soft |
| 6 | 6 رجب | ماجد السبيعي · 9:30 ص | 6 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 7 | 11 رجب | ماجد السبيعي · 9:30 ص | 11 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 8 | 13 رجب | ماجد السبيعي · 9:30 ص | 13 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 9 | 18 رجب | ماجد السبيعي · 9:30 ص | 18 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 10 | 20 رجب | ماجد السبيعي · 9:30 ص | 20 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 11 | 25 رجب | ماجد السبيعي · 9:30 ص | 25 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |
| 12 | 27 رجب | ماجد السبيعي · 9:30 ص | 27 Rajab | Majed Al-Subaie · 9:30 AM | مجدولة / Scheduled | secondary |

**Data seen**
- Plan: 12 sessions × SAR 180.00 = SAR 2,160.00. Twice a week (from the list card). Practitioner Majed Al-Subaie.
- Patient: male, 52, Badr / بدر (district). Referring doctor Dr. Khalid Al-Mutairi (Ortho). Knee replacement on 10 Jumada II.
- Goal ratios:
  - Flexion: 0.790, matching 95/120. Fill 276.5 of 350.
  - Walk without a crutch: 1.000, success colour.
  - Pain: 0.750, matching (7−4)/(7−3). Fill 262.5 of 350.
- The schedule follows a Sun/Tue-like pattern from 6 Rajab (6, 11, 13, 18, 20, 25, 27).
- Only Hijri dates are shown.

**Behaviour / rules visible**
- Each session is confirmed with the patient's code. After that, its amount joins the weekly settlement. Payment is held on Nabdi and released per session.
- Session states: done (code confirmed), in session (highlighted row), scheduled.
- Goal progress is tracked per session, as the captions show (flexion degrees, pain score).
- A reached goal turns its bar to success.
- Attendance stat: 100%, no missed sessions.

**Flags**
- **AR typo**: «مأكدة بالرمز» should be «مؤكدة بالرمز». It appears in all 4 done badges, in AR 1440 and 768.
- 768: "Pause plan" is missing. There is only an icon-only edit button, which needs an aria-label.
- The stat label differs between languages: AR «قيمة الخطة» (plan value) vs EN "Plan total". The layer is named "Plan value". The lead should pick one meaning.
- Stat sessions "5 / 12" and the list card's 42% count the in-progress session as part of the count, while only 4 sessions are done. That is consistent between the two screens but could be read as 4 done.
- AR stat sub «ر.س · 12 × 180.00»: the currency comes first. Check how it renders in RTL with mixed digits.
- EN 768: the header avatar "SA" is clipped at the right edge (frame overflow).
- The goal bar in the stat area follows the DS rule "No chart inside" (no charts in stats). OK.
- No gold. No formal «تم». No ghost buttons.

---

## 3. Overlays and toasts (Pass 4)


Common to all dialogs (from DS descriptions): card bg, border `--border`, radius xl 14, padding 24, gap 20, Shadow/lg. Header = Text (title AR/Title 18 SemiBold, description Body sm muted) + Close icon button 32 (Icon/nabdi-x). AR frame: Close on the LEFT, text right-aligned. EN: text left, Close right. Footer: Button Outline (Cancel) + Button Default (primary), size default 36. AR footer row order in code: Outline then Default in a LTR flex starting at left edge -> visually `[Cancel][Primary]` at the LEFT end, primary to the right of Cancel (matches RTL rule "primary rightmost" within the group). EN footer justify-end: `[Cancel][Primary]` at the right.
Notes use DS **Alert** (Info tone = info-soft bg + info border + Icon/info-circle; Default tone = card bg + border). Choice lists use DS **Choice Row** + **Radio** (16, radio leads; in AR radio sits on the right).

### Dialog · Assign (AR 2031:4365 / EN 2037:17300) — 512×516
- **Layout**: Header / Body (gap 16: Suggestion alert, Choose practitioner group, Notify note) / Footer.
- **DS**: Alert Info (Suggestion, Icon/info-circle), Choice Row ×3 with Radio (Mona selected; Hind row opacity 50% = disabled), Alert Default (Notify note, info-circle icon), Button Outline + Default, Icon Button Close (nabdi-x).

| key | AR | EN |
|---|---|---|
| assign.title | وزّع الزيارة | Assign visit |
| assign.desc | هيا المطيري · زيارة تمريض منزلية · 11:00 ص · نمار | Haya Al-Mutairi · Home nursing visit · 11:00 AM · Namar |
| assign.suggest | نقترح منى القحطاني: الأقرب للمريضة وعندها مكان من 10:30 ص. | We suggest Mona Al-Qahtani: closest to the patient and free from 10:30 AM. |
| assign.choose | اختر الممارس | Choose practitioner |
| prac.mona | منى القحطاني · ممرضة | Mona Al-Qahtani · Nurse |
| prac.mona.meta | 2.8 كم · 2 من 5 زيارات اليوم · الأقرب | 2.8 km · 2 of 5 visits today · Closest |
| prac.turki | تركي الدوسري · ممرض | Turki Al-Dosari · Nurse |
| prac.turki.meta | 6.2 كم · 1 من 4 زيارات اليوم | 6.2 km · 1 of 4 visits today |
| prac.hind | هند الشمري · ممرضة | Hind Al-Shammari · Nurse |
| prac.hind.meta (disabled reason) | إجازة اليوم | On leave today |
| assign.notify | نبلغ المريضة باسم الممارس ووقت الوصول بالقنوات اللي في ملفها. | We tell the patient the practitioner name and arrival time on the channels in her profile. |
| btn.cancel | إلغاء | Cancel |
| assign.submit | وزّعها | Assign |

- **Data**: Patient Haya Al-Mutairi, 11:00, district Namar (نمار). Mona 2.8 km load 2/5 (selected, "Closest"); Turki 6.2 km 1/4; Hind on leave (disabled, 50% opacity).
- **Rules**: suggestion = closest + free from 10:30; on-leave practitioner disabled with reason; patient notified on profile channels.
- **Flags**: none.

### Dialog · Auto-assign (AR 2031:4512 / EN 2037:17383)
- **Layout**: Header / Body (gap 12): Preview list (bordered radius lg 10, 3 rows, px16 py12, justify-between, no separators drawn) + Late note (Alert Warning) + Change note (Alert Default) / Footer.
- **Preview row**: AR = practitioner (Medium, primary purple) on the RIGHT, "patient · time" (Regular foreground) on the LEFT. EN = "patient · time" left, practitioner (purple) right.
- **DS**: Alert Warning (warning-soft bg, warning border, Icon/danger), Alert Default (Icon/info-circle), Button Outline + Default, Close.

| key | AR | EN |
|---|---|---|
| auto.title | توزيع تلقائي | Auto-assign |
| auto.desc | نوزّع 3 زيارات تنتظر حسب القرب والزيارات اللي عند كل ممارس | We assign 3 waiting visits by distance and each practitioner’s load |
| row1 | منى القحطاني ← هيا المطيري · 11:00 ص | Haya Al-Mutairi · 11:00 AM → Mona Al-Qahtani |
| row2 | ريما الحارثي ← خالد البقمي · 12:00 م | Khalid Al-Baqami · 12:00 PM → Rima Al-Harithi |
| row3 | نواف الزهراني ← منيرة الغامدي · 1:30 م | Munira Al-Ghamdi · 1:30 PM → Nawaf Al-Zahrani |
| auto.late | نواف متأخر الحين 12 دقيقة، لو تأخر أكثر نقترح بديل. | Nawaf is running 12 min late; if it gets worse we’ll suggest a substitute. |
| auto.change | تقدر تغيّر أي توزيع بعدين من صفحة الزيارة. | You can change any assignment later from the visit page. |
| btn.cancel | إلغاء | Cancel |
| auto.submit | وزّع الكل | Assign all |

(arrows above are only my notation for the two cells of the row; not drawn.)
- **Data**: 3 waiting visits: Haya Al-Mutairi 11:00 → Mona Al-Qahtani; Khalid Al-Baqami 12:00 PM → Rima Al-Harithi; Munira Al-Ghamdi 1:30 PM → Nawaf Al-Zahrani (Nawaf 12 min late).
- **Rules**: assign by distance + load; late warning threshold → substitute suggestion; assignments editable from visit page.
- **Flags**: Nawaf is late yet still auto-assigned a 1:30 PM visit (intended warning). EN uses curly apostrophes (’).

### Dialog · Substitute (AR 2031:4636 / EN 2037:17443)
- **Layout**: Header / Body (gap 16): Field pair (2 equal cols, gap 12; reading order Substitute then Reason — AR: Substitute on right, Reason on left; EN: Substitute left, Reason right) → key/value row "Expected arrival" (layer named "Money row", justify-between) → Approval note (Alert Warning, Icon/danger) → Channel group (Choice Row ×4 with Checkbox; AR checkbox on the right) / Footer.
- **DS**: Select default 36 (state Filled, Icon/arrow-down-2 chevron; AR chevron on left), Checkbox (checked = primary, Icon/nabdi-check), Choice Row, Alert Warning, Button Outline + Default.

| key | AR | EN |
|---|---|---|
| sub.title | بدّل الممارس | Change practitioner |
| sub.desc | NB-HV-4821 · سحب عينة دم · نواف الزهراني | NB-HV-4821 · Blood sample · Nawaf Al-Zahrani |
| sub.field.substitute (label) | الممارس البديل | Substitute |
| sub.field.substitute (Select value) | تركي الدوسري · ممرض | Turki Al-Dosari · Nurse |
| sub.field.reason (label) | السبب | Reason |
| sub.field.reason (Select value) | الممارس متأخر | Practitioner running late |
| sub.eta.label | الوصول المتوقع | Expected arrival |
| sub.eta.value | 10:35 ص | 10:35 AM |
| sub.approval | الزيارة ما تتبدّل لين توافق المريضة. لو رفضت يبقى نواف. | The visit isn’t changed until the patient agrees. If she declines, Nawaf stays. |
| sub.channels.label | نطلب موافقتها عن طريق | Ask for her approval by |
| ch.sms / desc | رسالة نصية / على جوالها المسجّل | SMS / To her registered mobile |
| ch.whatsapp / desc | واتساب / على نفس الرقم | WhatsApp / Same number |
| ch.app / desc | تطبيق نبضي / إشعار بالتطبيق | Nabdi app / App notification |
| ch.email / desc (disabled reason) | البريد / ما عندنا بريدها | Email / No email on file |
| btn.cancel | إلغاء | Cancel |
| sub.submit | أرسل طلب الموافقة | Send approval request |

- **Channels**: SMS ON, WhatsApp ON, Nabdi app ON (all checked); Email unchecked + disabled (row opacity 50%), reason "No email on file". No "Printed" channel here (approval request, not a document).
- **Data**: visit NB-HV-4821, Blood sample, current practitioner Nawaf Al-Zahrani; substitute Turki Al-Dosari (Nurse); reason "Practitioner running late"; ETA 10:35 AM.
- **Rules**: substitution needs patient approval; if declined original stays.
- **Flags**: frame layer "Money row" holds ETA (naming only). Reason Select has no placeholder drawn (filled). Nawaf's role in visit desc not stated.

### Dialog · Add session (AR 2031:4824 / EN 2037:17554)
- **Layout**: Header / Body (gap 16): Date field full width → Field pair (Time then Practitioner in reading order; AR: Time right, Practitioner left) → key/value "Session price" row (justify-between) → Price note (Alert Info) / Footer.
- **DS**: **Date Field** (2031:4085, system date field, Icon/calendar-1 at the end side: AR left, EN right; value shown in Hijri), Select ×2 (Filled), Alert Info (info-circle), Button Outline + Default.

| key | AR | EN |
|---|---|---|
| addSession.title | أضف جلسة | Add session |
| addSession.desc | علاج طبيعي بعد عملية الركبة · عبدالرحمن العتيبي | Physio after knee surgery · Abdulrahman Al-Otaibi |
| field.date (label) | التاريخ | Date |
| field.date (value, Date Field) | 29 رجب 1448 | 29 Rajab 1448 |
| field.time (label) / Select value | الوقت / 9:30 ص | Time / 9:30 AM |
| field.practitioner (label) / Select value | الممارس / ماجد السبيعي | Practitioner / Majed Al-Subaie |
| addSession.price.label | سعر الجلسة | Session price |
| addSession.price.value | ‎180.00 ر.س (LRM-prefixed) | SAR 180.00 |
| addSession.note | تصير الجلسة رقم 13 وتنحسب بسعر الخطة. | It becomes session 13 at the plan price. |
| btn.cancel | إلغاء | Cancel |
| addSession.submit | أضف الجلسة | Add session |

- **Data**: plan "Physio after knee surgery" for Abdulrahman Al-Otaibi; new session = #13; date 29 Rajab 1448 (Hijri; no Gregorian shown); 9:30 AM; practitioner Majed Al-Subaie; SAR 180.00 per session.
- **Rules**: added session numbered next in plan and priced at plan price.
- **Flags**: Date shown as Hijri long form ("29 Rajab 1448"), while the DS Date Field description says dd/mm/yyyy — confirm display format. Money format: AR «‎180.00 ر.س», EN «SAR 180.00». EN title and primary button both "Add session" (AR distinguishes أضف جلسة / أضف الجلسة).

### Alert · Cancel visit (AR 2031:4975 / EN 2037:17625)
- **Layout**: AlertDialog: Header (title + description, NO close button) / Footer: Button Outline (back) + Button **Destructive** (bg --destructive #bb392e). AR order `[تراجع][ألغِ الزيارة]` at left end, destructive rightmost of the pair; EN `[Back][Cancel visit]` right-aligned.

| key | AR | EN |
|---|---|---|
| cancelVisit.title | تلغي زيارة NB-HV-4821؟ | Cancel visit NB-HV-4821? |
| cancelVisit.desc | نبلغ المريضة بالقنوات اللي في ملفها، ونواف يرجع متاح. لو دفعت، المبلغ يرجع لها كامل. | We notify the patient on the channels in her profile and Nawaf becomes free. If she paid, she gets a full refund. |
| btn.back | تراجع | Back |
| cancelVisit.confirm | ألغِ الزيارة | Cancel visit |

- **Rules**: cancel notifies patient on profile channels, frees practitioner, full refund if paid.
- **Flags**: none (dismiss label is «تراجع»/Back, not «إلغاء», avoiding Cancel/Cancel clash).

### Alert · Pause plan (AR 2031:5031 / EN 2037:17653)
- **Layout**: AlertDialog, no close button. Footer Button Outline + Button **Default** (primary, not destructive).

| key | AR | EN |
|---|---|---|
| pausePlan.title | توقّف الخطة؟ | Pause the plan? |
| pausePlan.desc | الجلسات الجاية تتعلّق لين ترجعها، ونبلغ المريض. الجلسات اللي خلصت ما تتأثر. | Upcoming sessions are on hold until you resume, and we notify the patient. Done sessions aren’t affected. |
| btn.back | تراجع | Back |
| pausePlan.confirm | وقّف الخطة | Pause plan |

- **Rules**: pause holds upcoming sessions until resumed; patient notified; completed sessions unaffected.
- **Flags**: title spelled «توقّف» (= "you stop/pause [it]?") vs button «وقّف» — fine Saudi conversational; check intended.

Frame sizes: dialogs Assign/Auto-assign/Substitute 512 wide; Add session + Message 400; Alerts 440; Sheets 400×720; Menus 224×138; Toasts 360 (AR 76 h, EN 68 h, EN assigned + call 84 h).
NOTE for lead: section 2031:4083 also holds state frames NOT in my scope: AR Loading 2034:4415 / Empty 2034:4951 / Error 2034:5342 and EN Loading 2037:15337 / Empty 2037:16042 / Error 2037:16673 (1440×1024 each).

### Sheet · Practitioner (AR 2033:4413 / EN 2037:17677) — 400×720 side sheet
- **Layout**: Sheet (card bg, padding 24, gap 24, border on one side, drop shadow) → Header (title + desc + Close) / Body flex-1 gap 16 / Footer two equal-width buttons (flex-1 each).
  Body: Person row (Avatar 40 initials "MQ" primary-soft + name 16 Medium + caption 12) → Badges row (AR right-aligned: Available then Rating in reading order; EN left: Available, Rating) → Info box (border, radius lg 10, p16, gap 12, 3 key/value rows justify-between) → Load box (key/value + progress bar h6 muted track, primary fill 40%; AR fills from right) → "Her visits today" box (title 18 SemiBold + rows: text + Badge; AR badge on left, EN badge on right).
- **DS**: Avatar (Initials), Badge Soft Success / Warning / Secondary, Button Outline + Default, Icon Button Close. Progress bar drawn as raw frame "Load bar |r=0.400" (use DS Progress).

| key | AR | EN |
|---|---|---|
| pracSheet.title | ملف الممارس | Practitioner profile |
| pracSheet.desc | فرع العزيزية · تبدأ 7:00 ص | Aziziyah branch · starts 7:00 AM |
| name | منى القحطاني | Mona Al-Qahtani |
| role | ممرضة · تمريض منزلي وغيار جروح | Nurse · Home nursing and wound care |
| badge.available (Success) | متاحة | Available |
| badge.rating (Warning) | التقييم 4.8 · 126 تقييم | Rating 4.8 · 126 reviews |
| info.scfhs (label / value) | رقم التصنيف بالهيئة / 12-RN-45821 | SCFHS number / 12-RN-45821 |
| info.areas | الأحياء اللي تغطيها / النسيم · الروضة · المنار | Areas she covers / Al Naseem · Al Rawdah · Al Manar |
| info.dailyLimit | الحد اليومي / 5 زيارات | Daily limit / 5 visits |
| load | زيارات اليوم / 2 من 5 | Visits today / 2 of 5 |
| todayVisits.title | زياراتها اليوم | Her visits today |
| visit1 + badge (Success) | سلمى الشهري · الشفا · 8:00 ص — خلصت | Salma Al-Shehri · Al Shifa · 8:00 AM — Done |
| visit2 + badge (Secondary) | فيصل الحربي · بدر · 10:30 ص — جاية | Faisal Al-Harbi · Badr · 10:30 AM — Upcoming |
| btn.edit (Outline) | عدّل البيانات | Edit details |
| btn.assignHer (Default) | وزّع لها زيارة | Assign her a visit |

- **Data**: Mona Al-Qahtani, Nurse, Aziziyah branch, shift starts 7:00 AM, SCFHS 12-RN-45821, areas Al Naseem/Al Rawdah/Al Manar, daily limit 5, load 2/5 (40%), rating 4.8 (126 reviews), Available. Visits: Salma Al-Shehri, Al Shifa, 8:00 AM, Done; Faisal Al-Harbi, Badr, 10:30 AM, Upcoming.
- **Flags**: (1) Rating badge uses Warning (amber) tone — not gold, OK. (2) Load 2 of 5 but only 2 visits listed (one done, one upcoming) – consistent. (3) Mona's areas (Al Naseem/Al Rawdah/Al Manar) don't include Namar (Assign dialog, Haya in Namar where Mona is "closest") nor Al Shifa/Badr where her visits today are — data mismatch. (4) Both AR and EN sheets draw border on the RIGHT side (`border-r`); EN sheet presumably slides from the right so border should be on the left — minor. (5) "Upcoming" badge AR «جاية» is feminine (زيارة) – fine.

### Sheet · Add practitioner (AR 2033:4578 / EN 2037:17758) — 400×720
- **Layout**: Sheet header (title + desc + Close) / Body gap 14: Name (full) → pair [Role | SCFHS number] → Mobile (full) → pair [Branch | Daily limit] → Areas covered (full) → Services offered group (Choice Row ×3 + Checkbox) / Footer 2 equal-width buttons. Reading order of pairs is the same in AR and EN (AR first field on the right).
- **DS**: Input default 36 (state Filled, no icons), Select default (Filled), Checkbox + Choice Row, Button Outline + Default (flex-1 each).

| key | control | AR label | AR value | EN label | EN value |
|---|---|---|---|---|---|
| addPrac.title | — | أضف ممارس | | Add practitioner | |
| addPrac.desc | — | نتحقق من ترخيصه مع الهيئة قبل ما يستلم زيارات. | | We verify the licence with SCFHS before they get visits. | |
| name | Input | الاسم | عبدالله الشهراني | Name | Abdullah Al-Shahrani |
| role | Select | المهنة | ممرض | Role | Nurse |
| scfhs | Input | رقم التصنيف بالهيئة | 14-RN-30917 | SCFHS number | 14-RN-30917 |
| mobile | Input | رقم الجوال | +966 55 412 7788 | Mobile | +966 55 412 7788 |
| branch | Select | الفرع | العزيزية | Branch | Aziziyah |
| dailyLimit | Select | الحد اليومي | 5 زيارات | Daily limit | 5 visits |
| areas | Select | الأحياء اللي يغطيها | النسيم · الروضة · المنار | Areas covered | Al Naseem · Al Rawdah · Al Manar |
| services | group label | الخدمات اللي يقدمها | | Services offered | |
| svc.nursing | Checkbox ✓ | زيارة تمريض منزلية | | Home nursing visit | |
| svc.wound | Checkbox ✓ | غيار جروح | | Wound dressing | |
| svc.blood | Checkbox ☐ | سحب عينة دم | | Blood sample | |
| btn.cancel | Outline | إلغاء | | Cancel | |
| addPrac.submit | Default | أضف الممارس | | Add practitioner | |

- No placeholders drawn (all fields Filled). No helper text. No disabled options.
- **Rules**: licence verified with SCFHS before practitioner receives visits.
- **Flags**: (1) "Areas covered" multi-value drawn as single Select — needs a multi-select (Combobox / chips) in code. (2) Mobile «+966 55 412 7788» in an RTL input needs `dir="ltr"` to avoid reordering. (3) Areas sample identical to Mona's (copy-pasted demo). (4) EN title and primary button both "Add practitioner"; AR distinguishes «أضف ممارس» / «أضف الممارس». (5) EN "licence" British spelling.

### Sheet · Care plan (new) (AR 2033:4807 / EN 2037:17894) — 400×720
- **Layout**: Sheet header / Body gap 16: Patient (full) → Plan type (full) → pair [Sessions | Frequency] → pair [Practitioner | Starts] → Price per session (full, with helper caption) → Goals (full) / Footer 2 equal buttons. AR: first field of each pair on the right.
- **DS**: Select (Filled), Input (Filled), **Date Field** (Icon/calendar-1 at end side), caption text 12 muted as helper, Button Outline + Default.

| key | control | AR label | AR value | EN label | EN value |
|---|---|---|---|---|---|
| planNew.title | — | خطة رعاية جديدة | | New care plan | |
| planNew.desc | — | نبلغ المريض بالخطة ومواعيدها بالقنوات اللي في ملفه. | | We send the patient the plan and dates on the channels in his profile. | |
| patient | Select | المريض | عبدالرحمن العتيبي | Patient | Abdulrahman Al-Otaibi |
| planType | Select | نوع الخطة | علاج طبيعي بعد عملية | Plan type | Post-surgery physiotherapy |
| sessions | Input | عدد الجلسات | 12 | Sessions | 12 |
| frequency | Select | التكرار | مرتين بالأسبوع | Frequency | Twice a week |
| practitioner | Select | الممارس | ماجد السبيعي | Practitioner | Majed Al-Subaie |
| starts | Date Field | تبدأ من | 8 رجب 1448 | Starts | 8 Rajab 1448 |
| price | Input | سعر الجلسة شامل الضريبة (ر.س) | 180.00 | Price per session incl. VAT (SAR) | 180.00 |
| price.helper | caption | قيمة الخطة ‎2,160.00 ر.س | | Plan total SAR 2,160.00 | |
| goals | Input | الأهداف | ثني الركبة لين 120° · المشي بدون عكاز | Goals | Knee bend to 120° · Walking without a crutch |
| btn.cancel | Outline | إلغاء | | Cancel | |
| planNew.submit | Default | احفظ الخطة | | Save plan | |

- **Data**: 12 sessions × SAR 180.00 = SAR 2,160.00 ✓ (helper is computed: sessions × price). Start 8 Rajab 1448 (Hijri only). Twice a week. Matches Add-session dialog (session 13 = one beyond 12).
- **Rules**: price incl. VAT; plan total helper = sessions × price; patient notified on profile channels.
- **Flags**: (1) Goals drawn as single-line Input; consider DS Textarea if multi-goal. (2) Sessions is an Input (numeric) — use inputMode numeric. (3) No placeholders/disabled states drawn. (4) Hijri-only date display (no Gregorian secondary).

### Menu · Visit row (AR 2033:5244 / EN 2037:17999) — 224×138 DropdownMenu
- **Layout**: popover bg, border, radius md 8, p4, Shadow/md; 4 DS **Menu Item** rows (h32, px8, radius sm 6, leading icon 16; AR icon on right). No separators, no highlighted state drawn.

| key | icon (Iconsax) | AR | EN |
|---|---|---|---|
| menu.openVisit | eye | افتح الزيارة | Open visit |
| menu.changePrac | arrow-swap-horizontal | بدّل الممارس | Change practitioner |
| menu.sendTracking | send-2 | أرسل رابط التتبع | Send tracking link |
| menu.cancelVisit | close-circle | ألغِ الزيارة | Cancel visit |

- **Behaviour**: Open visit → visit page (drawn as `<a>`); Change practitioner → Dialog Substitute; Send tracking link → toast "link"; Cancel visit → Alert Cancel visit.
- **Flags**: "Cancel visit" item drawn in normal foreground colour, not the DS Menu Item **Destructive** state (text-destructive) — and no separator before it. Suggest destructive item.

### Menu · Practitioner row (AR 2033:5385 / EN 2037:18066) — 224×138
- Same DropdownMenu shell as Visit row; 4 Menu Items, no separators.

| key | icon (Iconsax) | AR | EN |
|---|---|---|---|
| menu.openProfile | eye | افتح الملف | Open profile |
| menu.editDetails | edit-2 | عدّل البيانات | Edit details |
| menu.viewSchedule | calendar-1 | شوف الجدول | View schedule |
| menu.pauseVisits | minus-cirlce (sic, Iconsax name) | وقّف الاستقبال | Pause visits |

- **Behaviour**: Open profile → Sheet Practitioner; Edit details → Sheet Edit practitioner; View schedule → schedule view (not drawn here); Pause visits → Alert Pause practitioner.
- **Flags**: AR «وقّف الاستقبال» (stop receiving) vs EN "Pause visits" — meaning close but not word-for-word. Pause item not styled destructive (fine; it's reversible).

### Sheet · Edit plan (AR 2035:5307 / EN 2037:18293) — 400×720
- **Layout**: identical structure to Sheet Care plan (new): Patient, Plan type, [Sessions | Frequency], [Practitioner | Starts], Price + helper, Goals; Footer 2 equal buttons. Same DS controls (Select / Input / Date Field / caption helper).

| key | control | AR label | AR value | EN label | EN value |
|---|---|---|---|---|---|
| planEdit.title | — | عدّل الخطة | | Edit plan | |
| planEdit.desc | — | الجلسات اللي خلصت ما تتغير، والتعديل يطبّق على الجاية. | | Done sessions stay as they are; changes apply to upcoming ones. | |
| patient | Select | المريض | عبدالرحمن العتيبي | Patient | Abdulrahman Al-Otaibi |
| planType | Select | نوع الخطة | علاج طبيعي بعد عملية | Plan type | Post-surgery physiotherapy |
| sessions | Input | عدد الجلسات | 12 | Sessions | 12 |
| frequency | Select | التكرار | مرتين بالأسبوع | Frequency | Twice a week |
| practitioner | Select | الممارس | ماجد السبيعي | Practitioner | Majed Al-Subaie |
| starts | Date Field | تبدأ من | 18 جمادى الآخرة | Starts | 18 Jumada II |
| price | Input | سعر الجلسة شامل الضريبة (ر.س) | 180.00 | Price per session incl. VAT (SAR) | 180.00 |
| price.helper | caption | قيمة الخطة ‎2,160.00 ر.س | | Plan total SAR 2,160.00 | |
| goals | Input | الأهداف | ثني الركبة لين 120° · المشي بدون عكاز | Goals | Knee bend to 120° · Walking without a crutch |
| btn.cancel | Outline | إلغاء | | Cancel | |
| planEdit.submit | Default | احفظ التعديل | | Save changes | |

- **Rules**: edits apply only to upcoming sessions; completed sessions unchanged.
- **Flags**: (1) Starts value has NO year («18 جمادى الآخرة» / "18 Jumada II") — inconsistent with "8 Rajab 1448" in New plan; also a different start date for the same patient/plan. (2) Patient drawn as an editable Select in edit mode — likely should be read-only/disabled (not drawn disabled). (3) AR desc «يطبّق» — probably «يتطبّق» (passive) intended; minor. (4) Sessions not locked though some are done — no min/helper about completed count.

### Sheet · Edit practitioner (AR 2035:5381 / EN 2037:18398) — 400×720
- **Layout**: identical to Sheet Add practitioner (Name, [Role | SCFHS], Mobile, [Branch | Daily limit], Areas, Services checkboxes), prefilled with Mona. Footer 2 equal buttons.

| key | control | AR label | AR value | EN label | EN value |
|---|---|---|---|---|---|
| pracEdit.title | — | عدّل بيانات منى | | Edit Mona’s details | |
| pracEdit.desc | — | التعديل يطبّق على زياراتها الجاية. | | Changes apply to her upcoming visits. | |
| name | Input | الاسم | منى القحطاني | Name | Mona Al-Qahtani |
| role | Select | المهنة | ممرضة | Role | Nurse |
| scfhs | Input | رقم التصنيف بالهيئة | 12-RN-45821 | SCFHS number | 12-RN-45821 |
| mobile | Input | رقم الجوال | +966 50 238 6614 | Mobile | +966 50 238 6614 |
| branch | Select | الفرع | العزيزية | Branch | Aziziyah |
| dailyLimit | Select | الحد اليومي | 5 زيارات | Daily limit | 5 visits |
| areas | Select | الأحياء اللي تغطيها | النسيم · الروضة · المنار | Areas she covers | Al Naseem · Al Rawdah · Al Manar |
| services | group | الخدمات اللي تقدمها | | Services she offers | |
| svc.nursing ✓ / wound ✓ / blood ☐ | Checkbox | زيارة تمريض منزلية / غيار جروح / سحب عينة دم | | Home nursing visit / Wound dressing / Blood sample | |
| btn.cancel | Outline | إلغاء | | Cancel | |
| pracEdit.submit | Default | احفظ التعديل | | Save changes | |

- **Rules**: edits apply to her upcoming visits only.
- **Flags**: (1) Labels are gendered for Mona (تغطيها/تقدمها; "she") vs Add sheet (يغطيها/يقدمها) — code needs gender-aware copy or neutral labels. (2) Role value AR «ممرضة» (feminine) vs Add sheet «ممرض» — role list needs gendered forms. (3) SCFHS number editable — likely should be read-only after verification. (4) Same multi-value Areas Select issue.

### Dialog · Message (AR 2035:5679 / EN 2037:18530) — 400 wide
- **Layout**: Header (title + desc + Close) / Body: one field "Message" with DS **Textarea** (2035:5697, h96 drawn, px12 py8, Filled) / Footer Outline + Default.

| key | AR | EN |
|---|---|---|
| msg.title | راسل نواف | Message Nawaf |
| msg.desc | تطلع له في تطبيق الممارس | He sees it in the practitioner app |
| msg.field (label) | الرسالة | Message |
| msg.field (Textarea value) | المريضة تسأل متى توصل؟ طمّنها بالتطبيق لو سمحت. | The patient asks when you’ll arrive. Please update her in the app. |
| btn.cancel | إلغاء | Cancel |
| msg.send | أرسل | Send |

- No placeholder drawn (DS default placeholder text exists but overridden with value). No channel picker: delivery is the practitioner app only (internal staff message — OK, not a patient send).
- **Flags**: none major; desc lacks final period in both languages (consistent).

### Alert · Pause practitioner (AR 2035:5834 / EN 2037:18563) — 440 wide
- AlertDialog, no close button; footer Outline + Default (primary, not destructive).

| key | AR | EN |
|---|---|---|
| pausePrac.title | توقّف استقبال الزيارات لمنى؟ | Pause visits for Mona? |
| pausePrac.desc | ما نوزّع لها زيارات جديدة لين ترجعها. زياراتها الموزّعة اليوم تبقى لها. | We won’t assign her new visits until you resume. Her visits already assigned today stay with her. |
| btn.back | تراجع | Back |
| pausePrac.confirm | وقّف الاستقبال | Pause visits |

- **Rules**: paused practitioner gets no new assignments until resumed; today's assigned visits stay.
- **Flags**: AR frame height 166 vs EN 180 (EN desc wraps to 2 lines) — fine.

### Toasts
DS **Toast** (2033:5444 — Sonner `notify.success/info/warning/error`; bottom-end desktop, top mobile; 5 s; errors persist; optional single action). Shell: popover bg, border, radius xl 14, px16 py14, gap 12, w360, Shadow/lg. Icon wrap = round soft-tone circle p6 + 16px icon (AR: icon on RIGHT, text right-aligned; EN: icon LEFT). Title AR/Label sm 14 Medium; description Caption 12 muted.

| toast | AR id / EN id | tone (icon) | AR title | AR desc | EN title | EN desc |
|---|---|---|---|---|---|---|
| assigned | 2033:5538 / 2037:18127 | success (tick-circle) | توزّعت الزيارة | هيا المطيري · مع منى القحطاني 11:00 ص | Visit assigned | Haya Al-Mutairi · with Mona Al-Qahtani at 11:00 AM |
| auto | 2033:5560 / 2037:18154 | success (tick-circle) | توزّعت 3 زيارات | بلّغنا المرضى والممارسين | 3 visits assigned | Patients and practitioners notified |
| substitute | 2033:5588 / 2037:18170 | info (info-circle) | انرسل طلب الموافقة | نبلغك أول ما ترد المريضة | Approval request sent | We’ll tell you once the patient replies |
| link | 2033:5610 / 2037:18197 | success (tick-circle) | انرسل رابط التتبع | رسالة نصية · واتساب · تطبيق نبضي | Tracking link sent | SMS · WhatsApp · Nabdi app |
| cancelled | 2033:5632 / 2037:18213 | success (tick-circle) | انلغت الزيارة | NB-HV-4821 · بلّغنا المريضة | Visit cancelled | NB-HV-4821 · Patient notified |
| prac | 2033:5654 / 2037:18229 | info (info-circle) | انضاف الممارس | عبدالله الشهراني · ننتظر التحقق من الترخيص | Practitioner added | Abdullah Al-Shahrani · awaiting licence check |
| plan | 2033:5676 / 2037:18245 | success (tick-circle) | انحفظت الخطة | بلّغنا المريض بالمواعيد | Plan saved | Patient notified of the dates |
| session | 2033:5698 / 2037:18261 | success (tick-circle) | انضافت الجلسة | الجلسة 13 · 29 رجب 1448 | Session added | Session 13 · 29 Rajab 1448 |
| paused | 2033:5720 / 2037:18277 | success (tick-circle) | توقّفت الخطة | الجلسات الجاية معلّقة | Plan paused | Upcoming sessions on hold |
| export | 2035:5889 / 2037:18587 | info (info-circle) | نجهّز الملف | نرسله لك بالإشعارات أول ما يجهز | Preparing the file | We’ll send it in notifications when ready |
| call | 2035:5911 / 2037:18603 | info (info-circle) | نتصل فيك الحين | نوصلك بنواف بدون ما تنكشف الأرقام | Calling you now | We connect you to Nawaf without sharing numbers |
| msg | 2035:5938 / 2037:18619 | success (tick-circle) | انرسلت الرسالة | نواف الزهراني | Message sent | Nawaf Al-Zahrani |
| pracSaved | 2035:5960 / 2037:18635 | success (tick-circle) | انحفظ التعديل | منى القحطاني | Changes saved | Mona Al-Qahtani |
| pracPaused | 2035:5982 / 2037:18651 | success (tick-circle) | توقّف الاستقبال | منى ما تستلم زيارات جديدة | Visits paused | Mona gets no new visits |

All toasts: DS Toast 2033:5444 (Sonner notify.*), width 360, popover bg, border, Shadow/lg, radius-xl 14; icon in a soft circle (success-soft or info-soft). AR: text right-aligned, icon at the right end. EN: icon at the left. Bottom-end on desktop, top on mobile, 5 s. No action button on any toast.

### Toast flags
- The `cancelled`, `paused` and `pracPaused` toasts use the success tone (tick-circle). These are stop or cancel outcomes, so info or neutral may fit better (designer call; code as drawn = notify.success).
- No formal «تم» anywhere. Copy is Saudi conversational («انرسلت», «انحفظ», «الحين», «ما تستلم»).
- In AR the toast frames are drawn items-start (left-anchored on the canvas). That is only canvas placement; in RTL the position stays bottom-end = bottom-left.
- The `call` toast promises masked numbers ("without sharing numbers"). That needs a call-bridge backend; the demo should only show the toast.
- The `export` toast says the file is delivered via notifications, which needs a notification entry with a download link.

### Screenshots (map4/figma/, 1:1, AR + EN)
overlay-assign, overlay-autoassign, overlay-substitute, overlay-addsession, overlay-cancelvisit, overlay-pauseplan, overlay-practitioner, overlay-addpractitioner, overlay-newplan, overlay-menu-visit, overlay-menu-practitioner, overlay-editplan, overlay-editpractitioner, overlay-message, overlay-pausepractitioner — each as -ar.png and -en.png (30 files). Toast screenshots skipped (optional per brief). No nodes were rate-limited; every overlay and toast was read in full.

---

## 5. Data model (new collections; lead-owned)

Add these to `COLLECTIONS` in `src/lib/server/repo.js`: `visits`, `carePlans`, `practitioners`, `districts`. The secret `visits[].code` goes in `SECRET_FIELDS`. `counts.js` already reads `visits` for the sidebar badge (`status === 'awaiting-assignment'` and `branchId`); also filter it to **today** (`date === today`).

Money is in halalas. Times are ISO with `+03:00`. Dates are `YYYY-MM-DD` (Gregorian; Hijri shown via `Intl islamic-umalqura`).

### 5.1 `practitioners` (pr-*)
```js
{ id: 'pr-mona', userId: 'u-mona' | null, name: {ar,en}, initials: {ar,en}, sex: 'f'|'m',
  profession: 'nurse'|'physio'|'phlebotomist',            // label from homeCare.profession.<p>.<sex> (D14)
  branchId: 'aziziyah', homeBranchId?: 'naseem',          // D2
  scfhs: '12-RN-45821', licence: { status: 'verified'|'pending'|'rejected', sentAt, dueBy, verifiedAt },
  mobileMasked: '+966 5• ••• 6614',                        // never shown raw except in the Edit sheet field (admin/coordinator) — UNSURE, see §12
  areas: ['shifa','badr','namar'],                         // district ids (D2)
  serviceIds: ['svc-hhc-nursing','svc-hhc-wound'],
  dailyLimit: 5, shiftStart: '07:00',                      // sheet «تبدأ 7:00 ص» (Mona's Schedule shift says 08:00 — §12)
  rating: { value: 4.9, count: 126 },                      // D17
  paused: { at, by } | null,                               // «وقّف الاستقبال»
  leave: { from, to } | null,                              // app-only practitioners (Hind); linked users read Schedule `leaves`
  field: { state: 'idle'|'on-the-way'|'on-visit', pin: { x, y }, at },   // mocked app feed (D4)
  appLinkSentAt, createdAt, createdBy }
```
**Live status** (badge), in this order:
1. `on-leave` («إجازة لين {date}»)
2. `paused` (not drawn as a badge; builder copy «موقف الاستقبال» / "Visits paused", Secondary)
3. `licence-pending` (builder copy «ننتظر التحقق من الترخيص» / "Licence check pending", Warning)
4. `late` (an active visit has `field.lateMin > 0`)
5. `on-the-way`
6. `on-visit`
7. `available`

Drawn badges: متاحة/Available Success · في زيارة/On a visit Info · في الطريق/On the way Primary · متأخر/Late Destructive · إجازة لين 6 رجب/On leave until 6 Rajab Secondary.

**Load** = today's visits assigned to the practitioner (any status except cancelled / awaiting) out of `dailyLimit`. The bar is amber at ≥ 0.75 (`LoadBar warnAt` default). A practitioner on leave shows «ما عنده/عندها زيارات» with no bar.

### 5.2 `visits` (NB-HV-####)
```js
{ id: 'NB-HV-4821', branchId: 'aziziyah', patientId, serviceId, districtId,
  date: '2026-12-13', time: '10:00', durationMin,
  channel: 'nabdi'|'online'|'walkin', payment: 'online'|'clinic', paid: true, priceHalalas: 15000,
  planId: null | 'CP-…', sessionNo: null | 5,
  practitionerId: null | 'pr-nawaf',
  status: 'awaiting-assignment'|'assigned'|'on-the-way'|'in-session'|'done'|'cancelled'|'not-home'|'scheduled',
  field: { leftAt, etaAt, km, lateMin, pin:{x,y}, arrivedAt, checkInBy: 'location' } | null,   // D4
  suggest: [{ practitionerId, km, freeFrom: '10:30' }] | null,      // seeded for the 3 awaiting visits; else computed
  substitution: null | { status: 'pending'|'accepted'|'declined', to, reason, etaAt, channels, requestedAt, requestedBy, answeredAt },
  code: '482193',                                               // patient's 6-digit confirmation code (secret)
  confirmedAt: null, doneAt: null, cancelledAt, cancelReason, cancelledBy,
  money: { status: 'held'|'due'|'refunded', breakdown /* commission.breakdown */, weekStart|null },
  note: { ar, en } | null,                                      // «صايمة من 10 ساعات للتحليل»
  activity: [ { at, type: 'requested'|'assigned'|'left'|'on-the-way'|'arrived'|'confirmed'|'done'|'cancelled'|'tracking-sent'|'substitute-requested'|'substitute-accepted'|'substitute-declined'|'message'|'call'|'not-home', by, auto?, practitionerId?, channels? } ],
  createdAt, source: 'nabdi'|'portal'|'plan' }
```
- Display "late" = status `on-the-way` (or assigned past start) with `field.lateMin > 0`. The badge is «متأخر {n} دقايق» / "{n} min late", Destructive.
- Visit status badges: بانتظار التوزيع Warning · في الطريق Primary · في الجلسة Info · خلصت Success · انلغت Secondary · المريض ما كان موجود Destructive. For the undrawn `assigned` / `scheduled` (upcoming) use «جاية» / "Upcoming" Secondary, the label drawn in the Practitioner sheet.
- The 7-step timeline is built from `activity` + `status` (§7.6).

### 5.3 `carePlans` (CP-####, **UNSURE** prefix: not drawn; the route uses the id, the crumb shows the patient)
```js
{ id: 'CP-0112', branchId, patientId, practitionerId, type: 'post-surgery-physio'|…, title: {ar,en} /* «علاج طبيعي بعد عملية الركبة» */,
  frequency: 'twice-week'|'every-other-day'|'three-week'|'weekly'|'daily',
  sessionsTotal: 12, priceHalalas: 18000, startDate, time: '09:30',
  status: 'active'|'paused'|'done', pausedAt, pauseNote: {ar,en} /* «موقفة لين يطلع من المستشفى» */, finishedAt,
  goals: [{ id, name:{ar,en}, now:{ar,en}, ratio: 0.79, reached: false }],
  referrer: { doctorId: 'u-khalid' }, surgery: { name:{ar,en}, date },
  payment: { paid: true, channel: 'nabdi', payment: 'online', releasedPerSession: true },
  sessions: [{ no: 1, date, time, practitionerId, status: 'done'|'in-session'|'scheduled'|'on-hold'|'missed'|'cancelled',
               confirmedAt, caption:{ar,en} /* «ثني الركبة 70°» */, visitId: 'NB-HV-…' | null }],
  createdAt, createdBy, updatedAt, log: [] }
```
- A session becomes a visit (gets an NB-HV id and goes into dispatch) on its day. The seed links past and today sessions to visits. Scheduled ones keep `visitId: null`.
- **Progress** «الجلسة {n} من {N}»: n = done + in-session, matching the drawn 5/12 = 42% with 4 done and 1 in session.
- **Attendance** = done ÷ (done + missed).
- **Plan total** = `sessionsTotal × priceHalalas`.

### 5.4 `districts`
`{ id: 'shifa', name: { ar: 'الشفا', en: 'Al Shifa' }, pin: { x, y } /* % on the map placeholder */, grid: { x, y } /* km, for computed distances */ }`

The ids and names (as drawn):

| id | AR | EN |
|---|---|---|
| aziziyah | العزيزية | Aziziyah |
| shifa | الشفا | Al Shifa |
| badr | بدر | Badr |
| namar | نمار | Namar |
| mansuriyah | المنصورية | Al Mansuriyah |
| dar-baida | الدار البيضاء | Ad Dar Al Baida |
| naseem | النسيم | Al Naseem |
| rawdah | الروضة | Al Rawdah |
| manar | المنار | Al Manar |

### 5.5 Patients (add to `patients.json` via `scripts/seed/bookings.mjs` `P()`, which gives `channels`, `phoneMasked`, `nabdiCode`)
`channels.email` drives the disabled «ما عندنا بريده/بريدها» row. Noura Al-Khalidi has `email: false`, as drawn. Every new patient also gets `districtId`.

### 5.6 Outbox (exists)
New kinds:
- to patients: `visit-assigned`, `tracking-link`, `substitute-approval`, `visit-cancelled`, `plan-created`, `plan-updated`, `plan-paused`, `plan-resumed`, `session-added`
- to practitioners / staff: `practitioner-message`, `bridge-call`, `practitioner-app-link`

Rows hold the patient id or practitioner id and the channels only, never contacts.

---

## 6. Seed (`scripts/seed/homecare.mjs`, run after core → bookings → schedule)

### 6.1 Practitioners (Figma B, D1/D2/D17)
| id | userId | AR | EN | Init AR / EN | Sex | Profession (AR label) | Branch shown | Limit | Rating | Areas | Services | Today |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pr-mona | u-mona | منى القحطاني | Mona Al-Qahtani | مق / MQ | f | nurse (ممرضة) | العزيزية | 5 | 4.9 · 126 | shifa · badr · namar (D2) | nursing, wound | 2/5 · available · pin near Namar |
| pr-majed | u-majed-s (was u-lama) | ماجد السبيعي | Majed Al-Subaie | مس / MS | m | physio (أخصائي علاج طبيعي; dispatch caption «علاج طبيعي») | العزيزية | 4 | 4.8 | badr · aziziyah | physio | 3/4 · on a visit (4820) |
| pr-nawaf | u-nawaf | نواف الزهراني | Nawaf Al-Zahrani | نز / NZ | m | phlebotomist (سحب عينات) | العزيزية | 6 | 4.7 | aziziyah · shifa | sample | 4/6 · on the way (4821) |
| pr-turki | – | تركي الدوسري | Turki Al-Dosari | تد / TD | m | nurse (ممرض) | العزيزية (home naseem, D2) | 5 | 4.6 | dar-baida · mansuriyah | nursing, wound | 3/5 · late 10 (4822) |
| pr-rima | u-rima (renamed) | ريما الحارثي | Rima Al-Harthi | رح / RH | f | physio (أخصائية علاج طبيعي) | العزيزية | 4 | 4.9 | mansuriyah · aziziyah | physio | 1/4 · available |
| pr-hind | – | هند العمري | Hind Al-Omari | هع / HO | f | nurse (ممرضة) | العزيزية (home naseem, D2) | 5 | 4.8 | namar | nursing, wound | on leave until 6 Rajab (`leave.to` 2026-12-15) |

Mona's sheet values:
- SCFHS 12-RN-45821
- mobile «+966 50 238 6614» (Edit sheet)
- daily limit 5, starts 7:00 AM

New practitioner example (Add sheet / toast): Abdullah Al-Shahrani «عبدالله الشهراني», Nurse, 14-RN-30917, +966 55 412 7788, Aziziyah, 5 visits, nursing and wound. He becomes `licence.pending`.

### 6.2 New patients (15)
| key | AR | EN | Sex / age | District | Email? | Notes |
|---|---|---|---|---|---|---|
| hayaM | هيا المطيري | Haya Al-Mutairi | f / filled | namar | filled | 4823 |
| khalidB | خالد البقمي | Khalid Al-Buqami (auto dialog EN «Al-Baqami» → use Al-Buqami) | m | mansuriyah | | 4824 |
| muniraG | منيرة الغامدي | Munira Al-Ghamdi | f | shifa | | 4825 |
| faisalQ | فيصل القرني | Faisal Al-Qarni | m | dar-baida | | 4822 |
| nouraK | نورة الخالدي | Noura Al-Khalidi | f / 34 | aziziyah | **false** | 4821, avatar نخ / NK |
| abdulrahmanO | عبدالرحمن العتيبي | Abdulrahman Al-Otaibi | m / 52 | badr | | 4820 + plan; avatar «عع» (D-flag; drawn «عب») / AO |
| salmaS | سلمى الشهري | Salma Al-Shehri | f | shifa | | 4819 + plan; سش / SS |
| badrH | بدر الحربي | Badr Al-Harbi | m | aziziyah | | 4811 |
| latifaS | لطيفة السهلي | Latifa Al-Sahli | f | namar | | 4809 |
| saudS | سعود الشمري | Saud Al-Shammari | m | shifa | | 4806 |
| faisalH | فيصل الحربي | Faisal Al-Harbi | m | badr | | Mona 10:30 (D7) |
| hessaD | حصة الدوسري | Hessa Al-Dosari | f | filled | | plan · حد / HD |
| fahdS | فهد السلمي | Fahd Al-Salmi | m | filled | | plan · فس / FS |
| ibrahimS | إبراهيم الشهراني | Ibrahim Al-Shahrani | m | filled | | plan · إش / IS |
| nawalA | نوال العنزي | Nawal Al-Anazi | f | filled | | plan · نع / NA |

### 6.3 Today's visits (Sun 4 Rajab / 2026-12-13): 7 drawn + 9 filled = 16 (D3, D8)
| id | time | patient | district | service | practitioner | status / field | drawn? |
|---|---|---|---|---|---|---|---|
| NB-HV-4825 | 13:30 | Munira Al-Ghamdi | shifa | sample 150.00 | – | awaiting; suggest Nawaf 3.5 km free 12:00 | ✔ |
| NB-HV-4824 | 12:00 | Khalid Al-Buqami | mansuriyah | physio 350.00 | – | awaiting; suggest Rima 4.1 km free 11:30 | ✔ |
| NB-HV-4823 | 11:00 | Haya Al-Mutairi | namar | nursing 300.00 | – | awaiting; suggest Mona 2.8 km free 10:30; Turki 6.2 km; Hind (leave) | ✔ |
| NB-HV-4822 | 10:30 | Faisal Al-Qarni | dar-baida | wound (D6) | Turki | on-the-way, `lateMin 10` | ✔ |
| NB-HV-4821 | 10:00 | Noura Al-Khalidi | aziziyah | sample 150.00, paid on Nabdi | Nawaf | on-the-way; left 09:48, ETA 10:12, 4.6 km; requested 3 Rajab 8:12 PM (Nabdi), assigned 4 Rajab 7:40 AM auto; note fasting | ✔ |
| NB-HV-4820 | 09:30 | Abdulrahman Al-Otaibi | badr | plan session 5 × 180.00 | Majed | in-session | ✔ |
| NB-HV-4819 | 08:00 | Salma Al-Shehri | shifa | nursing 300.00 | Mona | done, confirmedAt 08:52 | ✔ |
| NB-HV-4818 | 10:30 | Faisal Al-Harbi | badr | nursing | Mona | assigned («جاية» in her sheet) | sheet only |
| NB-HV-4817 | 07:45 | filled | badr | physio | Majed | done | filled |
| NB-HV-4816 | 12:30 | filled | aziziyah | physio | Majed | assigned | filled |
| NB-HV-4815 | 08:30 | filled | aziziyah | sample | Nawaf | done | filled |
| NB-HV-4814 | 14:30 | filled | shifa | sample | Nawaf | assigned | filled |
| NB-HV-4813 | 15:30 | filled | aziziyah | sample | Nawaf | assigned | filled |
| NB-HV-4812 | 08:00 | filled | dar-baida | nursing | Turki | done | filled |
| NB-HV-4810 | 12:30 | filled | mansuriyah | wound | Turki | assigned | filled |
| NB-HV-4808 | 09:00 | filled | aziziyah | physio | Rima | done | filled |

The counts that follow from this seed:
- Today 16, done 5. This matches file A's 5.
- Awaiting 3 (badge **3** ✔), late 1, on the way 1 (Nawaf), in session 1.
- Loads: Mona 2/5 ✔, Majed 3/4 ✔, Nawaf 4/6 ✔, Turki 3/5 ✔, Rima 1/4 ✔, Hind 0.
- On shift: 5. The drawn "6 practitioners on shift" is logged as a difference.

Past (Visits tab):
- 4811 (3 Rajab 4:00 PM, Badr Al-Harbi, aziziyah, physio, Rima, done).
- 4809 (3 Rajab 11:00 AM, Latifa Al-Sahli, namar, nursing, Mona, cancelled).
- 4806 (2 Rajab 5:30 PM, Saud Al-Shammari, shifa, sample, Nawaf, not-home).
- **Filled** history 4790–4805 and 4807 over 29 Jumada II – 3 Rajab: mostly done, with `confirmedAt` in the current settlement week (6–12 Dec closed, 13–19 Dec open), so Finance has rows.
- The footer «يعرض 10 من 31 زيارة» becomes computed.

### 6.4 Care plans (6, card order as drawn)
| id | patient | title AR / EN | status | n / N | freq | practitioner | next / note | price |
|---|---|---|---|---|---|---|---|---|
| CP-0112 | Abdulrahman Al-Otaibi | علاج طبيعي بعد عملية الركبة / Physio after knee surgery | active | 5/12 | twice-week | Majed | Tue 6 Rajab 9:30 AM | 180.00 |
| CP-0108 | Salma Al-Shehri | رعاية جرح سكري / Diabetic wound care | active | 8/20 | every-other-day | Mona | Tomorrow 5 Rajab 8:00 AM | filled 150.00 |
| CP-0104 | Hessa Al-Dosari | تأهيل بعد جلطة / Stroke rehabilitation | active | 14/24 | three-week | Rima | Mon 5 Rajab 4:00 PM | filled 180.00 |
| CP-0115 | Fahd Al-Salmi | متابعة ضغط وسكر / BP and diabetes follow-up | active | 3/8 | weekly | Turki | Thu 8 Rajab 10:00 AM | filled 200.00 |
| CP-0117 | Ibrahim Al-Shahrani | مضاد حيوي وريدي / IV antibiotics | paused | 2/7 | daily | Turki | «موقفة لين يطلع من المستشفى» / "Paused until discharged" | filled 220.00 |
| CP-0097 | Nawal Al-Anazi | علاج طبيعي للظهر / Back physiotherapy | done | 10/10 | twice-week | Majed | finished 28 Jumada II | filled 180.00 |

Ids and filled prices are **UNSURE** (not drawn). The only drawn price is CP-0112 at 180.00.

CP-0112 detail, as drawn:
- **Sessions:**
  - 1–4 done and code-confirmed: 18, 21, 25, 28 Jumada II, with captions «ثني الركبة 70°» / «ثني 78° · ألم 6 من 10» / «ثني 85° · بدأ تمارين التوازن» / «ثني 95° · يمشي بدون عكاز».
  - 5 in session today 9:30 (visit 4820), caption «ماجد السبيعي عنده الحين».
  - 6–12 scheduled on 6, 11, 13, 18, 20, 25, 27 Rajab, 9:30, Majed.
- **Goals:** «ثني الركبة لين 120°» now «الحين 95°» ratio 0.79 · «المشي بدون عكاز» reached «تحقق بالجلسة 4» 1.0 (success) · «الألم من 7 إلى 3» «الحين 4 من 10» 0.75.
- **Referrer:** u-khalid (ortho, as in the seed ✔).
- **Surgery:** knee replacement on 10 Jumada II.
- **Payment:** «مدفوعة في نبضي · تنصرف بعد كل جلسة».
- **Attendance:** 100%.
- **Form values:** the New-plan sheet example starts 8 Rajab 1448; the Edit sheet shows «18 جمادى الآخرة» (= `startDate`). The Add-session example is 29 Rajab 1448, 9:30 AM, Majed, which becomes session 13.

Gregorian dates: compute them with the Hijri helper. Today 4 Rajab = 2026-12-13, so 5 Rajab = 14 Dec (Mon), 6 = 15 Dec (Tue), 8 = 17 Dec (Thu). The Jumada II dates depend on the month length from `islamic-umalqura`. **Generate them, don't hard-code.**

---

## 7. Business rules

### 7.1 Assign (manual, flow `dispatch`)
- Allowed only on `awaiting-assignment` visits, or `assigned` visits for a re-assign before the visit has started (**UNSURE**: re-assigning an assigned visit before «طلع» isn't drawn; recommend it be allowed without patient approval, because the patient hasn't been told a name yet? No: the patient is told the name on assign (Assign note). So after assignment, any change = Substitute (needs approval). Recommend: Assign only on awaiting.)
- **Eligible practitioner** (the dialog lists the eligible ones first, then disabled ones with a reason):
  - same `branchId`;
  - `licence.status === 'verified'` (reason «ننتظر التحقق من الترخيص»);
  - not paused (reason «موقف الاستقبال»);
  - not on leave («إجازة اليوم», drawn);
  - offers the visit's service (reason «ما يقدم هالخدمة»);
  - load < `dailyLimit` (reason «وصل الحد اليومي»);
  - no visit overlapping [time, time + duration + 30 min travel] (reason «عنده زيارة بهالوقت»).
- Only «إجازة اليوم» is drawn. The other reasons are builder copy, listed.
- **Suggestion** = the eligible practitioner with the smallest km, ties broken by lower load ratio, then by id. km comes from `visit.suggest` when seeded, otherwise from the district grid (Euclidean, 1 decimal). «فاضية من» = the end of their previous visit + 30, or `shiftStart`.
- On assign:
  - `status: 'assigned'`, `practitionerId`, activity `assigned { by, auto:false }`;
  - outbox `visit-assigned` to the patient on the profile channels (never app-only; brief §6f): «نبلغ المريضة باسم الممارس ووقت الوصول بالقنوات اللي في ملفها»;
  - toast **assigned**.

### 7.2 Auto-assign (flow `dispatch`)
- Preview (`check: true`) runs the greedy algorithm over today's awaiting visits in the branch, sorted by time, and updates loads as it goes. It returns rows `{ visitId, patient, time, practitionerId }` and the visits it could not place (`unplaced`, with a reason; not drawn, builder copy).
- **Late note:** shown when a proposed practitioner has `lateMin ≥ 10` (D4/D5).
- **Confirm** «وزّع الكل» assigns all of them (`auto: true`), sends the outbox rows and shows toast **auto** «توزّعت {n} زيارات».
- Seed result: Haya → Mona, Khalid → Rima, Munira → Nawaf, as drawn.

### 7.3 Substitute (flow `substitute`)
- For `assigned` / `on-the-way` visits with no pending substitution.
- The Select lists eligible practitioners other than the current one (same rules as 7.1). Reason Select: «الممارس متأخر» / "Practitioner running late" is drawn. Others are builder copy: «ظرف طارئ للممارس», «توزيع الأحمال».
- «الوصول المتوقع» = the substitute's estimate (grid km / 30 km/h + now, or seeded 10:35).
- Channels: the Send-to-patient checkbox block **without Printed** (as drawn). Disabled with a reason when the profile has no contact. Must include at least one non-app channel (422 `appOnly`).
- On send:
  - `substitution = { status: 'pending', … }`;
  - outbox `substitute-approval`;
  - activity;
  - toast **substitute** «انرسل طلب الموافقة · نبلغك أول ما ترد المريضة».
- **The visit stays with the original practitioner** until the patient accepts.
- Detail page: show the pending request (not drawn). Builder copy: an Info Alert «ننتظر موافقة المريضة على {name}» plus the request time.
- While a request is pending, «بدّل الممارس» is disabled with the tooltip «فيه طلب ينتظر ردها».
- The patient's answer is simulated by the dev-only `substitute-reply` (accept → `practitionerId = to`; decline → stays).

### 7.4 Cancel visit (flow `dispatch`)
- Allowed for `awaiting`, `assigned` and `on-the-way`. Not allowed for `in-session` / `done` / `cancelled` / `not-home` (409 `wrongStatus`).
- Effects:
  - `status 'cancelled'`;
  - the practitioner becomes free;
  - outbox `visit-cancelled` on the profile channels;
  - toast **cancelled**.
- **Refund:** "if she paid, she gets a full refund" → `refund: { auto: true, reason: 'provider-caused', amountHalalas: price, status: 'done' }`, `money.status: 'refunded'`. `refundEffect` (commission.js) returns the commission pro rata and keeps the payment fee (brief §6b). Pay-at-home / unpaid → no refund.
- A plan session visit that is cancelled marks the plan session `cancelled`. **UNSURE**: maybe re-schedule.

### 7.5 Tracking link (flow `track-visit`; field `own`)
- From the Visit detail «أرسل رابط التتبع للمريضة» card or the row menu «أرسل رابط التتبع».
- The row menu sends on the default channels (every available one), because there is no picker in the menu.
- Channels come from `patient.channels`: SMS · WhatsApp · Nabdi app, with Email disabled «ما عندنا بريدها». **No Printed** on this card (not drawn; a tracking link can't be printed). Use `SendToPatient` with `print` omitted.
- At least one non-app channel is required.
- Toast **link** with the channels joined «رسالة نصية · واتساب · تطبيق نبضي».
- Allowed only while `assigned` / `on-the-way`. Otherwise the menu item is disabled with the reason «الرابط يشتغل لين توصل الزيارة» (builder copy).

### 7.6 Visit timeline (Visit detail, 7 steps; brief §6e)
| # | AR | EN | from |
|---|---|---|---|
| 1 | انطلبت من نبضي | Booked on Nabdi | `createdAt` (+ channel; portal-created: «انضافت من البوابة» builder copy) |
| 2 | توزّعت على {name} | Assigned to {name} | activity `assigned` (+ «· تلقائي» / "· auto" when auto) |
| 3 | طلع للمريضة/للمريض | Left for the patient | `field.leftAt` |
| 4 | في الطريق | On the way | sub «يوصل تقريبًا {eta}» / "ETA {eta}" |
| 5 | وصل وسجّل دخول | Arrived and checked in | sub «بالموقع» / "By location" |
| 6 | المريضة أكدت الجلسة برمزها | Patient confirmed with her code | sub «6 أرقام من تطبيق نبضي أو رسالة» |
| 7 | خلصت وسجّل خروج | Done and checked out | sub «المبلغ يدخل تسوية الأسبوع» |

- Step states: done (success dot) · current (primary) · upcoming (border, muted) → `VisitTimeline`.
- Cancelled / not-home end the list with a destructive step (builder copy, listed).
- **Code confirm:**
  - the practitioner enters the patient's 6 digits in the app (dev simulator, D9);
  - a wrong code → 422 `invalidCode`;
  - on match: `confirmedAt`, `money.status: 'due'`, `money.weekStart = weekStart(confirmedAt)`.
- **Done** sets `doneAt` and frees the practitioner. Done without a confirmed code is not allowed (409 `codeRequired`).

### 7.7 Money (brief §6b; Finance reads it in Wave 5)
- A visit paid on Nabdi: `breakdown(price, { channel: 'nabdi', payment: 'online' })`.
  - 150.00 → commission 15.00 · fee 3.75 · **earn 131.25**.
  - Plan session 180.00 → 18.00 · 4.50 · **157.50**.
- **Held** until the code is confirmed (`sessionStatus({ confirmedAt })` in settlement.js). It then joins the settlement week of `confirmedAt` (Sun–Sat, paid the next Sunday).
- Plan: paid up front on Nabdi (one payment of `sessionsTotal × price`). Each session's amount is released on its confirmation.
  - Pause doesn't release anything.
  - Sessions cancelled or removed by the provider: their share is refunded (provider-caused, automatic).
  - Edit to fewer sessions refunds the difference; edit to more sessions or Add session needs an extra payment. **UNSURE**, not drawn: recommend an outbox `payment-request` to the patient plus `session.paid: false`, released only once paid.
- Unit-test the two worked amounts above and the "held → due" move.

### 7.8 Care plans (flow `care-plans`)
- **New plan:**
  - Fields: patient, type, sessions (1–60), frequency, practitioner, start (Hijri Date Field, ≥ today), price incl. VAT, goals.
  - Helper «قيمة الخطة {total}» = sessions × price, live.
  - Generates the session dates from the frequency, the start and a default time. **UNSURE**: no Time field on the sheet; use the practitioner's `shiftStart` or 9:30 → builder note.
  - Outbox `plan-created`; toast **plan** «انحفظت الخطة · بلّغنا المريض بالمواعيد».
  - Physiotherapy plans need a physio practitioner (eligibility by service).
- **Edit plan:**
  - Done and in-session sessions are **locked** (dates, practitioner and price unchanged).
  - `sessionsTotal` can't go below done + in-session (422 `doneLocked`).
  - Changes rebuild the upcoming sessions only.
  - **Patient is read-only** in edit (the drawn Select is editable; flag → disabled Select).
  - Toast **plan**.
- **Pause:**
  - Upcoming sessions go `on-hold` (their visits, if any, are cancelled without refund and stay held). **UNSURE**.
  - Plan `paused` with an optional note. Outbox `plan-paused`; toast **paused**.
  - **Resume** (not drawn): sessions back to `scheduled` from the next date. Builder copy «رجّع الخطة» / «رجعت الخطة», listed.
- **Add session:**
  - Numbered next (13); Hijri date; time (DS Select, 30-min steps); practitioner; price = plan price (read-only row).
  - Toast **session** «انضافت الجلسة · الجلسة 13 · 29 رجب 1448».
  - Money: see 7.7.
- **Goals:** from the form's Goals input. The input shows « · » separated names, so goals are stored as a list. Ratios are updated from session captions (not in the portal UI). Seed values as drawn.

### 7.9 Practitioners (flow `practitioners`)
- **Add:**
  - Fields: name, profession (Select), SCFHS no. (pattern `NN-XX-NNNNN`), mobile (`PhoneInput`, LTR), branch, daily limit (Select 1–10 «{n} زيارات»), areas (multi-select, D2; reuse `branches-multi-select` as a generic multi-select), services (checkboxes).
  - Creates `licence: { status: 'pending', dueBy: addWorkingDays(now, 1) }` and sends the app link to the practitioner's mobile (outbox `practitioner-app-link`).
  - Pending practitioners get **no visits** (excluded from assign / auto).
  - Toast **prac** «انضاف الممارس · {name} · ننتظر التحقق من الترخيص».
  - Dev-only `licence-decide` (verify / reject), like `nabdi-decide`.
  - **No portal user is created** (D1).
- **Edit:**
  - SCFHS number is read-only once verified (flag: drawn editable).
  - Changes apply to upcoming visits only.
  - Lowering the daily limit below today's load keeps today's visits.
  - Toast **pracSaved**.
- **Pause visits:**
  - `paused` → excluded from new assignments; today's assigned visits stay with them.
  - Toast **pracPaused**.
  - Resume (not drawn): menu item «رجّع الاستقبال» / "Resume visits", builder copy.
- **View schedule:** linked users → `/schedule/staff/{userId}` (Wave 3 page; admin only per S1). App-only practitioners or non-admins → disabled with the reason «ما له جدول بالبوابة» (builder copy). **UNSURE**.
- **Privacy:**
  - The patient's address and mobile are never shown in the portal: the note «العنوان الكامل ورقم الجوال يطلعون للممارس بس وقت الزيارة».
  - **Call** = masked bridge call (toast **call** «نتصل فيك الحين · نوصلك بنواف بدون ما تنكشف الأرقام»; outbox `bridge-call`).
  - **Message** goes to the practitioner app only (staff, not patient; allowed); toast **msg**.

### 7.10 Late detection and suggestions
- Late is read from `field.lateMin` (D4). A late visit shows the destructive badge, a red pin and the Dispatch KPI «متأخرة».
- Dashboard (Wave 7) strip: «{name} متأخر {n} دقيقة» + «زيارة {id} · وصّلنا للمريض رابط التتبع» (file A copy) for the late visit. The strip says the tracking link was sent, so seed a `tracking-sent` activity on 4822.

### 7.11 Module off per branch
- `home-care` in `branch.modulesOff` (Naseem, Sharaie) hides the module and refuses its actions (403, `actionRoute` module guard).
- Visits are branch-scoped (`branchId`). All seed visits are Aziziyah.
- With «كل الفروع» the module shows when Aziziyah is in scope.
- Open visits carry on when a branch switches the module off (brief §6g). Wave 6 Settings must not cancel them.

---

## 8. Actions (`POST /api/actions/home-care/<name>`, `actionRoute(flow, handler, { need, module: 'home-care' })`)

The client is `useModuleAction('homeCare')`. Errors resolve to `homeCare.errors.<key>`, then `common.errors.<key>`. Results are `{ ok: true, … }` or `{ ok: false, error, …extra }`.

| Action | Flow (need) | Body → result | Errors |
|---|---|---|---|
| `assign` | dispatch | `{ id, practitionerId, check? }` → `{ visit, eligible[] }` (check → `{ suggestion, eligible[{ id, km, load, freeFrom, disabledReason }] }`) | 404 notFound · 409 wrongStatus · 409 unavailable `{ reason }` |
| `auto-assign` | dispatch | `{ check? , ids? }` → `{ assigned[{ id, practitionerId }], unplaced[{ id, reason }], lateNotes[{ practitionerId, lateMin }] }` | 409 nothingToAssign |
| `substitute` | substitute | `{ id, practitionerId, reason, channels[] }` → `{ visit }` | 404 · 409 wrongStatus · 409 pendingApproval · 409 unavailable · 422 noChannel · 422 appOnly · 422 reasonRequired |
| `substitute-reply` | substitute, **dev only** | `{ id, answer: 'accept'|'decline' }` → `{ visit }` | 409 notPending |
| `cancel` | dispatch | `{ id }` → `{ visit, refund }` | 409 wrongStatus |
| `send-tracking` | track-visit (write; field own) | `{ id, channels[]? }` → `{ sent: channels }` | 403 (not own) · 409 wrongStatus · 422 noChannel · appOnly |
| `message` | track-visit (write) | `{ id, text (1–500) }` → `{ id }` (outbox to the practitioner app) | 422 invalidBody |
| `call` | track-visit (write) | `{ id }` → `{ id }` (outbox bridge-call) | – |
| `field-event` | visit-status, **dev only** | `{ id, event: 'left'|'arrived'|'confirm'|'done'|'not-home'|'late', code?, lateMin? }` → `{ visit }` | 409 wrongStatus · 422 invalidCode · 409 codeRequired |
| `export-visits` | GET, track-visit (any) | `?locale&range&status&practitioner&q` → CSV via `src/lib/csv.js` (UTF-8 BOM, Hijri + Gregorian date, time, id, patient, district, service, practitioner, status, amount SAR) | – |
| `plan-save` | care-plans | `{ id?, patientId, type, sessionsTotal, frequency, practitionerId, startDate, priceHalalas, goals[] }` → `{ plan }` (new / edit) | 422 doneLocked · 422 pastDate · 409 unavailable |
| `plan-pause` / `plan-resume` | care-plans | `{ id, note? }` → `{ plan }` | 409 wrongStatus |
| `plan-add-session` | care-plans | `{ id, date, time, practitionerId }` → `{ plan, session }` | 409 wrongStatus (paused / done) · 422 pastDate · 409 unavailable |
| `prac-save` | practitioners | `{ id?, name{ar,en}?, profession, sex, scfhs, mobile, branchId, dailyLimit, areas[], serviceIds[] }` → `{ practitioner }` | 422 invalidLicence · 409 duplicateLicence |
| `prac-pause` / `prac-resume` | practitioners | `{ id }` → `{ practitioner }` | 409 noChange |
| `licence-decide` | practitioners, **dev only** | `{ id, decision: 'verify'|'reject' }` → `{ practitioner }` | 409 notPending |

**Branch scope:** every row must be in `branchIds` (403 otherwise), as in Wave 3 S2.

**Status codes:** invalidBody 400 · forbidden / devOnly 403 · notFound 404 · wrongStatus / unavailable / pendingApproval / notPending / codeRequired / nothingToAssign / noChange / duplicateLicence 409 · noChannel / appOnly / invalidCode / reasonRequired / doneLocked / pastDate / invalidLicence 422.

### 8.1 Flow coverage (`roles.js`) and gaps
| Flow | Roles | Covers |
|---|---|---|
| 16 dispatch | admin, coordinator | assign, auto-assign, cancel, Dispatch tab |
| 17 substitute | admin, coordinator | substitute (+ dev reply) |
| 18 track-visit | admin, coordinator; field `own` | visit detail, tracking link, message, call, Visits tab, export |
| 19 visit-status | field | dev `field-event` (practitioner app; no portal UI) |
| 20 care-plans | admin, coordinator, doctor | plan tab, detail, save, pause, add session |
| 21 practitioners | admin, coordinator | practitioners tab, add, edit, pause, dev licence |

Gaps:
- Cancel has no flow of its own (it uses dispatch).
- Export has no flow (track-visit any).
- «شوف الجدول» needs Schedule's `staff-schedules` (admin only).
- `permissions.json` says coordinator «can» update visit status, while FLOWS says field only (D9).
- Doctors can edit care plans with no "own patients" scope. **UNSURE**: recommend all plans in the branch, as FLOWS gives full.

---

## 9. Roles and visibility (module + tabs; brief §6g)

| Role | Module | Dispatch | Visits | Care plans | Practitioners | Visit detail | Plan detail | Landing `/home-care` |
|---|---|---|---|---|---|---|---|---|
| admin (Sarah, all) | ✔ | full | full | full | full | full | full | Dispatch |
| admin branch manager Naseem (Turki R.) / Sharaie (Amal) | hidden (module off) | – | – | – | – | – | – | Dashboard |
| coordinator (Faisal H., Abeer) | ✔ | full | full | full | full | full | full | Dispatch |
| field (Mona, Nawaf, Rima, Majed-S) | ✔ | hidden | **own visits only**; no Auto-assign / Export (actions hidden) | hidden | hidden | own only: map, timeline, patient card, Send tracking link; no Cancel / Change practitioner (disabled + tooltip) | – | redirect `/home-care/visits` |
| doctor | ✔ | hidden | hidden | full | hidden | – | full | redirect `/home-care/plans` |
| receptionist | hidden (no flow) | – | – | – | – | – | – | – |
| accountant | hidden (no flow) | – | – | – | – | – | – | – |

Notes:
- Role-only actions on visible pages are **disabled with a tooltip** (brief §6g), not hidden. Example: the doctor on Plan detail has full access; the field user on Visit detail sees Cancel / Change practitioner disabled.
- A refused tab redirects to the first allowed tab before any read (Wave 3 S1 pattern: `requireHomeCareTab(s, tab)`).
- The doctor must not see patient contacts or addresses (nobody does).
- Accountants see the money in Finance (Wave 5), not here.

---

## 10. DS components needed

| Need | Exists | Notes / small extension |
|---|---|---|
| Stat Card ×4 (dispatch, plan detail) | `nabdi/stat-card.jsx` | Icons routing-2 / timer-1 / car / danger; task / calendar-1 / tick-circle / wallet-money |
| Tabs row + page actions | `portal/page-top.jsx`, `pages/route-top.jsx` | §1.1 changes |
| Load bar | `portal/load-bar.jsx` | ✔ (`w-20` in tables / dispatch; amber ≥ 0.75). Plans and goals use `LoadTrack` with a tone: add `tone: 'success'|'warning'|'primary'` (success at 100% / goal reached, warning when paused). Small extension. |
| Map placeholder | `portal/map-placeholder.jsx` | ✔ pin kinds practitioner / idle / home / awaiting / late / branch. Extension: an optional `heightClass`; drawn heights are 240 (dispatch) and 280 (visit). Pins are drawn 28 vs 24 in code; keep 24 (DS) and log it. |
| Visit timeline | `portal/visit-timeline.jsx` | ✔ (drawn 12-px dots vs 10; keep and log) |
| Send to patient | `portal/send-to-patient.jsx` | ✔. Pass channels without `print`; title / sub override («أرسل رابط التتبع للمريضة» / «القنوات من بيانات المريضة في ملفها»); per-row detail («على جوالها المسجّل», «على نفس الرقم», «إشعار بالتطبيق»); disabled reason. Reused inside the Substitute dialog with no button (`actions="none"` extension, **small**). |
| Choice Row + Radio (Assign list) / + Checkbox | `nabdi/choice-row.jsx`, `ui/radio-group`, `ui/checkbox` | ✔ disabled row at 50% |
| Data table + pager + filter bar + row ⋯ | `nabdi/data-table.jsx`, `nabdi/pager.jsx`, `nabdi/filter-bar.jsx`, `ui/dropdown-menu` | Pager arrows **outward** (DS rule, not as drawn). Row menu: Cancel item `variant="destructive"` (flag). |
| Avatar initials, Badge soft tones | `ui/avatar`, `ui/badge`, `portal/status-badge.jsx` | New shared badges (lead): `VisitStatusBadge`, `PracStatusBadge`, `PlanStatusBadge`, `SessionStatusBadge` |
| Dialog / Sheet / AlertDialog / ResponsiveDialog | `ui/*`, `nabdi/responsive-dialog.jsx` | Sheets 400 side end; footer 2 equal buttons; AlertDialog destructive (cancel visit) vs default (pause plan / practitioner) |
| Select / ResponsiveSelect / Input / Textarea / PhoneInput / Date Field (Hijri) | ✔ | Date Field shows Hijri long form («29 رجب 1448»): Wave 3 flagged Hijri long display; check `formatDateFieldValue`. Time = Select (30-min options, `timeOptions`). |
| Multi-select (Areas) | `portal/services/shared/branches-multi-select.jsx` | **Promote** to a generic `portal/multi-select.jsx` (lead). Not a DS set; Wave 3 flagged the same gap. |
| Session row (num circle + date + caption + badge; current row primary-soft) | – | New composition from DS parts in `portal/home-care/shared/session-row.jsx` (Avatar-sized circle = `size-7 rounded-full` tones). No new DS set. |
| Plan card (equal height, Open plan pinned bottom) | – | Card + Avatar + Badge + LoadTrack + `ListRow`-like key / value rows; `h-full` + `mt-auto`. |
| Suggestion block (primary-soft, magic-star) | – | Composition: `bg-primary-soft text-primary` row; or DS Alert Info? Drawn as primary-soft, not Alert. |
| Skeleton (dispatch) | `ui/skeleton` | Build to the **real** layout (flag) |
| Empty / Error | `pages/states.jsx` | ✔ (home-2, danger; Try again + Contact support) |
| Toasts | `nabdi/notify.js` | success / info as drawn |
| Rating star | `portal/rating.jsx` | `warning` amber, never gold |

**True DS gaps to report to the design chat:**
1. The multi-select (Areas covered).
2. The stated Hijri long display in Date Field.
3. Missing 768 overflow for the secondary actions.

---

## 11. Work split

### 11.1 Step 1: lead plumbing (main chat only)
1. **Decisions:** D1–D17 into `WAVE4_PLUMBING.md`.
2. **Seed:**
   - `scripts/seed/core.mjs`: rename `u-rima` and `u-lama` → `u-majed-s` (D1); add `svc-hhc-wound` (D6) in the services seed.
   - `scripts/seed/bookings.mjs`: the 15 patients (§6.2).
   - New `scripts/seed/homecare.mjs`: districts, practitioners, visits, carePlans.
   - Add `npm run seed` step; `/api/dev/reset`.
3. **Store:** `COLLECTIONS` + `SECRET_FIELDS` (`code`); `counts.js` filters home-care to today.
4. **Domain** `src/lib/domain/homecare.js` (pure, unit-tested):
   - constants and badge maps: `VISIT_STATUSES`, `PRAC_STATUSES`, `PLAN_STATUSES`, `SESSION_STATUSES`, `PROFESSIONS`, `FREQUENCIES`;
   - `visitDisplayStatus`, `pracLiveStatus`, `pracLoad`, `eligible(prac, visit, ctx)`, `suggestFor`, `autoAssignPlan`, `kmBetween`, `timelineSteps(visit)`;
   - plans: `planProgress`, `planAttendance`, `planTotal`, `sessionDates(start, frequency, n, time)`, `lockedSessions`;
   - money: `visitMoney` (breakdown + held / due);
   - ids: `nextVisitNo` / `nextPlanNo` in `ids.js`.
5. **Server reads** `src/lib/server/homecare.js`:
   - guard: `requireHomeCareTab`;
   - pages: `dispatchFor(s)`, `visitsPage(s, filters)`, `visitDetail(s, id)`, `plansFor(s, filters)`, `planDetail(s, id)`, `practitionersFor(s, filters)`, `practitionerSheet(s, id)`, `formOptions(s)`;
   - for the Dashboard (Wave 7): `homeCareToday(s)`.
6. **Actions:** `src/lib/server/homecare-actions.js` + routes `src/app/api/actions/home-care/*` (§8); dev-only ones behind `devOnly()`.
7. **Routing:** `routes.js` (§1.1 + tab flows); `tab-access` landing redirects.
8. **i18n:** `PARTS.homeCare`; base `homeCare.json` shared keys (statuses, professions, services, districts, errors); empty part files.
9. **Shared components** `src/components/portal/home-care/shared/`: status badges, `PractitionerCell`, `SessionRow`, `PlanCard` skeleton contract, `VisitTimeline` steps adapter, generic `MultiSelect` (promoted).
10. **Tests:** e2e acceptance helper — awaiting → assign / auto → substitute (pending → dev accept) → field left / arrived → confirm code → `money.status: 'due'` in this week, held before.

### 11.2 Step 2: parallel builders (disjoint folders)
| Builder | Owns pages | Owns components | Part file | Overlays / toasts |
|---|---|---|---|---|
| **A · Dispatch + Visits list** | `(app)/home-care/page.jsx`, `visits/page.jsx`, `loading.jsx`, `error.jsx` | `portal/home-care/dispatch/**`, `portal/home-care/visits/**` | `homeCare/dispatch.json` | Assign, Auto-assign, Visit row menu (imports B's Substitute / Cancel dialogs from `portal/home-care/visit/overlays` once ready; stub until then), states (Loading built to the real layout, Empty, Error), export; toasts assigned / auto / export |
| **B · Visit detail + Practitioners** | `visits/[id]/page.jsx`, `practitioners/page.jsx` | `portal/home-care/visit/**`, `portal/home-care/practitioners/**` | `homeCare/visit.json`, `homeCare/practitioners.json` | Substitute, Cancel visit, Message, call, Send tracking link; Practitioner sheet, Add / Edit practitioner, Practitioner row menu, Pause practitioner; toasts substitute / link / cancelled / call / msg / prac / pracSaved / pracPaused. Exports `SubstituteDialog`, `CancelVisitAlert`, `PractitionerSheet` for A |
| **C · Care plans** | `plans/page.jsx`, `plans/[id]/page.jsx` | `portal/home-care/plans/**` | `homeCare/plans.json` | New / Edit plan sheets, Add session, Pause plan (+ resume); toasts plan / session / paused |

Each builder:
- matches the AR / EN 1440 / 768 screenshots;
- lists every builder-written string (undrawn states and reasons) in their report;
- asks the lead for plumbing changes.

The Dashboard card (file A `56:5796`) is Wave 7 and reads `homeCareToday(s)`.

---

## 12. Open questions, ambiguities and Figma defects

### 12.1 Ask the user (via the lead)
1. **D1/D2:** the roster and branch. Should Turki and Hind show «النسيم» while Naseem has no home care? Is the Mona → Al Shifa / Badr / Namar areas fix acceptable?
2. **D3:** computed KPIs: 16 today and 5 on shift, vs B's 18 / 6 and A's 12.
3. **D4:** the late practitioner. B (and this map) says Turki 4822. The A Dashboard and the Auto-assign note say Nawaf 4821.
4. **D6:** add «تغيير ضماد جرح» as a 33rd catalog service? Should a physio checkbox exist in the practitioner form?
5. **D9:** should the coordinator be able to mark visit status in the portal?
6. **7.7:** how extra plan sessions are paid (Add session, Edit to more sessions).
7. **7.4:** does Cancel apply to in-session visits? Refund rules for «المريض ما كان موجود».
8. **D18 (export):** the drawn toast says the file is sent via notifications, and Notifications arrive in Wave 6. Recommend downloading the CSV at once and still showing the drawn toast; add the notification row in Wave 6.

### 12.2 Copy defects to fix in code (list them in the report)
- «خلصت · مأكدة بالرمز» → «خلصت · مؤكدة بالرمز».
- «ما عنده زيارات» (Hind, f) → gendered «ما عندها زيارات».
- AR initials: «من» → «مق», «ما» → «مس», «عب» → «عع». The first + last rule matches EN.
- EN "Rima Al-Harithi" → "Rima Al-Harthi" everywhere. EN "Khalid Al-Baqami" (auto dialog) → "Al-Buqami".
- «قيمة الخطة» / "Plan total": keep both as drawn per language (same meaning). Log it.
- Visits pager: computed pages, arrows outward. "Today and yesterday" truncation: let the Select grow, or use `min-w-[180px]` + truncate with a tooltip.
- Minutes wording: «دقايق» for counts (as in the late badge), «دقيقة» after «بعد 12» and in averages. Keep each string as drawn.
- Care plans default filter (D11) and the Done card label (D12).
- Visit row menu «ألغِ الزيارة»: use the destructive menu item.
- Toasts cancelled / paused / pracPaused are success as drawn. Keep them; flag for design.
- The Assign dialog's Turki «6.2 كم · 1 من 4 زيارات اليوم» conflicts with Turki 3/5. It is computed from data (shows 3 من 5).
- Mona's practitioner sheet «تبدأ 7:00 ص» vs her Schedule shift 08:00–16:00 (Wave 3 `SF-0064`). Show the Schedule shift start for linked users (8:00) or `shiftStart` (7:00): **UNSURE**. Recommend Schedule (one source).
- The Edit plan «تبدأ من» shows the plan's real start (18 Jumada II 1448) with its year. The New plan example shows 8 Rajab 1448.
- The Edit practitioner title «عدّل بيانات منى» / "Edit Mona’s details" uses the first name: `{firstName}`.
- The Practitioner sheet rating badge «التقييم 4.8 · 126 تقييم» (D17).
- EN sheets draw the border on the right; code uses the DS Sheet side (end) border.

### 12.3 Layout notes for builders
- **Dispatch body:**
  - main column flex-1 (Awaiting card, then "Assigned visits today");
  - side column 380 (Map 240, then Practitioners today);
  - AR side column on the left;
  - 768 stacks: stats 2×2 → Awaiting → Map → Assigned → Practitioners.
  - EN practitioner names wrapped in the 380 column in Figma; in code, give the name `min-w-0 truncate`, or let the load block shrink.
- **Visit detail:** main (Map 280 + ETA row, Timeline) | side 380 (Patient, Practitioner, Send link). 768: one column.
- **Plan detail:**
  - 4 stats;
  - main Sessions card | side 400 (Goals, Patient);
  - 768 order: stats 2×2 → Goals → Sessions → Patient.
- **Care plans:** 3 cards per row (323 high, equal heights), Open plan pinned to the bottom start. 768: 2 per row.
- **Visits table columns:** id 110 · when 150 · patient flex · service 180 · practitioner 160 · status 160 · ⋯ 52. 768: stacked rows «patient · district» / «service · when» / id.
- **Practitioners table columns:** practitioner flex · branch 130 · visits today 170 · rating 90 · status 180 · ⋯ 52 (32×32 icon button; Figma's is squashed). 768: no rating; branch joins the role line.
- **IDs, times, money, SCFHS and phone are LTR** (`<bdi>` / `dir="ltr"`). Money right-aligned in EN and left in AR (design log EN fix).
