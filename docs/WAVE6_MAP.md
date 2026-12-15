# Wave 6 map · Settings + Notifications + Help (Figma file C `WgW8TmYfbGcn6XhGnMy2Ux`, page Settings `2002:4`)

This is the read-only map for coding Wave 6. Builders code from it.
- **Figma wins** over every doc.
- Where this map says **UNSURE** or **INCONSISTENT**, follow the lead decision list in §0.3. The lead settles those items in `WAVE6_PLUMBING.md`, as in Waves 2–5.

**Sources read**
- Brief `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md`:
  - §5b (compact page top)
  - §5c: the `/settings/[section]`, `/notifications`, `/help` rows
  - §5d (cross-page links)
  - §6a, §6e Settings, §6f, §6g (roles, modular, tours), §6h, §7
  - the §8 Wave 6 row: «Module-per-branch switches hide the module without breaking flows; bank change flow; notification actions link to their items»
- `docs/DESIGN_LOG.md`:
  - Wave 8 choices (line 120) and node ids (184–185)
  - module map (52–53), cross-page links (122), prototype-link limits (124)
  - the "Flow → roles" table (flows 28–32 plus the notification targets)
- `docs/WAVE1_MAP.md` §2.8–§2.10, §3, §4 and §5 (the Wave 1 Settings survey; its EN ids are confirmed below).
- Figma page `2002:4`, read in three passes (A, B, C), merged in §2–§5 without edits:
  - 12 screens × AR/EN × 1440/768 = 48 frames
  - 3 states × AR/EN
  - 12 overlays × AR/EN
  - 14 toasts × AR/EN
  - Every 1440 Content node, overlay and toast was read with `get_design_context`, and prototype links with `get_interaction_context`.
  - Every 768 frame was read from a screenshot. No 768 frame has copy that the 1440 frame lacks, so none needed `get_design_context`.
  - **Not read with `get_design_context`:**
    - EN Unread Content 2031:23526. It has the same 5 rows as EN All "Today"; checked on the EN 768 screenshot.
    - EN Settings Loading 2031:26257, which is skeleton only (screenshot).
  - No rate limit was hit.
- Code at `9d63501`:
  - `roles.js`, `nav-config.js`, `section-nav.jsx`, `permissions-matrix.jsx`
  - `pages/routes.js`, `pages/settings/{sections.js,section-gate.jsx,settings-nav.jsx,settings-section-page.jsx}`, `pages/module-gate.jsx`, `pages/states.jsx`
  - `session.js`, `counts.js`, `actions.js`, `repo.js`, `contract.js`, `commission.js`, `homecare-actions.js`, `user-menu.jsx`
  - `finance/settlements/settlements-view.jsx` (bank card)
  - `messages/<l>/{settings,notifications,help,finance/settlements,reviews}.json`, `src/i18n/request.js`
  - `data/seed/{org,branches,clinics,users,permissions,settings,outbox,requests,visits,reviews,refundRequests,serviceRequests,serviceLog,services}.json`, `scripts/seed/core.mjs`
  - for format, `WAVE5_MAP.md` and `WAVE5_PLUMBING.md`
- Outside the repo, for the specialty list (Q12): `D:\INetwork\Hillal ahmr\medical-system-web\src\lib\data\nabdi-specialties.ts`, the Nabdi catalogue from the same owner (v15.2).

**Screenshots** (for builders and reviewers): `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map6\figma\`, 37 PNGs.
- Every 768 frame in AR and EN: `facility-*`, `branches-*`, `clinics-*`, `users-*`, `perms-*`, `contract-*`, `bank-*`, `notifset-*`, `channels-*`, `notif-all-*`, `notif-unread-*`, `help-*`.
- `perms-{ar,en}-1440`, `notif-all-ar-1440`, `settings-loading-en`.
- AR overlays: `sheet-branch-ar`, `sheet-clinic-ar`, `sheet-invite-ar`, `menu-{user,branch,clinic,sections}-ar`, `alert-pause-user-ar`, `dialog-changebank-ar`.

The scratchpad can be cleared. **Copy the folder to `docs/figma/wave6/` if it must last.**

**Conventions**
- AR text is written «…», EN text "…". Times, money and ids are written as drawn.
- Icons are Iconsax names.
- "Default" = the primary purple Button; "Outline" = secondary. Ghost text buttons are never used.
- Demo today = **Sun 4 Rajab 1448 / 13 Dec 2026**, clock **10:40** (`settings.now`).
  - Umm al-Qura (checked with `Intl`): 29 Jumada II = Wed 9 Dec · 1 Rajab = Thu 10 Dec · 2 Rajab = Fri 11 Dec · 3 Rajab = Sat 12 Dec · 6 Rajab = Tue 15 Dec · 8 Rajab = Thu 17 Dec · 10 Rajab = Sat 19 Dec · 11 Rajab = Sun 20 Dec.
- Money is held in halalas and formatted with `formatMoney` from `@/lib/money`.
- **Routes in code are per section, not `/settings/[section]`:** `/settings` (Facility), `/settings/branches`, `/settings/clinics`, `/settings/users`, `/settings/users/permissions`, `/settings/contract`, `/settings/bank`, `/settings/notifications`, `/settings/channels` (Wave 1; `routes.js` also matches `/settings/:section`). Keep them as they are.

---

## 0. Summary and the lead's decisions

### 0.1 Counts
| | Screens (AR+EN × 1440+768) | States (AR+EN, 1440) | Overlays (AR+EN) | Toasts (AR+EN) |
|---|---|---|---|---|
| Settings (8 sections + Permissions sub-page) | 9 × 4 = 36 | Loading, Error (2 × 2) | 8 × 2: 3 sheets (Branch, Clinic, Invite), 1 dialog (Change bank), 3 row menus (User, Branch, Clinic), 1 alert (Pause user), Sections menu (tablet) | saved, branch, clinic, invite, resent, perms, paused, bank, copied (9 × 2) |
| Notifications | All + Unread × 4 = 8 | Empty (1 × 2) | Alert Not me (1 × 2) | allread, session (2 × 2); also fires resent |
| Help | 1 × 4 = 4 | none drawn | Dialog Support, Sheet Article (2 × 2) | ticket, tour, feedback (3 × 2) |

Copy volume: about 216 + 186 (Pass A) + 168 (Pass B) + 145 (Pass C) keyed rows, each in AR and EN.

### 0.2 Biggest problems (details in §2–§7)
1. **The module-per-branch switch breaks open home-care work today** (§7.1).
   - `homecare-actions.js` `homeCareBranchIds()` drops every branch where Home care is in `modulesOff`.
   - `actionRoute(…, { module: 'home-care' })` returns 403 when the module is hidden for the session.
   - So switching Home care off for a branch makes its open visits and plans 404 / 403 in the portal. The brief requires that "open bookings, visits and settlements carry on". → Q3.
2. **The permissions matrix is display only.** `permissions.json` (16 rows) feeds nothing: access comes from `roles.js` FLOWS.
   - Figma has «احفظ» / «رجّع الافتراضي» but **no drawn way to change a cell**.
   - The doctor row «الرد على التقييمات» = «يشوف بس» contradicts `roles.js` `own` (Wave 5 D14 kept `own`). → Q4, Q5.
3. **Branch "modules" labels can't come from the data.**
   - Al Naseem and Al Sharaie both have `modulesOff: ['home-care']`.
   - Figma labels them «بدون الرعاية المنزلية» and «العيادات فقط» respectively. → Q2.
4. **The specialty list.**
   - Figma says «33 تخصص». The Nabdi catalogue (medical-system-web v15.2) has **32 codes** (24 Medicine + 8 single categories).
   - Orthopedics («جراحة العظام») and Radiology («الأشعة») are **not on Nabdi**.
   - The drawn short names («الباطنة», «طب الأطفال», «الجلدية») differ from Nabdi's («الباطنة العامة», «طب الأطفال وحديثي الولادة», «الجلدية وجراحات التجميل»).
   - The portal's services seed uses yet another short list (13 labels incl. «المختبر», «التمريض»). → Q12.
5. **Clinics numbers vs the Services module.**
   - The drawn clinic «الخدمات» counts (14, 11, 22, 9, 8, 12, 6, 5 = 87 on 8 rows) are stored in `clinics.json`.
   - The Services module seeds 33 services: Aziziyah int 2, ortho 2, dent 5, derm 1, …
   - The doctor lines are free text, and «د. ريم الزهراني» (derm) / «د. نوف الشهري» (dental) contradict the users seed: derm = Dr. Sultan Al-Nufaie (Wave 5 D12), Dr. Reem is **Al-Shehri** (internal medicine), Dr. Nouf is **Al-Dosari**. → Q14.
6. **The notification rows don't match the seed.** Each row must point at a real item (§7.6). Mismatches:
   - **Booking row:** «سلمى الشهري · كشف جلدية · 11 رجب 4:30 م · قبل 3 دقايق» matches no open request. The 4 awaiting requests are NB-B-4821…4824. NB-B-4821 (Hind Al-Ghamdi, 10:37:40) gives "3 min ago · 12 min left".
   - **Late visit row:** Nawaf → «منيرة الغامدي». The seed has Nawaf on NB-HV-4821 with Noura Al-Khalidi; Munira is on NB-HV-4825, still awaiting assignment.
   - **Review row:** Fahd's review RV-1047 was created 3 Rajab 14:40, so it is not "1 h ago", and "20 h left" is really 28 h.
   - **Refund row:** RQ-0001 was requested 8:40, not 7:40.
   - **Conflict row:** says «الملز». Wave 3 D2 moved Malaz → Al Naseem.
   - **Service row:** «نبضي وافق على خدمة جديدة · تقطير وريدي بالبيت» contradicts Services, where SR-1 (IV drip at home) is **still pending**.
   - → Q15.
7. **Notifications collection.**
   - There is no `notifications` collection: `counts.js` reads one and falls back to `settings.demoCounts.notifications = 5`.
   - Counts are not per user or role: a receptionist would count a settlement notification. → Q16, Q42, Q43.
8. **Bank change flow details that are not drawn.**
   - No step states: the OTP is drawn already filled, and there is no send / resend code.
   - No validation or error states.
   - The drawn IBAN `SA44 1000 0000 1234 5678 9012` **fails mod-97** (remainder 10). A valid twin is `SA35 1000 0000 1234 5678 9012`.
   - The warning «تسوية 11 رجب تنزل في الحساب الحالي» needs a rule: verification takes 1 working day (Mon 5 Rajab), which is before the 11 Rajab payday. → Q29–Q31.
9. **Help.**
   - Only **one article body** is drawn (the settlement article). All 4 chips, 6 topics and 5 FAQ rows open it.
   - There is **no «جولة سريعة» entry**.
   - FAQ is a list of link rows, not an accordion.
   - Tickets have no dates.
   - Live chat and Call have no design. → Q18–Q23.
10. **"Whole facility" notification preferences, edit modes of the three sheets, resume access / show on Nabdi, and the branch "Pause bookings" target are not drawn.** → Q8–Q11, Q24.
11. **Figma layout and copy defects** (fix in code, listed in §0.4):
    - AR Permissions: «احفظ» is left of «رجّع الافتراضي», and the legend is reversed.
    - The AR notification matrix and AR channels-by-branch table are **not mirrored**.
    - The AR bank-letter row and AR embed box are not mirrored.
    - The EN Settings Error puts the primary first.
    - The AR Settings Loading skeleton bars overflow their cards.
    - The EN Online channel card clips its foot (fixed height 353).
    - The EN Facility "About (Arabic)" textarea holds English text.
    - EN "Back" is used for «تراجع» (= Undo).
    - The Users pager shows `1 2 3 … 10` on page 2 (24 users = 3 pages).
    - The EN Help topic icon is end-aligned.
    - Help channel buttons are not pinned to the bottom.
    - «انتسخ الكود» is shown for a link.
    - «أخفها من نبضي» uses the `eye` icon.
    - Apple Pay uses a card icon (layer named `setting-2`).
    - The Settings nav «الإشعارات» item is not wired in any frame.

### 0.3 Lead decisions needed (settle them in `WAVE6_PLUMBING.md`)
Numbered so the lead can answer by number. "User" = ask the user through the lead; otherwise the lead may settle it.

| # | Question | Recommendation | Ask |
|---|---|---|---|
| Q1 | The Settings crumb is «بيانات المنشأة» (AR) but "Settings" (EN), while the nav item is «معلومات المنشأة». | Keep as drawn: it equals the sidebar label (`nav-config.js`). | lead |
| Q2 | Sharaie «العيادات فقط» vs Naseem «بدون الرعاية المنزلية» with the same `modulesOff`. | Compute the label: `[]` → «كل الوحدات»; only `home-care` → «بدون الرعاية المنزلية»; both switchables off (`home-care` + `services`) → «العيادات فقط». Seed Sharaie `modulesOff: ['home-care','services']`. Effect: Amal / Maha (Sharaie) lose the Services module; their bookings still use the services catalogue (the sheet hint «تقدر تنسخ أسعار فرع العزيزية»). *Alternative*: keep the seed and label both «بدون الرعاية المنزلية» (log it). | **user** |
| Q3 | What does "switch a module off" do to open work? | Off = the module leaves the sidebar, tabs and Dashboard cards for that branch, and **no new items** start there: no new visits, plans, Nabdi home-visit requests, or new services for that branch. **Open items carry on**: today's assigned visits and active care plans keep running; the field practitioner's visit-status / code-confirm actions and money confirmation keep working; settlements and invoices are untouched (finance never reads `modulesOff`). Code changes (lead, plumbing): (a) `homeCareBranchIds()` is used only by the *create* paths (`assign`, `auto-assign`, `new-plan`, `add-session`, `add-practitioner`), not by `findVisit` / `findPlan` for status / cancel / confirm; (b) `actionRoute` keeps `module: 'home-care'` only on create routes, and the finishing routes get `module: null` plus a scope check; (c) Settings shows an Alert in the Branch sheet when turning a module off with open items: «فيه {n} زيارة مفتوحة بهالفرع، تكمل لين تخلص.» (builder copy, list it). | **user** (confirm the meaning) |
| Q4 | Is the permissions matrix enforced? | **Yes, as an override layer.** `permissions` rows get a `flows` list (mapping in §6.5). `access(role, flow)` reads the saved matrix: `can` → full; `view` → the code's write-partial when the flow has one (`own`, `request-only`, `home-services`, `open-case-only`), else `read`; `none` → none. The admin column is locked to `can`. The seeded matrix equals today's `roles.js` result, so nothing changes until someone saves. This keeps D14: the doctor's «يشوف بس» on reviews = `own`. *Alternative*: display only (log it, and say so in the page note; builder copy). | **user** |
| Q5 | How is a cell edited? | `portal/permissions-matrix.jsx` already cycles none → view → can on click (44 px target, aria-label «{action} · {role}: {level}»). «رجّع الافتراضي» resets the **draft** to the seed defaults (no confirm, no toast; nothing drawn). «احفظ» persists → toast perms. Leaving with unsaved changes: no guard (not drawn). | lead |
| Q6 | AR Permissions button order and legend | Fix: AR «رجّع الافتراضي» Outline then «احفظ» Primary rightmost; legend «يقدر · يشوف بس · ما يقدر» from the start. | lead |
| Q7 | The Users pager is drawn as `1 2 3 … 10` | Compute: 8 per page (as drawn) → 3 pages. Caption «{from}–{to} من {total} مستخدم» on pages after the first; page 1 = «8 من 24 مستخدم» as drawn. | lead |
| Q8 | Edit modes of the Branch / Clinic / Invite sheets are not drawn (every Edit opens the Add copy) | Same sheet, edit copy (builder, list it): «عدّل الفرع» / "Edit branch" · «عدّل العيادة» / "Edit clinic" · «عدّل المستخدم» / "Edit user". Submit «احفظ» / "Save". Toast saved «انحفظت التغييرات» with the record name as the description (reuse `toast.saved` title). No 7-day note in edit mode; there the sheet's description = the user's email. | lead |
| Q9 | Pause-user copy is male and doctor-only; no resume | ICU `select` on `sex`. The second sentence only for users who have upcoming bookings (doctors); others get the first sentence only. Builder copy for others is not needed (sentence dropped). Paused rows' menu shows «رجّع الدخول» / "Restore access" (`unlock`) → no alert, toast «رجع دخول المستخدم» / "Access restored" + name (builder copy). Self and the last full-org admin can't be paused (409, builder error copy). | lead |
| Q10 | Branch menu «ساعات العمل» / «وقّف الحجوزات مؤقتًا» have no target | «ساعات العمل» → `/schedule?branch=<id>` (the Schedule pages already take the working branch from the session: switch branch first, or pass the param; lead picks). «وقّف الحجوزات مؤقتًا» → the existing shell `PauseDialog` + `shell/bookings-status` action for that branch. A paused branch shows «رجّع الاستقبال» (shell copy) instead. | lead |
| Q11 | Clinic menu «خدمات العيادة» / «أخفها من نبضي» | «خدمات العيادة» → `/services?clinic=<id>` (needs a clinic filter in the Services list: connect step). «أخفها من نبضي» = the same action as the row Switch; on a hidden clinic it reads «اعرضها في نبضي» / "Show on Nabdi" (builder copy) with `eye`; the hide item uses `eye-slash` (Figma draws `eye`). Toast: none drawn → none. | lead |
| Q12 | The specialty list: 33 vs 32, names, and Ortho / Radiology not on Nabdi | Copy the Nabdi catalogue (32 codes, EN/AR names, groups, `foldSearch`) into `src/lib/domain/specialties.js`. Each clinic stores `specialtyCode` (null = «مو موجود في نبضي» / "Not on Nabdi", and its «تطلع في نبضي» switch is disabled with that reason). The clinic table shows the catalogue name. The count text comes from the list («32 تخصص»). Ortho and Radiology = null; Figma draws Ortho **on** → it becomes off + disabled. **Alternative (keeps Figma exact)**: a portal-local list of 33 (catalogue + Orthopedics) with the drawn short labels. | **user** |
| Q13 | EN clinic names are not translations («عيادة الجلدية» → "Skin Clinic") | Keep as drawn: clinic names are free text per facility, not specialty names. | lead |
| Q14 | Clinic doctor lines and service counts vs the users / services seed | **Compute both**. Doctors come from `users.clinicId` (+ practitioners), with the line «{first} و{n} …» via ICU plural (dual «وطبيبين», feminine «وطبيبة» when the 2nd is female). Services = live services with that `clinicId`. Log the differences: Aziziyah int 2 not 14; derm = «د. سلطان النفيعي»; dental «د. نوف الدوسري و1 …». Undrawn clinics get users / services from the seed. *Alternative*: keep the stored drawn values (stale once Services edits). | **user** |
| Q15 | Notification rows vs seed (problem 6) | **Seed items win** (as Wave 5 D12 / D21). Each row stores `ref`; title / meta are built from the ref at read time. Mapping: §6.7. Differences to log: booking → NB-B-4821 «هند الغامدي · كشف باطنة»; late visit → NB-HV-4821 «نورة الخالدي»; review time = 3 Rajab 14:40 (Yesterday group); refund 8:40; conflict «العزيزية والنسيم»; service row → **SL-2 knee MRI approved (5 Dec, Earlier)**, or re-seed SR-1 as approved yesterday and drop it from Services › Pending (the user picks). | **user** (the service row) |
| Q16 | Storage of notifications | New collection `notifications` (event log, §6.7). Rows are written by the actions that cause them (from Wave 6 on: new refund request, invite, settlement sent, review in, request in, visit late, conflict, service decision, new-device sign-in) **and** seeded for the 10 drawn rows. No push / real-time. | lead |
| Q17 | «مو أنا» flow | `notifications/not-me` → writes `securityEvents` {kind 'session-ended', device, by}. The session is mock (no real sessions), so "ending" = mark the event row `ended`, outbox «تنبيه أمني» to the admins of the org (Sarah included). Toast session «انقفلت الجلسة · غيّر كلمة المرور الحين». Then stay on the page; the row action becomes disabled «انقفلت» (builder copy). | lead |
| Q18 | Help has only one article body | Seed `helpArticles` (§6.9): the drawn settlement article + **5 more written as builder copy** (no-reply 15 min, check-in with the code, price review, negative review, + one per chip: accept a booking / refund / add a user). Each has the same anatomy: title, meta «{topic} · قراءة {n} دقايق», lead, 3 steps, info note. A topic card opens the **same Sheet** listing that topic's article titles (link rows, as the FAQ rows), and a title opens the article. List all new copy for the user. | **user** (copy check) |
| Q19 | «جولة سريعة» entry missing | Add a page secondary on Help: Outline «جولة سريعة» / "Quick tour" (`video`), left of «كلّم الدعم» (AR: primary rightmost). It starts the "first day" tour. In Wave 6 every tour start = toast tour + a stored intent (`users[].prefs.tours.pending`); Wave 7's engine runs it. | lead |
| Q20 | Which tours show on Help | The 4 drawn rows, filtered by role with `flowRoles` (first day: all; accept booking: admin + receptionist; treatment plan: doctor (+ admin); dispatch: coordinator (+ admin)). The role labels are drawn in the meta line. Wave 7 adds the full 32. | lead |
| Q21 | FAQ = link rows, not an accordion | Follow Figma (link rows → Article sheet). | lead |
| Q22 | Ticket rows have no dates | Store `openedAt`; show it as drawn (no date) for now. Ticket rows are not clickable (as drawn). | lead |
| Q23 | Live chat «ابدأ محادثة» / «اتصل» | Call → `tel:920000123` link (Button asChild). Chat → `notify.info(common.comingSoon)` (nothing designed). | lead |
| Q24 | "Whole facility" notification preferences are not drawn | Same matrix, bound to `org.notificationDefaults`. Only for `notification-prefs` = full (admin). Others see «إشعاراتي» only (the toggle is hidden). A user's own row starts from the facility defaults; locked cells are on and disabled in both. No save button: each switch saves at once (as drawn); no toast drawn → none. | lead |
| Q25 | Quiet hours options | DS Select, 30-min steps 12:00 ص … 11:30 م (AR «11:00 م», EN "11:00 PM"). Rule §7.5. | lead |
| Q26 | «انتسخ الكود» / "Code copied" for a link | Copy the link `https://nabdi.sa/w/taiba` and fix the toast to «انتسخ الرابط» / "Link copied". The description stays «حطه في صفحة الحجز بموقعكم» / "Paste it on your website’s booking page". | **user** (copy) |
| Q27 | Channel card switch vs per-branch switches | The card switch = all branches (off → that channel goes into every branch's `channelsOff`; it shows **on** if any branch has it on). Per-branch cells write that branch. A branch must keep ≥ 1 channel on (Wave 3 rule, error `lastChannel`). The Sharaie «متوقف مؤقتًا في نبضي لين 10 رجب» caption comes from `bookingsStatus` paused + `pausedUntil` (not from `channelsOff`). Same data as Schedule › Rules (D11 Wave 3). | lead |
| Q28 | Org-wide vs branch admins (Turki = Naseem admin, Amal = Sharaie admin) | Org-wide sections need an admin with `branchIds: 'all'`: Facility info, Contract, Bank, Permissions, the facility notification defaults, and channel master switches. A branch admin can edit their branch row, its clinics, users whose branches ⊆ theirs, and their branch's channel cells; the rest is read-only (disabled + tooltip «هذي لمدير النظام بس» / "Only the system admin can change this", builder copy). | **user** |
| Q29 | Which payout goes to the new account | The account is fixed per week when the week **opens**: a change requested during a week never applies to that week's payout. Requested Sun 4 Rajab → the week 4–10 Rajab (paid 11 Rajab) stays on ••4417, as the warning draws. The first week opened after verification pays to the new account. The warning text is computed «تسوية {payday} تنزل في الحساب الحالي…». | lead |
| Q30 | OTP to the owner | `org.ownerUserId = 'u-sarah'` (mobile ••2290, as drawn in Notification settings and the dialog). The code is sent when the dialog opens (outbox `kind: 'bank-otp'`), valid 10 min, 5 tries. Dev only: show it the way `demoCode` does (Wave 2). The drawn code is `482916`. Resend: a link-style Button «أرسل الرمز مرة ثانية» / "Resend code" under the OTP field after 60 s (builder copy, not drawn). | lead |
| Q31 | IBAN validation and the invalid demo IBAN | `SA` + 22 digits, mod-97 = 1. The bank comes from digits 5–6 (10 SNB «البنك الأهلي السعودي», 80 Al Rajhi, 20 Riyad, 45 SAB, 05 Alinma, 15 Albilad, 55 BSF, 30 ANB, 60 Aljazira, 65 SAIB). Use `SA35 1000 0000 1234 5678 9012` in tests and the dev prefill. Same bank and same account as now → error `sameAccount`. | lead |
| Q32 | File inputs (logo, photos, bank letter, support attachment) | No DS uploader exists (§9). Mock only: an Outline Button opens a visually hidden `<input type="file">` (the only way to pick a file); store `{ name, size, type }` in the store, never the bytes. Ask the design chat for an Uploaded-file row component. | lead (+ design chat) |
| Q33 | Hind's invite: «تنتهي بعد 5 أيام» vs the notification date «1 رجب» | `invitedAt 2026-12-10T09:00 (1 Rajab)`, `inviteExpiresAt +7 days = 17 Dec 09:00` → 4.93 days left → `ceil` = **5** ✓. The notification row is the invite reminder dated 1 Rajab ✓. Resend → +7 days from now (toast «صالحة 7 أيام»). | lead |
| Q34 | Facility save bar: sticky? | As drawn: the last card (not sticky). Buttons are disabled until something changes. Fix EN «تراجع» = "Undo" (not "Back"). | lead |
| Q35 | Mine / Whole facility control | Two DS Buttons (`secondary` active / `outline` inactive) with `aria-pressed`, as drawn; no new component. | lead |
| Q36 | Contract «حمّل العقد», «راسله», «اطلب تعديل» | «حمّل العقد» → print view `/[locale]/print/settings/contract` (the Wave 5 D16 pattern), A4: contract fields + commission table + both parties' identity. «اطلب تعديل» → Help Support dialog (prototype 2029:8528) preset topic «الحساب والإعدادات». «راسله» → the same dialog with the description «لعبدالله الشهري · مدير حسابكم» (builder copy). | lead |
| Q37 | Facility «شوف ملفك في نبضي» target | External `https://nabdi.sa/p/taiba` in a new tab (mock, like `reviewLink`). | lead |
| Q38 | Deep links into other modules (notification actions, Help tours) | Builder C links to routes only. The connect step (lead) adds the focus params in the target modules: `/bookings?request=NB-B-4821` (scroll + highlight), `/home-care/visits/NB-HV-4821` (exists), `/reviews?tab=awaiting&review=RV-1047` (opens the composer), `/finance/settlements/2026-12-06` (exists), `/finance/payments?request=RQ-0001`, `/schedule/staff?week=2026-12-13` (conflict alert), `/services/log`, `/settings/users`. | lead |
| Q39 | «كلّم الدعم» across the app (state Errors, Reviews, Article footer) | `/help?support=1` opens the Support dialog. Error states keep linking to `/help` (`states.jsx`); change it to `?support=1`. | lead |
| Q40 | Notification visibility per role / branch | A row shows if `access(role, row.flow) !== 'none'` (booking → `reply-request`; late visit → `track-visit`; review → `reply-review` (doctor: own reviews); settlement → `settlement`; refund → `refund`; conflict → `schedule-conflict`; service → `edit-service`; sign-in → only the user it is about; invite → `users-permissions`; news → all). It also needs the branch in scope and the module not hidden. The badge counts those rows unread for **this user**. | lead |
| Q41 | Read state | Per user: `readBy: [userIds]`. Opening a row or its action marks it read. «علّم الكل مقروء» marks the visible rows (any tab) → toast with the count. The Unread tab with nothing left shows the drawn Empty. | lead |
| Q42 | Day groups | Relative to the demo clock in Riyadh: Today = 13 Dec («اليوم · 4 رجب»), Yesterday = 12 Dec («أمس · 3 رجب»), else «قبل كذا». The time line: < 60 min «قبل {n} دقايق / دقيقة»; < 6 h today «قبل {n} ساعة»; else the clock time «8:05 ص»; Earlier = the Hijri date «1 رجب». It ends with « · {source}» (the branch for bookings, else the module name). | lead |
| Q43 | Quiet hours vs locked SMS | During quiet hours no SMS / WhatsApp is sent **except** the locked events (new Nabdi booking, new-device sign-in). Portal and Email are always sent. | lead |
| Q44 | Users need a mobile | Add `mobile` to users (Sarah `0551232290`, others filled). It is shown masked only («05•• ••• 2290»); repo `SECRET_BY_COLLECTION.users = ['mobile']` (like practitioners). | lead |
| Q45 | Payment-method switches | Store on `org.paymentMethods` (exists). At least one online method must stay on (error `lastMethod`). Bank transfer is locked (disabled with its hint). «الأكثر استخدامًا · 61% من المدفوعات» = `org.paymentStats.madaPct` (stored Nabdi analytics, like `reviewStats`), not computed. No toast drawn → none. | lead |
| Q46 | Channel 30-day numbers (1,912 / 890 / 495) vs the bookings seed (212 rows) | Stored Nabdi analytics (`org.channels.*.bookings30d`, exists), as the Dashboard 58/27/15. Not computed. | lead |
| Q47 | Edit facility «نوع المنشأة» options | Not drawn. Builder copy: مستشفى عام / General hospital · مستشفى تخصصي / Specialist hospital · مجمع طبي / Medical complex · عيادة / Clinic · مركز رعاية منزلية / Home care centre. A type change goes to Nabdi review? → No (not drawn); saved at once. | lead |

### 0.4 Copy defects to fix in code (list them in the wave report)
- **Permissions (AR):** button order (Q6) and legend order.
- **EN Settings Error:** the primary must come last.
- **AR Loading:** build the skeleton from the Facility layout.
- **Facility:**
  - EN "Back" → "Undo".
  - EN About "Arabic" → "In Arabic" (the label pair is «بالعربي / بالإنجليزي»).
  - The EN About Arabic field gets the Arabic text.
- **Branch sheet:** EN "Shows to patients after Nabdi checks the licence" → "Shown to patients after Nabdi checks the licence".
- **Menus and toasts:**
  - Menu User «أوقف الدخول» kept as drawn (the alert button uses the same words).
  - Hide uses `eye-slash`.
  - «انتسخ الكود» → «انتسخ الرابط» (Q26).
  - Apple Pay icon `card`.
- **Users:** the pager arrows point outward (DS pager).
- **Help:**
  - EN topic icon at the start.
  - Channel buttons pinned to the bottom (equal heights).
  - «11:59 م» uses a no-break space.
- **Mirroring:** the AR notification matrix / channels table / bank-letter row / embed box are mirrored by `dir`, not copied.
- **Settings nav:** «الإشعارات» is linked.
- **Notifications:** the AR amounts keep their LRM (or `<bdi>`).

---

## 1. Frame index, routes and roles

### 1.1 Settings (page 2002:4). The nav card is on every section (1440); at 768 the «القسم» Select (Menu Sections 2030:8652 / EN 2031:29180)
| Section | Route (exists) | AR 1440 / AR 768 | EN 1440 / EN 768 | Content AR / EN | Section head actions |
|---|---|---|---|---|---|
| Facility info | `/settings` | 2019:55 / 2019:925 | 2031:8469 / 2031:9596 | 2019:508 / 2031:8472 | none (save bar card at the end) |
| Branches | `/settings/branches` | 2020:1004 / 2020:1532 | 2031:10398 / 2031:11104 | 2020:1253 / 2031:10401 | Primary sm «أضف فرع» (`add`) |
| Clinics & specialties | `/settings/clinics` | 2020:1902 / 2020:2483 | 2031:11630 / 2031:12427 | 2020:2151 / 2031:11633 | Primary sm «أضف عيادة» (`add`) |
| Users & permissions | `/settings/users` | 2023:2083 / 2023:2978 | 2031:13031 / 2031:14031 | 2023:2332 / 2031:13034 | Outline sm «الصلاحيات» (`shield-tick`; code has `shield` → fix) + Primary sm «ادعُ مستخدم» (`user-add`) |
| Permissions (sub-page; crumb «… › الصلاحيات») | `/settings/users/permissions` | 2023:3663 / 2023:4425 | 2031:14833 / 2031:15835 | 2023:3912 / 2031:14836 | Outline sm «رجّع الافتراضي» (`refresh`) + Primary sm «احفظ» (`tick-circle`) |
| Contract & commission | `/settings/contract` | 2024:3482 / 2024:4000 | 2031:16680 / 2031:17379 | 2024:3731 / 2031:16683 | Outline sm «حمّل العقد» (`document-download`) (code: a primary → **change to Outline**) |
| Bank & collection | `/settings/bank` | 2024:4369 / 2024:4839 | 2031:17922 / 2031:18645 | 2024:4618 / 2031:17925 | none |
| Notification settings | `/settings/notifications` | 2025:4511 / 2025:5195 | 2031:19212 / 2031:20079 | 2025:4760 / 2031:19215 | toggle «إشعاراتي» / «للمنشأة كلها» (Q24, Q35) |
| Booking channels | `/settings/channels` | 2025:5723 / 2025:6212 | 2031:20786 / 2031:21518 | 2025:5972 / 2031:20789 | none |
| States | Loading 2029:9924 · Error 2029:10842 | | Loading 2031:26257 · Error 2031:27557 | 2029:10173 · 2029:11091 / 2031:26260 · 2031:27560 | nav stays visible |

The Notification settings head has **no description in `messages/<l>/settings.json`** today. Add «وش يوصلك وعلى أي قناة» / "What reaches you, and where".

| Overlay | AR | EN | Opened from |
|---|---|---|---|
| Sheet · Branch | 2029:7524 | 2031:28171 | «أضف فرع»; Branches row click; Menu Branch «عدّل الفرع» (edit mode Q8) |
| Sheet · Clinic | 2029:7838 | 2031:28299 | «أضف عيادة»; Menu Clinic «عدّل العيادة» |
| Sheet · Invite | 2029:8001 | 2031:28384 | «ادعُ مستخدم»; Menu User «عدّل الدور والفروع» |
| Dialog · Change bank | 2029:8317 | 2031:28500 | Bank «غيّر الحساب» |
| Menu · User | 2029:9030 | 2031:28732 | Users row ⋯ |
| Menu · Branch | 2029:9179 | 2031:28790 | Branches row ⋯ |
| Menu · Clinic | 2029:9317 | 2031:28836 | Clinics row ⋯ |
| Menu · Sections (tablet) | 2030:8652 | 2031:29180 | 768 «القسم» Select (code: `SectionNav` Select, exists) |
| Alert · Pause user | 2029:9456 | 2031:28882 | Menu User «أوقف الدخول» |

### 1.2 Notifications + Help (page 2002:4)
| Screen | Route | AR 1440 / AR 768 | EN 1440 / EN 768 | Content AR / EN |
|---|---|---|---|---|
| Notifications · All | `/notifications` | 2026:5575 / 2026:6204 | 2031:22097 / 2031:22899 | 2026:5824 / 2031:22100 |
| Notifications · Unread | `/notifications?tab=unread` | 2026:6667 / 2026:7120 | 2031:23523 / 2031:24206 | 2026:6916 / 2031:23526 (not read) |
| Notifications · Empty (Unread, 1440) | same | 2029:10414 | 2031:26946 | 2029:10663 / 2031:26949 |
| Help · Center | `/help` (+ `?support=1`, Q39) | 2027:6668 / 2027:7307 | 2031:24751 / 2031:25574 | 2027:6917 / 2031:24754 |

| Overlay | AR | EN | Opened from |
|---|---|---|---|
| Alert · Not me | 2029:9512 | 2031:28910 | Notifications row «مو أنا» |
| Dialog · Support | 2029:8528 | 2031:28587 | Help «كلّم الدعم», «افتح تذكرة»; Article «كلّم الدعم»; Contract «اطلب تعديل» / «راسله» (Q36); Settings Error «كلّم الدعم» |
| Sheet · Article | 2029:8681 | 2031:28660 | Help chips, topic cards (topic list, Q18), FAQ rows |

All overlay and toast frames on this page are named «Settings · … » (a naming leftover, not a Settings feature).

**Toasts (AR / EN):**
- saved 2029:9628 / 2031:28934
- branch 2029:9650 / 2031:28961
- clinic 2029:9672 / 2031:28977
- invite 2029:9694 / 2031:28993
- resent 2029:9722 / 2031:29009
- perms 2029:9744 / 2031:29036
- bank 2029:9766 / 2031:29052
- allread 2029:9788 / 2031:29068
- ticket 2029:9810 / 2031:29084
- copied 2029:9832 / 2031:29100
- paused 2029:9854 / 2031:29116
- session 2029:9876 / 2031:29132
- tour 2029:9898 / 2031:29148
- feedback 2029:9920 / 2031:29164

### 1.3 Page tops in code (`routes.js`, `sections.js`) vs Figma: what must change
| Route | Now | Figma | Change |
|---|---|---|---|
| `/settings/*` | no tabs row; Section head in content (title + description + actions) | same | ✔ |
| `/settings/users` | secondary «الصلاحيات» icon `shield` | `shield-tick` | icon |
| `/settings/contract` | primary «حمّل العقد» `flow: contract-bank need any` | **Outline sm** with `document-download` | make it the `secondary` slot (or `export`) |
| `/settings/users/permissions` | secondary reset + primary save | same, plus icons `refresh` / `tick-circle` | add icons |
| `/settings/notifications` | no description, no actions | description + scope toggle | head description key + toggle (not a PageActions button pair: rendered by builder B in the head's action slot) |
| `/notifications` | secondary «إعدادات الإشعارات» `setting` + primary «علّم الكل مقروء» `tick-circle` | secondary icon **`setting-2`**; 768 primary only (round icon) | icon; the primary needs an onClick (builder C) → page-level client action. The Empty state hides the primary. |
| `/help` | primary «كلّم الدعم» `headphone` | same | add secondary «جولة سريعة» (Q19); the primary opens the Support dialog |
| Tabs | Notifications `query: true`, unread `count: 'notifications'` | «غير المقروءة · 5» | ✔ (the count needs Q40) |

Breadcrumbs:
- Settings: «الرئيسية › بيانات المنشأة» / "Home › Settings" (the section name is not a crumb). Permissions adds «› الصلاحيات» / "› Permissions", with the middle crumb linked to `/settings`.
- «الرئيسية › الإشعارات» / "Home › Notifications" · «الرئيسية › المساعدة» / "Home › Help".
- 768 crumbs don't collapse (2–3 levels).

### 1.4 Roles (flows 28–32, `roles.js`, `sections.js`) — what each role sees
| Role | Settings sections (nav) | Write | Notifications page | Help |
|---|---|---|---|---|
| admin (all branches, Sarah) | all 8 + Permissions | everything (`facility`, `users-permissions`, `contract-bank`, `booking-channels`, `notification-prefs` full) | all rows in scope | all; 4 tours |
| admin (one branch: Turki, Amal) | all 8 | branch-scoped only (Q28) | rows for their branch | all |
| accountant | Facility, Branches, Clinics, Contract (read), Bank (read), Notifications (own) | own notification prefs only; Bank «غيّر الحساب» / method switches disabled + tooltip | settlement, refund, news, own security | first-day tour only |
| receptionist / doctor / coordinator / field | Facility, Branches, Clinics, Notifications (own) | own notification prefs only | rows whose flow they hold (Q40) | tours by role (Q20) |

- Read-only sections render the same page with every control disabled and a tooltip, not hidden: «هذي لمدير النظام بس» / "Only the system admin can change this" (builder copy). This follows brief §6g "role-only actions are disabled, with a tooltip".
- Facility / Branches / Clinics for non-admins: buttons «أضف فرع» / «أضف عيادة» / ⋯ / switches are disabled the same way (`routes.js` flow `facility` already disables the head primary).

---

## 2–5. Screens, overlays, toasts and states, word for word

The three read passes are merged below without edits, so the copy stays exactly as read (pass headers kept).
- **Pass A**: the Settings nav, Facility, Branches, Clinics, Users, Permissions, Settings Loading / Error, plus its overlays + toasts file (Sheets Branch / Clinic / Invite, Menus User / Branch / Clinic / Sections, Alert Pause user, toasts saved / branch / clinic / invite / resent / perms / paused).
- **Pass B**: Contract, Bank, Notification settings, Booking channels, Dialog Change bank, toasts bank / copied.
- **Pass C**: Notifications All / Unread / Empty, Help, Dialog Support, Sheet Article, Alert Not me, toasts allread / resent / session / ticket / tour / feedback.

**Key namespace (final, part files per builder, §8):**
| Pass section | Part file (builder) → key prefix |
|---|---|
| Facility, Branches, Clinics, Users, Permissions, Sheets Branch / Clinic / Invite, Menus, Alert Pause user, toasts saved / branch / clinic / invite / resent / perms / paused | `settings/org.json` (A: facility, branches, clinics) + `settings/team.json` (A: users, permissions) → `settings.facility.*`, `settings.branches.*`, `settings.clinics.*`, `settings.users.*`, `settings.permissions.*`, `settings.sheets.{branch,clinic,invite}.*`, `settings.menus.{user,branch,clinic}.*`, `settings.alerts.pauseUser.*`, `settings.toasts.*` |
| Contract, Bank, Notification settings, Channels, Dialog Change bank, toasts bank / copied | `settings/money.json` + `settings/prefs.json` (B) → `settings.contract.*`, `settings.bank.*`, `settings.prefs.*`, `settings.channels.*`, `settings.dialogs.changeBank.*`, `settings.toasts.{bank,copied}` |
| Notifications page, Empty, Alert Not me, toasts allread / session | `notifications/list.json` (C) → `notifications.rows.*`, `notifications.day.*`, `notifications.notMe.*`, `notifications.toasts.*` |
| Help, Dialog Support, Sheet Article, toasts ticket / tour / feedback | `help/center.json` (C) → `help.search.*`, `help.topics.*`, `help.tours.*`, `help.faq.*`, `help.contact.*`, `help.tickets.*`, `help.support.*`, `help.article.*`, `help.toasts.*` |
| Shared (lead, base files) | `settings.json` exists (`sections`, `heads`, `actions`, `crumbs`, `error`). Add `heads.notifications.description`, `roles.*` (the gendered user labels come from `ROLE_LABELS` + `user.title`), `readOnlyTip`, `errors.*`. `notifications.json`: `kinds.*`, `errors.*`. `help.json`: `actions.quickTour`, `topics.*` (shared with the Support dialog's topic Select), `errors.*` |

- The "proposed key" column in each pass is **relative**. Map it with the table above.
- Toasts are `notify.success` / `notify.info` as drawn.
- Copy with names or numbers becomes ICU (`{name}`, `{branch}`, `{clinic}`, `{count}`, `{id}`, `{payday}`).
- Gendered AR (Pause user «ما يقدر… مواعيده», «يفعّل», role labels «مديرة / ممارسة») uses ICU `select` on the user's `sex` (Wave 4 D14 pattern).

# Pass A · Settings: Facility info, Branches, Clinics & specialties, Users & permissions, Permissions + overlays + Settings Loading / Error

Figma file C `WgW8TmYfbGcn6XhGnMy2Ux`, page `2002:4`. Read-only (no use_figma). Screenshots in `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map6\figma\`.

What was read: see "Read log" at the end.

---

### Settings side nav card (shared by every Settings section at 1440)

Card (white, border, radius-xl 14, p-8, w 248, gap 2) on the **start** side of the page body: right in AR, left in EN. Content column is flex-1 next to it (gap 24).
Items are rows (px-12 py-10, radius 8, icon 18 + Label sm 14 Medium). Active item: bg `accent` (#f6f2fc) + text `primary`. Inactive: text `foreground`.

| # | proposed key | AR | EN | Icon (Iconsax) | Prototype target (from AR Facility) |
|---|---|---|---|---|---|
| 1 | settings.nav.facility | معلومات المنشأة | Facility info | hospital | (self) |
| 2 | settings.nav.branches | الفروع | Branches | location | NAVIGATE 2020:1004 Branches |
| 3 | settings.nav.clinics | العيادات والتخصصات | Clinics & specialties | health | NAVIGATE 2020:1902 Clinics |
| 4 | settings.nav.users | المستخدمون والصلاحيات | Users & permissions | setting-2 | NAVIGATE 2023:2083 Users |
| 5 | settings.nav.contract | العقد والعمولة | Contract & commission | document-text | NAVIGATE 2024:3482 |
| 6 | settings.nav.bank | الحساب البنكي والتحصيل | Bank & collection | wallet-money | NAVIGATE 2024:4369 |
| 7 | settings.nav.notifications | الإشعارات | Notifications | notification | **no link drawn** (node is a plain frame, not wired) |
| 8 | settings.nav.channels | قنوات الحجز | Booking channels | calendar-1 | NAVIGATE 2025:5723 |

- **768**: the nav card is gone. In its place, at the top of the content: a Field «القسم» / "Section" with a full-width **Select** showing the current section («معلومات المنشأة» / "Facility info"). Section menu overlay = "Menu Sections (tablet)" (see Overlays).
- Shell breadcrumb (768 screenshots): AR «الرئيسية › بيانات المنشأة»; EN "Home › Settings". Sidebar «الإعدادات» gear is active in the rail.

| proposed key | AR | EN |
|---|---|---|
| settings.section.label (768) | القسم | Section |
| crumb.home | الرئيسية | Home |
| crumb.settings | بيانات المنشأة | Settings |

INCONSISTENT: the crumb for the Settings area is «بيانات المنشأة» in AR but "Settings" in EN (AR would be «الإعدادات»). «بيانات المنشأة» (facility data) also differs from the nav item «معلومات المنشأة» (facility info). Confirm which word the sidebar uses.
INCONSISTENT: the Users & permissions nav icon **instance name** is `setting-2` in the Facility / Branches / Clinics frames and `profile-2-user` in the Users / Permissions / Loading / Error frames. The Loading/Error `profile-2-user` instance uses the same SVG asset as `setting-2`, and every screenshot shows a two-people glyph, so the glyph is effectively the same; use Iconsax `profile-2-user` in code. Notifications nav item is not wired in the prototype (plain frame) in every frame.

---

### Facility info (AR 2019:55 / AR 768 2019:925 / EN 2031:8469 / EN 768 2031:9596)

**Layout**
- 1440: Settings body = nav card (start side) + content column (flex-1, gap 16).
  - **Section head**: title (Heading 4, 20 SemiBold) + description (Body sm muted). **No actions** in the head for this section.
  - **Nabdi profile card**: Logo tile 64 (primary bg, white letter «ط» / "T", radius-xl) · Profile text (name Title 18, sub-line, rating row: 5 star-1 icons 14 + "4.6 · 1,284" caption + Badge Soft Success «موثّق من نبضي») · Outline sm (h32) button "View your Nabdi profile" with `eye` icon at the far end (left in AR, right in EN).
  - **Basic info card** (title Title 18): 3 field pairs (2 columns, gap 12): Name AR | Name EN; Facility type (Select) | MOH licence (Input **Disabled** + helper); Commercial registration | VAT number (+ helper). In AR the Arabic-name field is on the right; in EN "Name in Arabic" is on the left (first).
  - **Logo card**: Logo tile 72 + text block (label, caption, Outline sm "Change logo" with `export` icon [upload]) · photo strip: 4 photo tiles (muted, h80, `gallery` icon placeholder) + dashed "Add photo" tile (w100, `add` icon + primary caption). Add tile is at the start (right in AR, left in EN).
  - **Contact card**: Unified number | Email; Website | Main address; Info note (Alert-like box, `info-circle` icon, Label sm text).
  - **About card**: two Textareas (h96): Arabic, English.
  - **Save bar**: a normal Card at the very end of the content (NOT drawn as sticky/fixed; it is just the last card in the flow). Row: "last edited" caption at start + actions at end (left in AR, right in EN).
- 768: rail sidebar (64); Section Select replaces nav card; cards full width; field pairs stay 2 columns; photo strip shows **3 photo tiles + Add** (1440 shows 4 + Add); everything else same copy.

**DS components seen**
- Card · Input (Filled, Disabled) · Select (trigger) · Textarea · Badge Soft Success · Button Primary default with icon (Save, `tick-circle`), Button Outline default (Undo), Button Outline sm with icon (View profile `eye`, Change logo `export`) · Alert/info note (bordered, `info-circle`) · Logo tile (custom: no DS component; same tile as the shell's hospital tile) · Star rating (code: `portal/rating.jsx`) · Field (label + control + helper → `ui/field.jsx`) · photo tile / add-photo dropzone (**missing from DS**: no uploader / image-tile component) · Section nav (code: `portal/section-nav.jsx`) · 768 Section Select (`nabdi/responsive-select.jsx`).

**Icons**: hospital, location, health, setting-2, document-text, wallet-money, notification, calendar-1 (nav) · star-1 ×5 · eye (View profile) · export (Change logo, used as upload) · gallery (photo placeholders) · add (Add photo) · info-circle (contact note) · tick-circle (Save).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| facility.title | معلومات المنشأة | Facility info |
| facility.desc | اللي تكتبونه هنا يطلع للمرضى في ملفكم بنبضي | What you enter here shows to patients on your Nabdi profile |
| facility.profile.name | مستشفى طيبة | Taiba Hospital |
| facility.profile.logoLetter | ط | T |
| facility.profile.sub | مستشفى عام · 3 فروع · 27 عيادة | General hospital · 3 branches · 27 clinics |
| facility.profile.verified | موثّق من نبضي | Verified by Nabdi |
| facility.profile.rating | 4.6 · 1,284 تقييم | 4.6 · 1,284 reviews |
| facility.profile.view | شوف ملفك في نبضي | View your Nabdi profile |
| facility.basic.title | البيانات الأساسية | Basic details |
| facility.basic.nameAr | الاسم بالعربي | Name in Arabic |
| facility.basic.nameAr.value | مستشفى طيبة | مستشفى طيبة |
| facility.basic.nameEn | الاسم بالإنجليزي | Name in English |
| facility.basic.nameEn.value | Taiba Hospital | Taiba Hospital |
| facility.basic.type | نوع المنشأة | Facility type |
| facility.basic.type.value | مستشفى عام | General hospital |
| facility.basic.moh | ترخيص وزارة الصحة | MOH licence |
| facility.basic.moh.value | 1448-RYD-20417 | 1448-RYD-20417 |
| facility.basic.moh.help | يتغير عن طريق دعم نبضي | Changed through Nabdi support |
| facility.basic.cr | السجل التجاري | Commercial registration |
| facility.basic.cr.value | 1010458821 | 1010458821 |
| facility.basic.vat | الرقم الضريبي | VAT number |
| facility.basic.vat.value | 300458821700003 | 300458821700003 |
| facility.basic.vat.help | يطلع في فواتير المرضى | Printed on patient invoices |
| facility.logo.title | الشعار والصور | Logo and photos |
| facility.logo.label | شعار المستشفى | Hospital logo |
| facility.logo.help | صورة مربعة PNG أو SVG، أقل من 2 ميجا. تطلع في ملفكم وفي الفواتير المطبوعة. | Square PNG or SVG under 2 MB. Shown on your profile and printed invoices. |
| facility.logo.change | غيّر الشعار | Change logo |
| facility.photos.add | أضف صورة | Add photo |
| facility.contact.title | التواصل والعنوان | Contact and address |
| facility.contact.unified | الرقم الموحد | Unified number |
| facility.contact.unified.value | 920012345 | 920012345 |
| facility.contact.email | البريد | Email |
| facility.contact.email.value | care@taiba.sa | care@taiba.sa |
| facility.contact.website | الموقع الإلكتروني | Website |
| facility.contact.website.value | taiba.sa | taiba.sa |
| facility.contact.address | العنوان الرئيسي | Main address |
| facility.contact.address.value | الرياض، حي العزيزية، طريق ديراب | Riyadh, Al Aziziyah, Dirab Rd |
| facility.contact.note | أرقام موظفيكم ما تطلع للمرضى. المرضى يتواصلون معكم عن طريق نبضي أو الرقم الموحد. | Staff numbers never show to patients. Patients reach you through Nabdi or the unified number. |
| facility.about.title | نبذة عنكم | About you |
| facility.about.ar | بالعربي | Arabic |
| facility.about.ar.value | مستشفى طيبة يخدم الرياض من 1427، فيه 27 عيادة وزيارات منزلية في أحياء الجنوب والغرب. | Taiba Hospital has served Riyadh since 2006, with 27 clinics and home visits across the south and west. (**defect**, see below) |
| facility.about.en | بالإنجليزي | In English |
| facility.about.en.value | Taiba Hospital has served Riyadh since 2006, with 27 clinics and home visits across the south and west. | Taiba Hospital has served Riyadh since 2006, with 27 clinics and home visits across the south and west. |
| facility.save.lastEdited | آخر تعديل: سارة العتيبي · 2 رجب | Last edited by Sarah Al-Otaibi · 2 Rajab |
| facility.save.undo | تراجع | Back |
| facility.save.save | احفظ التغييرات | Save changes |

**Numbers shown**: 3 branches, 27 clinics (profile sub-line; also "27 clinics" in About text); rating 4.6 from 1,284 reviews; MOH licence 1448-RYD-20417; CR 1010458821; VAT 300458821700003; unified 920012345; founded 1427 AH / 2006; last edit 2 Rajab; 4 photos drawn (3 at 768).

**Actions**
- Save changes → OPEN_OVERLAY 2029:9628 (Toast saved) [prototype].
- Undo/Back (Outline) → discard edits (inferred; not wired).
- View your Nabdi profile → opens the public Nabdi profile (inferred; not wired; probably new tab).
- Change logo → file picker (inferred). Add photo → file picker (inferred). Photo tiles: no remove/reorder affordance drawn.
- Facility type Select → options list not drawn.
- Nav items → see nav table.

**Button order**
- Save bar AR: (left→right) «تراجع» Outline, «احفظ التغييرات» Primary → primary is rightmost in the group (correct RTL rule); group sits on the left, caption on the right.
- Save bar EN: "Back" Outline, then "Save changes" Primary on the right; caption on the left.

**INCONSISTENT / UNSURE**
- EN frame: the **Arabic About textarea holds the English text** (should be «مستشفى طيبة يخدم الرياض من 1427…» as in AR). Also the EN Name in Arabic value stays Arabic (correct).
- Labels not parallel in EN: "Arabic" vs "In English" (AR: «بالعربي» / «بالإنجليزي»). Suggest "In Arabic".
- Undo button: AR «تراجع» (= Undo/discard) vs EN "Back". "Back" reads as navigation; suggest "Undo" / "Discard changes".
- Save bar is not sticky in the design (brief calls it "sticky save bar"); it is the last card in the flow. Decide in code.
- Photo count 4 at 1440 vs 3 at 768 (likely just fewer tiles fit; data should be same).
- About AR says "من 1427" and EN "since 2006": 1427 AH ≈ 2006 CE, consistent.
- No required markers, no validation text drawn anywhere on this form.

---

### Branches (AR 2020:1004 / AR 768 2020:1532 / EN 2031:10398 / EN 768 2031:11104)

**Layout**
- 1440: nav card (Branches active) + content.
  - **Section head**: title + description at start; **Section actions** at end (left in AR, right in EN): one **Primary sm (h32)** button with `add` icon «أضف فرع» / "Add a branch".
  - **Branches table** (Card, radius-xl, overflow clip, shadow-sm): head row on `muted`, then 3 rows (each row is a whole clickable button, border-top). Columns (start→end): Branch (flex-1: name Label 16 + optional Badge Soft Primary «الرئيسي»/"Main" + address caption) · Phone (w120) · Clinics (w72) · Modules (w170) · Status (w200, Badge Soft) · Menu (w36, Icon Button Outline 32 `more`).
    - In AR the «الرئيسي» badge sits before the name visually on its left (after the name in reading order); in EN "Main" sits after the name. Both: badge follows the name.
  - **No pager/footer** on the table (3 rows only).
  - **Branch note**: Alert **Info** tone (info-soft bg + info border, `info-circle`), full width under the table.
- 768: Section Select «الفروع» / "Branches" on top; head stays one row (Add button at end). Table keeps **Branch · Clinics · Status · menu** only: **Phone and Modules columns are dropped**. In AR the status badge sits right next to the `more` button; in EN Status is a normal start-aligned column. Note wraps to 2 lines. No other copy changes.

**Per-branch module switches**: NOT drawn on the page; the Modules column is plain text. (Module switches live in the Branch sheet; see passA-overlays.md.)

**DS components seen**: Button Primary sm + icon · Card/Table (`ui/table.jsx` or `nabdi/data-table.jsx`) · Badge Soft Primary / Success / Warning (`ui/badge.jsx`, or `portal/status-badge.jsx`) · Icon Button Outline 32 `more` (row menu → `ui/dropdown-menu.jsx`) · Alert Info (`ui/alert.jsx`) · Section nav.

**Icons**: add (Add branch) · more (row menu) · info-circle (note) · nav icons.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| branches.title | الفروع | Branches |
| branches.desc | 3 فروع · كل فرع له ساعاته وعياداته ووحداته | 3 branches · each with its own hours, clinics and modules |
| branches.add | أضف فرع | Add a branch |
| branches.col.branch | الفرع | Branch |
| branches.col.phone | الهاتف | Phone |
| branches.col.clinics | العيادات | Clinics |
| branches.col.modules | الوحدات | Modules |
| branches.col.status | الحالة | Status |
| branches.badge.main | الرئيسي | Main |
| branches.row1.name | فرع العزيزية | Al Aziziyah branch |
| branches.row1.address | الرياض، حي العزيزية، طريق ديراب | Riyadh, Al Aziziyah, Dirab Rd |
| branches.row1.phone | 011 456 2200 | 011 456 2200 |
| branches.row1.clinics | 12 | 12 |
| branches.modules.all | كل الوحدات | All modules |
| branches.status.accepting | تستقبل حجوزات | Accepting bookings |
| branches.row2.name | فرع النسيم | Al Naseem branch |
| branches.row2.address | الرياض، حي النسيم، شارع حسان بن ثابت | Riyadh, Al Naseem, Hassan bin Thabit St |
| branches.row2.phone | 011 456 2300 | 011 456 2300 |
| branches.row2.clinics | 9 | 9 |
| branches.modules.noHomeCare | بدون الرعاية المنزلية | No home care |
| branches.row3.name | فرع الشرائع | Al Sharaie branch |
| branches.row3.address | مكة، حي الشرائع، طريق الشرائع | Makkah, Al Sharaie, Al Sharaie Rd |
| branches.row3.phone | 012 530 7700 | 012 530 7700 |
| branches.row3.clinics | 6 | 6 |
| branches.modules.clinicsOnly | العيادات فقط | Clinics only |
| branches.status.paused | متوقف مؤقتًا · يرجع 10 رجب | Paused · back 10 Rajab |
| branches.note | تقدر تخفي وحدة عن فرع (مثل الرعاية المنزلية في النسيم) والباقي يشتغل عادي. ساعات كل فرع تنضبط من «الجدول والتوفر». | You can turn a module off for a branch (like home care in Al Naseem) and the rest keeps working. Each branch’s hours are set in Schedule & availability. |

**Numbers shown**: 3 branches (desc); clinics per branch 12 + 9 + 6 = **27** (matches Facility "27 clinics"); phones 011 456 2200 / 011 456 2300 / 012 530 7700; Sharaie paused until 10 Rajab.

**Actions** (prototype, AR)
- «أضف فرع» → OPEN_OVERLAY 2029:7524 (Sheet Branch).
- Each row click (Aziziyah / Naseem / Sharaie) → OPEN_OVERLAY 2029:7524 (same Add sheet; edit mode not drawn).
- Each row `more` button → OPEN_OVERLAY 2029:9179 (Menu Branch).
- Nav: Facility → 2019:55; Clinics → 2020:1902; Users → 2023:2083; Contract → 2024:3482; Bank → 2024:4369; Channels → 2025:5723.

**Button order**: single action, sits at the section-head end (left in AR, right in EN).

**INCONSISTENT / UNSURE**
- Status badge alignment: AR Status column content is `items-end` (badge pushed to the far/left edge of its 200 column, next to the menu), EN is `items-start` (badge at the left of the column, away from the menu). So the badge sits at the column's left edge in both languages. In AR this is the column's end, in EN its start. Pick one (start) in code.
- AR desc says «وحداته» (modules) and the note mentions «الجدول والتوفر» in guillemets; EN uses plain "Schedule & availability" without quotes. Fine, but the AR uses «» around a nav name while EN does not.
- Row click and Edit both open the Add sheet (no edit state drawn).
- «متوقف مؤقتًا» is masculine while «تستقبل حجوزات» is feminine (branch = فرع, masculine). «تستقبل» should arguably be «يستقبل حجوزات» for a فرع; the shell toggle uses «تستقبل حجوزات» for the facility. Flag for the user.
- Paused branch shows no Resume action on the page; only via row menu (see overlays).

---

### Clinics & specialties (AR 2020:1902 / AR 768 2020:2483 / EN 2031:11630 / EN 768 2031:12427)

**Layout**
- 1440: nav card (Clinics active) + content.
  - **Section head**: title + desc; action Primary sm + `add` «أضف عيادة» / "Add a clinic" at end.
  - **Filters row** (2 Selects, each flex-1, h36): Branch Select first (start: right in AR, left in EN) «فرع العزيزية · 12 عيادة» / "Al Aziziyah branch · 12 clinics"; Status Select second «كل الحالات» / "All statuses". No search field.
  - **Clinics table** (Card): columns (start→end) Clinic (flex-1: name Label 16 + doctors caption) · Nabdi specialty (w190, muted text) · Doctors (w72) · Services (w72) · On Nabdi (w110, **Switch sm**) · Menu (w36, Icon Button Outline 32 `more`). Rows are NOT clickable (plain frames; only the menu button is wired).
  - **Table foot** (outside the card): count caption at start «8 من 12 عيادة» / "8 of 12 clinics" + Outline sm button «اعرض الكل» / "Show all" at end. No numbered pager.
  - **Clinic note**: Alert Info (`info-circle`).
- 768: Section Select «العيادات والتخصصات» / "Clinics & specialties"; filters stay 2-up; table keeps **Clinic · Services · On Nabdi · menu**; **Nabdi specialty and Doctors columns dropped**. In AR the switch sits right after the Services number; in EN the switch is pushed to the end next to the menu, so the "On Nabdi" header no longer sits above the switches (misaligned). Foot and note unchanged.

**DS components seen**: Button Primary sm + icon, Outline sm · Select ×2 (filters → `ui/select.jsx` / `nabdi/responsive-select.jsx`; could also be `nabdi/filter-bar.jsx`) · Table · Switch sm (checked / unchecked) (`ui/switch.jsx`) · Icon Button Outline `more` → `ui/dropdown-menu.jsx` · Alert Info · Section nav.

**Icons**: add · more · info-circle · arrow-down-2 (Select chevrons) · nav icons.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| clinics.title | العيادات والتخصصات | Clinics & specialties |
| clinics.desc | 27 عيادة في 3 فروع · الأسماء من قائمة تخصصات نبضي | 27 clinics in 3 branches · names from the Nabdi specialty list |
| clinics.add | أضف عيادة | Add a clinic |
| clinics.filter.branch.value | فرع العزيزية · 12 عيادة | Al Aziziyah branch · 12 clinics |
| clinics.filter.status.all | كل الحالات | All statuses |
| clinics.col.clinic | العيادة | Clinic |
| clinics.col.specialty | تخصص نبضي | Nabdi specialty |
| clinics.col.doctors | الأطباء | Doctors |
| clinics.col.services | الخدمات | Services |
| clinics.col.onNabdi | تطلع في نبضي | On Nabdi |
| clinics.row1.name | عيادة الباطنة العامة | General Internal Medicine Clinic |
| clinics.row1.doctors | د. ماجد العتيبي وطبيبين | Dr. Majed Al-Otaibi + 2 |
| clinics.row1.specialty | الباطنة | Internal Medicine |
| clinics.row2.name | عيادة العظام والمفاصل | Bone & Joint Clinic |
| clinics.row2.doctors | د. خالد المطيري وطبيب | Dr. Khalid Al-Mutairi + 1 |
| clinics.row2.specialty | جراحة العظام | Orthopedics |
| clinics.row3.name | عيادة الأسنان | Dental Clinic |
| clinics.row3.doctors | د. نوف الشهري و3 أطباء | Dr. Nouf Al-Shehri + 3 |
| clinics.row3.specialty | طب الأسنان | Dentistry |
| clinics.row4.name | عيادة الجلدية | Skin Clinic |
| clinics.row4.doctors | د. ريم الزهراني | Dr. Rim Al-Zahrani |
| clinics.row4.specialty | الجلدية | Dermatology |
| clinics.row5.name | عيادة الأطفال | Children’s Clinic |
| clinics.row5.doctors | د. فيصل العمري وطبيب | Dr. Faisal Al-Omari + 1 |
| clinics.row5.specialty | طب الأطفال | Pediatrics |
| clinics.row6.name | عيادة النساء والولادة | Women’s Health Clinic |
| clinics.row6.doctors | د. هيفاء الدوسري وطبيبة | Dr. Haifa Al-Dossari + 1 |
| clinics.row6.specialty | النساء والولادة | Obstetrics & Gynecology |
| clinics.row7.name | وحدة العلاج الطبيعي | Physiotherapy Unit |
| clinics.row7.doctors | أخصائيين اثنين | 2 therapists |
| clinics.row7.specialty | العلاج الطبيعي | Physiotherapy |
| clinics.row8.name | قسم الأشعة | Radiology Department |
| clinics.row8.doctors | بالتحويل من الأطباء فقط | Referral from doctors only |
| clinics.row8.specialty | الأشعة | Radiology |
| clinics.foot.count | 8 من 12 عيادة | 8 of 12 clinics |
| clinics.foot.showAll | اعرض الكل | Show all |
| clinics.note | اختاروا اسم العيادة من قائمة تخصصات نبضي (33 تخصص) عشان المرضى يلقونكم بالبحث. العيادة المخفية تظل تستقبل حجوزات الاستقبال والتحويل. | Pick the clinic name from the Nabdi specialty list (33 specialties) so patients find you in search. A hidden clinic still takes front-desk and referral bookings. |

**Rows (doctors / services / On Nabdi switch)** — identical in AR and EN:

| # | Clinic | Doctors | Services | On Nabdi |
|---|---|---|---|---|
| 1 | Internal Medicine | 3 | 14 | on |
| 2 | Orthopedics | 2 | 11 | on |
| 3 | Dentistry | 4 | 22 | on |
| 4 | Dermatology | 1 | 9 | on |
| 5 | Pediatrics | 2 | 8 | on |
| 6 | Ob/Gyn | 2 | 12 | on |
| 7 | Physiotherapy | 2 | 6 | on |
| 8 | Radiology | 0 | 5 | **off** |

**Numbers shown**: 27 clinics in 3 branches (desc); Aziziyah = 12 clinics (filter, matches Branches table); 8 of 12 shown; 33 Nabdi specialties; doctors total on page 16; services 87.

**Actions** (prototype, AR)
- «أضف عيادة» → OPEN_OVERLAY 2029:7838 (Sheet Clinic).
- Every row `more` (8) → OPEN_OVERLAY 2029:9317 (Menu Clinic).
- Switch (On Nabdi) → toggles visibility on Nabdi immediately (inferred; not wired; DS says Switch = applies immediately). No toast drawn for it.
- «اعرض الكل» → shows remaining 4 clinics (inferred; not wired).
- Filters → Select menus (not drawn).
- Nav: Facility 2019:55; Branches 2020:1004; Users 2023:2083; Contract 2024:3482; Bank 2024:4369; Channels 2025:5723.

**Button order**: head action at end; foot: AR «اعرض الكل» on the left, count on the right; EN count left, "Show all" right.

**INCONSISTENT / UNSURE**
- EN clinic names are not translations of the AR names: «عيادة الجلدية» → "Skin Clinic", «عيادة الأطفال» → "Children’s Clinic", «عيادة النساء والولادة» → "Women’s Health Clinic". Since names are "from the Nabdi specialty list", check them against the v15.2 Nabdi EN/AR names.
- AR doctor captions use words («وطبيبين», «وطبيب», «و3 أطباء», «وطبيبة»), EN uses "+ N". Code needs a pluralising formatter per language (AR dual / gendered forms: «وطبيبة» for a female second doctor).
- «أخصائيين اثنين»: colloquial; formal dual would be «أخصائيان»; fine for Saudi tone.
- Radiology shows Doctors = 0 and switch off; note says hidden clinics still take front-desk and referral bookings (consistent with «بالتحويل من الأطباء فقط»).
- The Switch column is a live control in a table (no confirm). Consider confirm/toast; none drawn.
- 768 EN: "On Nabdi" header misaligned with the switches (switches pushed to row end).
- The specialty column text uses the EN font (Inter) in the AR frame (font token slip; visual only).

---

### Users & permissions (AR 2023:2083 / AR 768 2023:2978 / EN 2031:13031 / EN 768 2031:14031)

**Layout**
- 1440: nav card (Users active; **this frame uses the `profile-2-user` icon** for the Users nav item) + content.
  - **Section head**: title + desc; **Section actions** (end): Outline sm «الصلاحيات» / "Permissions" (`shield-tick`) + Primary sm «ادعُ مستخدم» / "Invite a user" (`user-add`).
  - **Stats row**: 4 Stat Cards (equal height, icon tile primary-soft 36 + label, value Heading 2 30, caption). Reading order (start→end): Users · Roles · Pending invites · Two-step sign-in (AR: Users rightmost).
  - **Users table** (Card): columns (start→end) User (flex-1: Avatar 40 initials primary-soft + name Label 16 + email caption, Latin) · Role (w150, Badge Soft: Primary for admin, Secondary for others) · Branches (w150, text) · Status (w120, Badge Soft) · Menu (w36, Icon Button Outline `more`). Rows not clickable (only menu wired).
  - **Table foot**: caption «8 من 24 مستخدم» / "8 of 24 users" at start + **Pagination** at end (Prev · 1 · 2 active · 3 · … · 10 · Next).
- 768: Section Select «المستخدمون والصلاحيات» / "Users & permissions"; head actions stay inline (EN desc wraps to 2 lines). Stats go **2×2** (row 1 Users + Roles, row 2 Pending + Two-step). Table drops the **Branches column** (User · Role · Status · menu). Full pager kept (not compact).

**DS components seen**: Button Primary sm + icon, Outline sm + icon · Stat Card ×4 (`nabdi/stat-card.jsx`) · Table · Avatar initials (`ui/avatar.jsx`) · Badge Soft Primary / Secondary / Success / Warning / Destructive · Icon Button Outline `more` → dropdown · Pagination (`nabdi/pager.jsx` / `ui/pagination.jsx`) · Section nav.

**Icons**: shield-tick (Permissions btn + Roles stat), user-add (Invite), profile-2-user (Users stat + nav), timer-1 (Pending invites), lock (Two-step), more, arrow-left-2 / arrow-right-2 (pager), nav icons.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| users.title | المستخدمون والصلاحيات | Users & permissions |
| users.desc | فريقكم اللي يدخل البوابة، وكل واحد على قد دوره | Your team on the portal, each with just what their role needs |
| users.permissions | الصلاحيات | Permissions |
| users.invite | ادعُ مستخدم | Invite a user |
| users.stat.users.label | المستخدمين | Users |
| users.stat.users.value | 24 | 24 |
| users.stat.users.sub | في 3 فروع | Across 3 branches |
| users.stat.roles.label | الأدوار | Roles |
| users.stat.roles.value | 6 | 6 |
| users.stat.roles.sub | لكل دور صلاحياته | Each with its own access |
| users.stat.pending.label | دعوات معلّقة | Pending invites |
| users.stat.pending.value | 1 | 1 |
| users.stat.pending.sub | تنتهي بعد 5 أيام | Expires in 5 days |
| users.stat.twoStep.label | التحقق بخطوتين | Two-step sign-in |
| users.stat.twoStep.value | للكل | Everyone |
| users.stat.twoStep.sub | إجباري لكل الأدوار | Required for every role |
| users.col.user | المستخدم | User |
| users.col.role | الدور | Role |
| users.col.branches | الفروع | Branches |
| users.col.status | الحالة | Status |
| users.branches.all | كل الفروع | All branches |
| users.status.active | نشط | Active |
| users.status.invitePending | الدعوة معلّقة | Invite pending |
| users.status.paused | موقوف | Paused |
| users.foot.count | 8 من 24 مستخدم | 8 of 24 users |
| pager.prev | السابق | Previous |
| pager.next | التالي | Next |

**Rows** (avatar initials · name · email · role badge · branches · status badge):

| # | AR | EN | email | Role AR / EN (tone) | Branches AR / EN | Status AR / EN (tone) |
|---|---|---|---|---|---|---|
| 1 | سع · سارة العتيبي | SA · Sarah Al-Otaibi | sarah@taiba.sa | مديرة النظام / Admin (Primary) | كل الفروع / All branches | نشط / Active (Success) |
| 2 | نق · نورة القحطاني | NQ · Noura Al-Qahtani | noura.q@taiba.sa | استقبال / Front desk (Secondary) | العزيزية / Al Aziziyah | نشط / Active |
| 3 | خم · د. خالد المطيري | KM · Dr. Khalid Al-Mutairi | k.mutairi@taiba.sa | طبيب / Doctor (Secondary) | العزيزية · النسيم / Al Aziziyah · Al Naseem | نشط / Active |
| 4 | فح · فيصل الحربي | FH · Faisal Al-Harbi | f.harbi@taiba.sa | منسّق رعاية منزلية / Home care coordinator | العزيزية / Al Aziziyah | نشط / Active |
| 5 | مق · منى القحطاني | MQ · Mona Al-Qahtani | mona.q@taiba.sa | ممارسة ميدانية / Field practitioner | العزيزية / Al Aziziyah | نشط / Active |
| 6 | عس · عبدالعزيز السبيعي | AS · Abdulaziz Al-Subaie | a.subaie@taiba.sa | محاسب / Accountant | كل الفروع / All branches | نشط / Active |
| 7 | هش · هند الشمري | HS · Hind Al-Shammari | hind.s@taiba.sa | استقبال / Front desk | النسيم / Al Naseem | الدعوة معلّقة / Invite pending (Warning) |
| 8 | بغ · د. بندر الغامدي | BG · Dr. Bandar Al-Ghamdi | b.ghamdi@taiba.sa | طبيب / Doctor | الشرائع / Al Sharaie | موقوف / Paused (Destructive) |

Role vocabulary drawn on this page (6 roles claimed): Admin «مديرة النظام», Front desk «استقبال», Doctor «طبيب», Home care coordinator «منسّق رعاية منزلية», Field practitioner «ممارسة ميدانية», Accountant «محاسب». Role labels are gendered per person in AR (مديرة / ممارسة feminine; طبيب / منسّق / محاسب masculine). See Permissions for the neutral role column names.

**Numbers shown**: 24 users across 3 branches; 6 roles; 1 pending invite expiring in 5 days (= Hind's row); two-step = everyone; 8 of 24 shown; pager pages 1, 2 (active), 3, …, 10.

**Actions** (prototype, AR)
- «ادعُ مستخدم» → OPEN_OVERLAY 2029:8001 (Sheet Invite).
- «الصلاحيات» → NAVIGATE_TO 2023:3663 (Permissions page).
- All 8 row `more` buttons → OPEN_OVERLAY 2029:9030 (Menu User) — same menu for active, pending and paused users (resend / resume variants not drawn; see overlays).
- Pager → page change (inferred; not wired).
- Nav: Facility 2019:55; Branches 2020:1004; Clinics 2020:1902; Contract 2024:3482; Bank 2024:4369; Channels 2025:5723.

**Button order**
- Head AR (left→right): «الصلاحيات» Outline, «ادعُ مستخدم» Primary → primary rightmost (correct).
- Head EN: "Permissions" Outline, "Invite a user" Primary on the right.
- Pager AR (right→left): «السابق», 1, 2, 3, …, 10, «التالي»; caption on the far left. EN: caption left; Previous … Next on the right.

**INCONSISTENT / UNSURE**
- **Pager contradicts the data**: 24 users at 8 per page = 3 pages, but the pager shows "… 10". Also caption "8 of 24 users" on page 2 should be a range (e.g. «9–16 من 24»). Fix in code from real counts.
- **Pager arrows (screenshots)**: AR «السابق» chevron and «التالي» chevron both point inward (towards the page numbers); EN "Previous" chevron points right (inward). DS rule: "Arrows point outward in both languages". Use the DS pager's arrows.
- Nav icon instance name for Users differs by frame (see nav table note). Use `profile-2-user` everywhere.
- Avatar initials text uses the EN font in AR (visual only).
- Row 7 (pending invite) has a Branch «النسيم» and role but no "sent / expires" hint in the row; the expiry only lives in the stat card.
- «ادعُ» uses the imperative with a damma; fine. Stat label «المستخدمين» (accusative/genitive form) vs nav title «المستخدمون» (nominative): pick one; colloquial «المستخدمين» is OK for Saudi tone, but the nav/section title uses «المستخدمون».
- The Two-step stat value is a word («للكل» / "Everyone") in the Heading 2 number slot; StatCard must accept text values.

---

### Permissions (AR 2023:3663 / AR 768 2023:4425 / EN 2031:14833 / EN 768 2031:15835)

**Header breadcrumb (screenshots, full frames)**
- AR 1440: «الرئيسية › بيانات المنشأة › الصلاحيات» (current = «الصلاحيات», bold). Middle crumb is wired → NAVIGATE 2019:55 (Facility info). Matches the expected crumb.
- EN 1440: "Home › Settings › Permissions". Matches.
- 768: same 3 crumbs (not collapsed). Sidebar «بيانات المنشأة» / "Settings" active; shell sidebar user card «سارة العتيبي · مديرة النظام» / "Sarah Al-Otaibi · System admin"; branch «فرع العزيزية» / "Aziziyah branch" under the hospital name.
- **No Back button**; you get back via the crumb or the Users nav item. Nav card keeps **Users & permissions** active (there is no separate "Permissions" nav item); 768 Section Select shows «المستخدمون والصلاحيات» / "Users & permissions".

**Layout**
- 1440: nav card + content.
  - **Section head**: title «الصلاحيات حسب الدور» + desc; actions at end: Outline sm «رجّع الافتراضي» / "Reset to default" (`refresh` icon) + Primary sm «احفظ» / "Save" (`tick-circle` icon).
  - **Legend** row under the head (3 items, icon 16 + caption): Can do (`tick-circle`, success green) · View only (`eye`, primary purple) · No access (`minus-cirlce` [sic Iconsax name], muted).
  - **Permissions matrix** (Card table): head row on muted: Action (flex) + 6 role columns (Admin with `lock` icon after the label, Front desk, Doctor, Coordinator, Field, Accountant). Body = 5 **group rows** (muted bg, Label sm SemiBold) each followed by action rows; each cell is a centred icon (tick / eye / minus). 16 action rows.
  - **Perm note**: Alert Info under the table.
- 768: Section Select; head stays one row (EN desc wraps 2 lines); legend on one line; matrix keeps all 6 role columns (no horizontal scroll drawn); EN action labels wrap to 2 lines; EN "Accountant" header touches the card edge (tight). Note wraps.

**DS components seen**: Button Outline sm + icon, Primary sm + icon · Legend (icon + caption; no DS legend component) · Table with group rows · status icons · Alert Info · Section nav. Code: `portal/permissions-matrix.jsx` exists (use it).

**Icons**: refresh (Reset; screenshot shows a circular-arrows icon), tick-circle (Save + Can do), eye (View only), minus-cirlce (No access), lock (Admin column), info-circle (note), nav icons.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| crumb.permissions | الصلاحيات | Permissions |
| perms.title | الصلاحيات حسب الدور | Permissions by role |
| perms.desc | وش يقدر يسوي كل دور. صلاحيات المدير كاملة وما تتعدل. | What each role can do. The admin has full access, which can’t be changed. |
| perms.reset | رجّع الافتراضي | Reset to default |
| perms.save | احفظ | Save |
| perms.legend.can | يقدر | Can do |
| perms.legend.view | يشوف بس | View only |
| perms.legend.none | ما يقدر | No access |
| perms.col.action | الإجراء | Action |
| perms.role.admin | المدير | Admin |
| perms.role.frontDesk | الاستقبال | Front desk |
| perms.role.doctor | الطبيب | Doctor |
| perms.role.coordinator | المنسّق | Coordinator |
| perms.role.field | الميداني | Field |
| perms.role.accountant | المحاسب | Accountant |
| perms.note | الصلاحيات تنطبق على الفروع اللي المستخدم مضاف لها بس. مدير الفرع = مدير بصلاحيات فرعه. | Permissions apply only to the branches the user belongs to. A branch manager is an admin for their branch only. |

**Full matrix** (identical in AR and EN; ✓ can = `tick-circle`, 👁 view = `eye`, – no = `minus-cirlce`). Columns: Action AR | Action EN | Admin | Front desk | Doctor | Coordinator | Field | Accountant. Group rows in bold (keys `perms.group.*`, rows `perms.action.*`).

| AR | EN | Admin | Front desk | Doctor | Coordinator | Field | Accountant |
|---|---|---|---|---|---|---|---|
| **الحجوزات** | **Bookings** | | | | | | |
| قبول ورفض حجوزات نبضي | Accept or decline Nabdi bookings | ✓ can | ✓ can | – no | – no | – no | – no |
| حجز وتعديل وإلغاء المواعيد | Book, change and cancel | ✓ can | ✓ can | 👁 view | – no | – no | – no |
| تسجيل الحضور وعدم الحضور | Check-in and no-show | ✓ can | ✓ can | ✓ can | – no | – no | – no |
| فتح حالة وخطة علاج | Open a case and treatment plan | ✓ can | 👁 view | ✓ can | – no | – no | – no |
| **الجدول** | **Schedule** | | | | | | |
| أيام العمل وقواعد المواعيد | Working days and booking rules | ✓ can | – no | 👁 view | – no | – no | – no |
| طلب إجازة | Request leave | ✓ can | ✓ can | ✓ can | ✓ can | ✓ can | ✓ can |
| اعتماد الإجازات والعطل | Approve leave and holidays | ✓ can | – no | – no | – no | – no | – no |
| **الخدمات والرعاية المنزلية** | **Services & home care** | | | | | | |
| إضافة الخدمات وتعديل الأسعار | Add services and edit prices | ✓ can | – no | 👁 view | ✓ can | – no | 👁 view |
| توزيع الزيارات المنزلية | Dispatch home visits | ✓ can | – no | – no | ✓ can | – no | – no |
| تحديث حالة الزيارة | Update visit status | ✓ can | – no | – no | ✓ can | ✓ can | – no |
| **المالية والتقييمات** | **Finance & reviews** | | | | | | |
| التسويات والكشوف | Settlements and statements | ✓ can | – no | – no | – no | – no | ✓ can |
| الاسترداد | Refunds | ✓ can | – no | – no | – no | – no | ✓ can |
| الفواتير وإرسالها للمريض | Invoices and sending them | ✓ can | ✓ can | – no | – no | – no | ✓ can |
| الرد على التقييمات | Reply to reviews | ✓ can | – no | 👁 view | – no | – no | – no |
| **الإعدادات** | **Settings** | | | | | | |
| المستخدمين والصلاحيات | Users and permissions | ✓ can | – no | – no | – no | – no | – no |
| العقد والحساب البنكي | Contract and bank account | ✓ can | – no | – no | – no | – no | 👁 view |
--- AR other

Group keys: bookings «الحجوزات» / Bookings · schedule «الجدول» / Schedule · servicesHomeCare «الخدمات والرعاية المنزلية» / Services & home care · financeReviews «المالية والتقييمات» / Finance & reviews · settings «الإعدادات» / Settings.

**Numbers shown**: 6 roles (matches Users stat "6"), 5 groups, 16 actions, 96 cells. Admin = ✓ on all 16. Request leave = ✓ for all 6 roles.

**Actions** (prototype, AR)
- «احفظ» → OPEN_OVERLAY 2029:9744 (Toast perms).
- «رجّع الافتراضي» → not wired (inferred: resets the matrix to defaults; no confirm drawn).
- Crumb «بيانات المنشأة» → NAVIGATE 2019:55. Language switch → EN 2031:14833.
- Matrix cells: **not interactive in the design** (plain frames, no cursor, no Select/menu drawn). How a cell is changed (click to cycle can → view → no? a Select per cell?) is not designed. Admin column is locked (lock icon in header).
- Nav: Facility, Branches, Clinics, **Users → 2023:2083**, Contract, Bank, Channels as elsewhere.

**Button order**
- AR (left→right): «احفظ» Primary, «رجّع الافتراضي» Outline → **primary is LEFT of the outline: breaks the RTL rule (primary must be rightmost)**. Same at 768.
- EN: "Reset to default" Outline, "Save" Primary on the right (correct).
- Legend AR (right→left as drawn): «ما يقدر» · «يشوف بس» · «يقدر» → **reversed** vs EN ("Can do · View only · No access" left→right). AR should read «يقدر» first (rightmost).

**INCONSISTENT / UNSURE**
- AR button order and AR legend order are mirrored wrongly (the AR content frame is laid out like LTR). Fix in code by using logical order (DOM: Can do, View, No access; buttons: Outline then Primary, end-aligned).
- Editing model for cells undrawn (see Actions). `portal/permissions-matrix.jsx` may already define one; keep the 3 states.
- Role names on this page are neutral («المدير», «الاستقبال», «المنسّق», «الميداني») while the Users table uses gendered personal role labels («مديرة النظام», «منسّق رعاية منزلية», «ممارسة ميدانية»); EN "Coordinator"/"Field" vs Users "Home care coordinator"/"Field practitioner". Map role ids: admin, frontDesk, doctor, coordinator, field, accountant.
- Desc says the admin can't be changed, and the note introduces a "branch manager" (مدير الفرع) role not present as a column or in the Users table.
- The Iconsax asset name is `minus-cirlce` (Iconsax's own typo); in code import the correct Iconsax export name.
- EN action "Invoices and sending them" is awkward vs AR «الفواتير وإرسالها للمريض» (… to the patient). Suggest "Invoices and sending them to patients".
- AR «المستخدمين والصلاحيات» (matrix row) vs nav «المستخدمون والصلاحيات».

---

### Settings Loading (AR 2029:9924 / EN 2031:26257) and Settings Error (AR 2029:10842 / EN 2031:27557) — 1440 only

**Layout**
- Both keep the Settings nav card (Facility info active) so the user can switch sections.
- **Loading**: content column = 3 Cards · loading, each: one Skeleton title bar (h16 w160) + 2 field pairs (each field = label bar h12 w90 + input bar h36 full width). No copy. Mirrors the Facility form.
- **Error**: one Error card (centred, py-64): Error icon circle 56 (destructive-soft bg, `danger` 28) · title (Title 18) · description (Body sm muted) · actions row (Outline "Contact support" with `headphone`, Primary "Try again" with `refresh`).

**DS components seen**: Skeleton (`ui/skeleton.jsx`) · Card · Button Primary default + icon, Outline default + icon · error block (`ui/empty.jsx` can host it) · Section nav.

**Icons**: danger, refresh, headphone, nav icons.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.error.title | ما قدرنا نجيب بيانات المنشأة | We couldn’t load your facility details |
| settings.error.desc | صار خلل بالاتصال، وبياناتكم محفوظة. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. | A connection problem; your details are safe. Try again, and if it keeps happening, contact support. |
| settings.error.retry | جرّب مرة ثانية | Try again |
| settings.error.support | كلّم الدعم | Contact support |

**Numbers shown**: none.

**Actions** (prototype, AR Error)
- «جرّب مرة ثانية» → NAVIGATE_TO 2019:55 (Facility info, i.e. reload).
- «كلّم الدعم» → OPEN_OVERLAY 2029:8528 (an overlay outside this pass; likely the Help / contact-support sheet, mapped by another pass).
- Nav items → same targets as the other Settings pages.

**Button order**
- AR (left→right): «كلّم الدعم» Outline, «جرّب مرة ثانية» Primary → primary rightmost (correct).
- EN (left→right): "Try again" Primary, "Contact support" Outline → primary on the **left**. Elsewhere in EN (Facility save bar, Users head, Permissions head) the primary sits on the right. Inconsistent; suggest Outline then Primary (primary at the end) in EN.

**INCONSISTENT / UNSURE**
- **AR Loading skeleton is broken**: the field skeleton bars are not inside their cards — they overflow to the right across the gap and under the nav card, and bars overlap (see design-context screenshot of 2029:10173). EN Loading is inside the cards but the label/input bars also overlap each other. Build the skeleton from the real Facility layout (title + 2-column fields), not from the drawing.
- Only the Facility-shaped loading/error is drawn; Branches / Clinics / Users / Permissions use the same pattern (inferred). The error title names «بيانات المنشأة» (facility details) even if the failing section is e.g. Users. Suggest a section-aware title or a generic one.
- Error copy: «صار خلل بالاتصال» is colloquial (good); EN "A connection problem; your details are safe." is a fragment.
- No 768 frames for Loading/Error.

---

## Overlays and toasts

See `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map6\passA-overlays.md` (written by a helper reader in this pass, same format): Sheet Branch, Sheet Clinic, Sheet Invite, Menu User, Menu Branch, Menu Clinic, Alert Pause user, Menu Sections (tablet), and the 7 toasts (saved, branch, clinic, invite, resent, perms, paused), AR + EN, with prototype targets and button order.

Overlay ↔ trigger summary (from the screens' prototype links):
- Sheet Branch 2029:7524 ← «أضف فرع» and every Branches row click.
- Menu Branch 2029:9179 ← every Branches row `more`.
- Sheet Clinic 2029:7838 ← «أضف عيادة».
- Menu Clinic 2029:9317 ← every Clinics row `more`.
- Sheet Invite 2029:8001 ← «ادعُ مستخدم».
- Menu User 2029:9030 ← every Users row `more`.
- Toast saved 2029:9628 ← Facility «احفظ التغييرات».
- Toast perms 2029:9744 ← Permissions «احفظ».
- Menu Sections (tablet) 2030:8652 ← 768 «القسم» Select (inferred).

---

## Missing from code DS (this pass)
- Photo tile / add-photo dropzone (Facility "Logo and photos"): no uploader or image-tile component in `ui/`, `nabdi/`, `portal/`.
- Logo tile (letter tile 64/72 on primary): no component; small custom block (the shell may already have one in `portal/app-shell`).
- Permissions legend (icon + caption list): trivial, but no DS component; could live inside `portal/permissions-matrix.jsx`.
- Everything else maps to existing code: `ui/button`, `ui/badge`, `ui/card`, `ui/input`, `ui/select`, `ui/textarea`, `ui/field`, `ui/switch`, `ui/table`, `ui/alert`, `ui/avatar`, `ui/skeleton`, `ui/dropdown-menu`, `ui/sheet`, `ui/alert-dialog`, `nabdi/stat-card`, `nabdi/pager`, `nabdi/responsive-select`, `portal/section-nav`, `portal/permissions-matrix`, `portal/rating`, `portal/status-badge`.

---

## Read log
- get_design_context (1440 Content): Facility AR 2019:508 + EN 2031:8472; Branches AR 2020:1253 + EN 2031:10401; Clinics AR 2020:2151 + EN 2031:11633; Users AR 2023:2332 + EN 2031:13034; Permissions AR 2023:3912 + EN 2031:14836; Loading AR 2029:10173; Error AR 2029:11091 + EN 2031:27560.
- get_interaction_context: Facility AR 2019:508, Branches AR 2020:1253, Clinics AR 2020:2151, Users AR 2023:2332, Permissions AR frame 2023:3663, Error AR 2029:11091.
- get_screenshot (saved in figma\): facility-ar/en-768, branches-ar/en-768, clinics-ar/en-768, users-ar/en-768, perms-ar/en-768, perms-ar-1440 + perms-en-1440 (full frames, breadcrumb), settings-loading-en.png. AR Loading and AR Error were seen via the design-context screenshot (not saved as PNG).
- EN Loading 2031:26257: screenshot only (no copy in it; skeleton only) — get_design_context not called.
- No 768 frame had copy not present at 1440, so no 768 get_design_context calls.
- Overlays + toasts: read by a helper (see passA-overlays.md read notes): get_design_context on all 30 frames, get_interaction_context on AR overlays, AR overlay PNGs saved.
- No rate limits hit.
## Overlays and toasts

Figma file C `WgW8TmYfbGcn6XhGnMy2Ux`. Read-only pass. Screenshots in `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map6\figma\`.

### Sheet Branch (AR 2029:7524 / EN 2031:28171)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `sheet-branch-ar.png`.

**Layout**
- Side sheet, frame 424 × 744 (incl. shadow), `p-6`, gap 24, card fill, border on its **right** edge (`border-r`) in both AR and EN, Shadow/lg.
- **Header**: title (AR/Title 18 SemiBold) + description (Body sm, muted). Close icon button 32 (Icon Button ghost, `nabdi-x`) at the far end: left in AR, right in EN.
- **Body** (flex-1, gap 16):
  1. Field pair: «اسم الفرع» / Branch name + «بالإنجليزي» / In English (two Inputs, 50/50). AR: Arabic name on the right; EN: Branch name left.
  2. Field pair: «المدينة» / City (Select) + «الحي» / District (Input). AR: City on the right; EN: City left.
  3. «هاتف الفرع» / Branch phone: Input full width + helper caption below.
  4. «ترخيص الفرع» / Branch licence: Input full width.
  5. Group «الوحدات في هالفرع» / Modules in this branch: 3 Choice Rows (Checkbox + label + description). Checkbox leads (right in AR, left in EN).
     - Bookings & cases: checked, whole row at **opacity 50%** (locked, core).
     - Home care: unchecked.
     - Services & prices: checked.
- **Footer**: 2 buttons, each flex-1 (equal width): Outline «إلغاء» / Cancel + Primary «أضف الفرع» / Add branch.

**DS components seen** → code
- Icon Button (ghost, 32) → `ui/button` size `icon-sm` variant ghost (close of `ui/sheet`)
- Input (default 36, Filled) → `ui/input` inside `ui/field` + `ui/label`
- Select (default, Filled) → `ui/select` (or `nabdi/responsive-select`)
- Choice Row + Checkbox → `nabdi/choice-row` (wraps `ui/checkbox`)
- Button Outline / Default (36) → `ui/button` variant outline / default
- Container → `ui/sheet` (SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter)

**Icons**: `nabdi-x` (close), `arrow-down-2` (Select chevron), `nabdi-check` (checkbox tick).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| branchSheet.title | أضف فرع | Add a branch |
| branchSheet.description | يطلع للمرضى بعد ما يتحقق نبضي من الترخيص | Shows to patients after Nabdi checks the licence |
| branchSheet.field.name | اسم الفرع | Branch name |
| branchSheet.field.name.value (sample) | فرع الملز | Al Malaz branch |
| branchSheet.field.nameEn | بالإنجليزي | In English |
| branchSheet.field.nameEn.value (sample) | Al Malaz branch | Al Malaz branch |
| branchSheet.field.city | المدينة | City |
| branchSheet.field.city.value (sample) | الرياض | Riyadh |
| branchSheet.field.district | الحي | District |
| branchSheet.field.district.value (sample) | الملز | Al Malaz |
| branchSheet.field.phone | هاتف الفرع | Branch phone |
| branchSheet.field.phone.value (sample) | 011 456 2400 | 011 456 2400 |
| branchSheet.field.phone.helper | يطلع للمرضى مع الرقم الموحد | Shown to patients with the unified number |
| branchSheet.field.licence | ترخيص الفرع | Branch licence |
| branchSheet.field.licence.value (sample) | 1448-RYD-20533 | 1448-RYD-20533 |
| branchSheet.modules.title | الوحدات في هالفرع | Modules in this branch |
| branchSheet.modules.bookings | الحجوزات والحالات | Bookings & cases |
| branchSheet.modules.bookings.desc | أساسية · ما تنقفل | Core · always on |
| branchSheet.modules.homeCare | الرعاية المنزلية | Home care |
| branchSheet.modules.homeCare.desc | زيارات وممارسين لهالفرع | Visits and practitioners for this branch |
| branchSheet.modules.services | الخدمات والأسعار | Services & prices |
| branchSheet.modules.services.desc | تقدر تنسخ أسعار فرع العزيزية | You can copy Al Aziziyah prices |
| branchSheet.cancel | إلغاء | Cancel |
| branchSheet.submit | أضف الفرع | Add branch |

Fields and controls
| field | control | default/state drawn | required | helper |
|---|---|---|---|---|
| name (AR) | Input | فرع الملز | no marker drawn | — |
| nameEn | Input | Al Malaz branch | no marker | — |
| city | Select | الرياض / Riyadh | no marker | — |
| district | Input | الملز / Al Malaz | no marker | — |
| phone | Input (plain, not PhoneInput) | 011 456 2400 (landline) | no marker | yes |
| licence | Input | 1448-RYD-20533 | no marker | — |
| modules | 3 Checkbox rows | Bookings on+disabled, Home care off, Services on | — | descriptions |

No validation text and no error state drawn.

**Actions** (prototype)
- Close (X) → CLOSE_OVERLAY.
- Cancel («إلغاء», node 2029:7541) → CLOSE_OVERLAY.
- Add branch («أضف الفرع», node 2029:7542) → SWAP_OVERLAY to Toast branch 2029:9650.

**Button order**
- AR: «أضف الفرع» (Primary) on the **right**, «إلغاء» (Outline) left. Correct per RTL rule.
- EN: Cancel left, Add branch right.

**INCONSISTENT / UNSURE**
- The sheet has its border on the right edge in **both** AR and EN, so in both it looks like a left-side sheet. Code: use `side` by direction (inline-end) unless the screens show otherwise; UNSURE which side the lead wants.
- In the AR screenshot the last module row description «تقدر تنسخ أسعار فرع العزيزية» sits right on top of the footer: no gap between body and footer (body overflows at 744 height). Code: make the body scroll.
- The «بالإنجليزي» Input in AR shows «Al Malaz branch» right-aligned; in code give this input `dir="ltr"`.
- Phone is a plain Input with a landline number (011…), not `nabdi/phone-input` (+966 prefix). Keep plain Input (landline) or use PhoneInput: UNSURE.
- Helper text AR «يطلع للمرضى مع الرقم الموحد» vs EN "Shown to patients…" (fine), but sheet description EN "Shows to patients after Nabdi checks the licence" is ungrammatical English (should be "Shown to patients…"). Copy defect in EN.
- No required markers, no Hijri/date fields, no upload for licence document (licence is text only).
- No per-branch modules switch for Settings/Finance etc.: only 3 modules listed (Bookings & cases, Home care, Services & prices). The Modules column on the screens uses «كل الوحدات / بدون الرعاية المنزلية / العيادات فقط» — this sheet's default (Home care off) would yield «بدون الرعاية المنزلية».
- «ما تنقفل» = "can't be turned off"; EN "always on". Fine.

### Sheet Clinic (AR 2029:7838 / EN 2031:28299)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `sheet-clinic-ar.png`.

**Layout**
- Same side sheet shell as Sheet Branch: 424 × 744, `p-6`, gap 24, `border-r` in AR and EN, Shadow/lg.
- **Header**: title + description (description = the branch name the clinic is added to). Close icon button 32 (`nabdi-x`) at the far end (left in AR, right in EN).
- **Body** (gap 16), all full width, stacked:
  1. «تخصص نبضي» / Nabdi specialty: Select + helper caption.
  2. «اسم العيادة» / Clinic name: Input.
  3. «الأطباء» / Doctors: Select (single value shown) + helper caption.
  4. Group «الظهور» / Visibility: one Choice Row, Checkbox **checked** + label + description.
  5. Info Alert (info-soft fill, info border, radius xl 14, icon `info-circle`), one line of text (no title). Icon on the right in AR, left in EN.
- Empty space below the Alert, then **Footer**: Outline «إلغاء» / Cancel + Primary «أضف العيادة» / Add clinic, each flex-1.

**DS components seen** → code
- `ui/sheet` shell; Icon Button ghost 32 → `ui/button` size icon-sm
- Select ×2 → `ui/select` (specialty list of 33: `nabdi/responsive-select`; consider a Combobox for 33 items, DS description says Combobox for long/searchable lists)
- Input → `ui/input` with `ui/field` + `ui/label`
- Doctors → drawn as a single Select; logically a multi-select → `portal/multi-select` (UNSURE)
- Choice Row + Checkbox → `nabdi/choice-row` (wraps `ui/checkbox`)
- Alert (info tone) → `ui/alert` variant `info` (exists: default | info | success | warning | destructive | offer)
- Button Outline / Default → `ui/button`

**Icons**: `nabdi-x`, `arrow-down-2`, `nabdi-check`, `info-circle`.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| clinicSheet.title | أضف عيادة | Add a clinic |
| clinicSheet.description (branch name) | فرع العزيزية | Al Aziziyah branch |
| clinicSheet.field.specialty | تخصص نبضي | Nabdi specialty |
| clinicSheet.field.specialty.value (sample) | الأنف والأذن والحنجرة | ENT |
| clinicSheet.field.specialty.helper | من قائمة نبضي · 33 تخصص | From the Nabdi list · 33 specialties |
| clinicSheet.field.name | اسم العيادة | Clinic name |
| clinicSheet.field.name.value (sample) | عيادة الأنف والأذن | Ear, Nose & Throat Clinic |
| clinicSheet.field.doctors | الأطباء | Doctors |
| clinicSheet.field.doctors.value (sample) | د. سامي العنزي | Dr. Sami Al-Anazi |
| clinicSheet.field.doctors.helper | تقدر تضيف أطباء بعدين | You can add doctors later |
| clinicSheet.visibility.title | الظهور | Visibility |
| clinicSheet.visibility.label | تطلع للمرضى في نبضي | Show to patients on Nabdi |
| clinicSheet.visibility.desc | بعد ما تضيف خدمة وحدة على الأقل | Once it has at least one service |
| clinicSheet.note | العيادة الجديدة تشتغل بأيام وساعات الفرع، وتقدر تغيّرها من «الجدول والتوفر». | The new clinic follows the branch hours; change them in Schedule & availability. |
| clinicSheet.cancel | إلغاء | Cancel |
| clinicSheet.submit | أضف العيادة | Add clinic |

Fields: specialty Select (required by logic, no marker), name Input, doctors Select (optional per helper), visible Checkbox (default checked). No required markers, no validation text drawn.

**Actions** (prototype)
- Close → CLOSE_OVERLAY. Cancel (2029:7855) → CLOSE_OVERLAY.
- «أضف العيادة» / Add clinic (2029:7856) → SWAP_OVERLAY to Toast clinic 2029:9672.

**Button order**: AR primary «أضف العيادة» right, «إلغاء» left (correct). EN Cancel left, Add clinic right.

**INCONSISTENT / UNSURE**
- Sample clinic name differs: AR «عيادة الأنف والأذن» (ENT without «والحنجرة») vs EN "Ear, Nose & Throat Clinic". Minor; sample data.
- Specialty value AR «الأنف والأذن والحنجرة» vs EN "ENT" (abbreviation). Use the Nabdi specialty list EN name from the v15.2 list.
- «الأطباء» is a single Select showing one doctor; plural label suggests multi-select. UNSURE: use `portal/multi-select`.
- Visibility checkbox is checked on a brand-new clinic but its description says it shows only after at least one service. Code: keep checked = "will show once a service exists" (the note explains it), or show a pending state. UNSURE.
- Sheet border on the right edge in both languages (same as Branch sheet).
- Note text says «الجدول والتوفر» / "Schedule & availability" — make sure this matches the actual sidebar label of the Schedule page.
- Sheet does not ask which branch (taken from context, shown as description). If the clinic is added from a branch menu, the description = that branch.

### Sheet Invite (AR 2029:8001 / EN 2031:28384)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `sheet-invite-ar.png`.

**Layout**
- Same side sheet shell (424 × 744, `p-6`, gap 24, `border-r` in both languages).
- **Header**: title + description; Close icon button (`nabdi-x`) at the far end.
- **Body** (gap 16):
  1. «الاسم» / Name: Input full width.
  2. Field pair (50/50): «الجوال» / Mobile + «البريد» / Email. AR: Mobile on the right, Email left. EN: Mobile left, Email right.
  3. «الدور» / Role: Select + helper caption (contains a "see Permissions" reference; drawn as plain caption text, not a link).
  4. Group «الفروع» / Branches: 3 Checkbox rows (label only, no description): Al Aziziyah ✓, Al Naseem ✓, Al Sharaie ☐.
  5. Neutral Alert (card fill, border, radius 14, icon info-circle in foreground colour, Medium 14 text): invite expiry + 2FA note.
- **Footer**: Outline «إلغاء» / Cancel + Primary «أرسل الدعوة» / Send invite, flex-1 each.

**DS components seen** → code
- `ui/sheet`; close `ui/button` icon-sm ghost
- Input ×3 → `ui/input` (Name, Email); Mobile drawn as plain Input «0551234780» → should be `nabdi/phone-input`
- Select (Role) → `ui/select` / `nabdi/responsive-select`
- Checkbox rows → `nabdi/choice-row` / `ui/checkbox` (could also be `portal/multi-select`; drawn as a checkbox list)
- Alert (default/neutral tone) → `ui/alert` default variant
- Button Outline / Default → `ui/button`

**Icons**: `nabdi-x`, `arrow-down-2`, `nabdi-check`, info-circle (neutral; asset hash differs from the blue info one in the Clinic sheet, same glyph in the screenshot — UNSURE of exact instance name, likely `info-circle`).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| inviteSheet.title | ادعُ مستخدم | Invite a user |
| inviteSheet.description | يوصله رابط الدعوة بالجوال والبريد | They get the invite link by SMS and email |
| inviteSheet.field.name | الاسم | Name |
| inviteSheet.field.name.value (sample) | ريان الدوسري | Rayan Al-Dossari |
| inviteSheet.field.mobile | الجوال | Mobile |
| inviteSheet.field.mobile.value (sample) | 0551234780 | 0551234780 |
| inviteSheet.field.email | البريد | Email |
| inviteSheet.field.email.value (sample) | rayan.d@taiba.sa | rayan.d@taiba.sa |
| inviteSheet.field.role | الدور | Role |
| inviteSheet.field.role.value (sample) | استقبال | Front desk |
| inviteSheet.field.role.helper | يحدد وش يقدر يسوي · شوف الصلاحيات | Sets what they can do · see Permissions |
| inviteSheet.branches.title | الفروع | Branches |
| inviteSheet.branches.aziziyah | فرع العزيزية | Al Aziziyah branch |
| inviteSheet.branches.naseem | فرع النسيم | Al Naseem branch |
| inviteSheet.branches.sharaie | فرع الشرائع | Al Sharaie branch |
| inviteSheet.note (expiry) | الدعوة صالحة 7 أيام، ولازم يفعّل التحقق بخطوتين أول ما يدخل. | The invite lasts 7 days, and two-step sign-in is required on first login. |
| inviteSheet.cancel | إلغاء | Cancel |
| inviteSheet.submit | أرسل الدعوة | Send invite |

Fields: name Input, mobile (Phone), email Input (type email, `dir="ltr"`), role Select, branches checkbox list (2 of 3 checked). No required markers, no validation text, no role description list.

**Actions** (prototype)
- Close → CLOSE_OVERLAY. Cancel (2029:8018) → CLOSE_OVERLAY.
- «أرسل الدعوة» / Send invite (2029:8019) → SWAP_OVERLAY to Toast invite 2029:9694.
- "see Permissions" in the role helper: no prototype link (inferred: could link to the Permissions tab; drawn as plain text).

**Button order**: AR primary «أرسل الدعوة» right, «إلغاء» left (correct). EN Cancel left, Send invite right.

**INCONSISTENT / UNSURE**
- Mobile drawn as plain Input with local format 0551234780; DS rule → use `nabdi/phone-input` (+966). The email Input in AR shows LTR text right-aligned; give it `dir="ltr"`.
- Description AR says «بالجوال والبريد» (by mobile and email) — EN "by SMS and email". OK in meaning.
- Role options list not drawn (only «استقبال» / Front desk). Take role names from the Users/Permissions screen.
- No "Owner/Admin" warnings, no "all branches" option; branches are a flat checkbox list.
- Role helper references Permissions as plain text; if it should be a link use `ui/button` variant link.

### Menu User (AR 2029:9030 / EN 2031:28732)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `menu-user-ar.png`.

**Layout**
- Dropdown menu, 234 × 116 (incl. shadow), popover fill, border, radius md 8, `p-1`, Shadow/md. 3 Menu Items, 32 high, no separator, no label/header.
- Opens from the row ⋯ (inferred: Users table row actions).

**DS components seen** → code: Menu Item ×3 → `ui/dropdown-menu` (DropdownMenuContent + DropdownMenuItem; last item `variant="destructive"`).

**Menu items in order**

| # | key | AR | EN | icon | tone |
|---|---|---|---|---|---|
| 1 | userMenu.editRoleBranches | عدّل الدور والفروع | Edit role and branches | `edit-2` | default |
| 2 | userMenu.resendInvite | أرسل الدعوة مرة ثانية | Resend invite | `send-2` | default |
| 3 | userMenu.pauseAccess | أوقف الدخول | Pause access | `lock` | **destructive** (text-destructive #bb392e, icon red) |

**Actions** (prototype)
- Edit role and branches → SWAP_OVERLAY to **Sheet Invite** 2029:8001 (reuses the invite sheet; it still says «ادعُ مستخدم» / «أرسل الدعوة»).
- Resend invite → SWAP_OVERLAY to Toast resent 2029:9722.
- Pause access → SWAP_OVERLAY to Alert Pause user 2029:9456.

**INCONSISTENT / UNSURE**
- Icon side checked in the AR screenshot: icon on the **right** (leading in RTL), text right-aligned next to it. Correct; in code put the icon first in the DOM and let `dir="rtl"` mirror it.
- "Edit role and branches" opens the Invite sheet with Add copy (title «ادعُ مستخدم», button «أرسل الدعوة», a 7-day invite note). Code needs an edit mode: title/submit/notes for edit are **not drawn** (copy missing). Suggest `inviteSheet.editTitle` «عدّل المستخدم» / "Edit user" and «احفظ» / "Save" — not in Figma, flag to lead.
- "Resend invite" is shown for every user (also active ones). Code: show only for Invited/pending rows (inferred).
- No separator before the destructive item (DS often uses one). Keep as drawn.
- AR «أوقف الدخول» (formal imperative of أوقف) vs Branch menu «وقّف» (colloquial). Minor tone inconsistency; Saudi tone prefers «وقّف الدخول».

### Menu Branch (AR 2029:9179 / EN 2031:28790)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `menu-branch-ar.png`.

**Layout**: same dropdown shell (234 × 116, `p-1`, 3 items, no separator). Opens from the branch row/card ⋯ (inferred).

**DS components** → `ui/dropdown-menu`.

**Menu items in order**

| # | key | AR | EN | icon | tone |
|---|---|---|---|---|---|
| 1 | branchMenu.edit | عدّل الفرع | Edit branch | `edit-2` | default |
| 2 | branchMenu.hours | ساعات العمل | Working hours | `clock` | default |
| 3 | branchMenu.pauseBookings | وقّف الحجوزات مؤقتًا | Pause bookings | `timer-1` | default (not destructive) |

**Actions** (prototype)
- Edit branch → SWAP_OVERLAY to **Sheet Branch** 2029:7524 (the Add sheet: title «أضف فرع», button «أضف الفرع»).
- Working hours → no prototype link (drawn as a non-button `div`). Inferred: go to Schedule & availability for this branch.
- Pause bookings → no prototype link. Inferred: opens a pause dialog (`portal/pause-dialog` exists in code) — no branch pause dialog drawn in this pass.

**INCONSISTENT / UNSURE**
- AR icon on the right (leading), correct.
- Edit branch reuses the Add branch sheet; edit-mode title/button copy not drawn (suggest «عدّل الفرع» / "Edit branch", «احفظ» / "Save"; flag).
- AR «وقّف الحجوزات مؤقتًا» has «مؤقتًا»; EN "Pause bookings" (pause already implies temporary). OK.
- No pause-confirm or toast for branch pause in this file section; there is only "paused" toast (user). UNSURE what Pause bookings leads to.
- Icon `timer-1` (alias history) for pause; a `pause` icon might be clearer. Keep as drawn.

### Menu Clinic (AR 2029:9317 / EN 2031:28836)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `menu-clinic-ar.png`.

**Layout**: same dropdown shell (234 × 116, 3 items, no separator).

**DS components** → `ui/dropdown-menu`.

**Menu items in order**

| # | key | AR | EN | icon | tone |
|---|---|---|---|---|---|
| 1 | clinicMenu.edit | عدّل العيادة | Edit clinic | `edit-2` | default |
| 2 | clinicMenu.services | خدمات العيادة | Clinic services | `tag` | default |
| 3 | clinicMenu.hide | أخفها من نبضي | Hide from Nabdi | `eye` | default |

**Actions** (prototype)
- Edit clinic → SWAP_OVERLAY to **Sheet Clinic** 2029:7838 (Add copy).
- Clinic services → no link. Inferred: navigate to Services & prices filtered by this clinic.
- Hide from Nabdi → no link. Inferred: toggles visibility (+ toast; none drawn). Needs a "Show on Nabdi" counterpart for hidden clinics (not drawn).

**INCONSISTENT / UNSURE**
- AR icon on the right (leading), correct.
- "Hide" uses `eye`; `eye-slash` is the expected glyph for hide. Flag.
- Edit clinic reuses the Add clinic sheet; edit copy not drawn.

### Alert Pause user (AR 2029:9456 / EN 2031:28882)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `alert-pause-user-ar.png`.

**Layout**
- Alert dialog card 464 × 190, card fill, border, radius xl 14, `p-6`, gap 20, Shadow/lg. No icon, no close X.
- Header: title (Title 18 SemiBold) + description (Body sm muted, wraps to 1 line AR / 2 lines EN).
- Footer: 2 hug-width buttons, gap 8. AR: group at the left edge (end in RTL); EN: group at the right edge (`justify-end`).

**DS components seen** → code
- `ui/alert-dialog` (AlertDialogContent / Header / Title / Description / Footer / Cancel / Action), or `portal/pause-dialog` if it already has the user variant (check; it may be the booking pause dialog).
- Button Outline (Cancel) + Button Destructive (Action) → `ui/button` variant outline / destructive.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| pauseUser.title (name interpolated) | توقف دخول د. بندر الغامدي؟ | Pause Dr. Bandar Al-Ghamdi’s access? |
| pauseUser.description | ما يقدر يدخل البوابة من الحين. مواعيده الجاية تظل لين تنقلها لطبيب ثاني. | He can’t sign in from now on. His upcoming bookings stay until you move them to another doctor. |
| pauseUser.cancel | تراجع | Back |
| pauseUser.confirm | أوقف الدخول | Pause access |

**Actions** (prototype)
- «تراجع» / Back (2029:9462) → CLOSE_OVERLAY.
- «أوقف الدخول» / Pause access (2029:9463) → SWAP_OVERLAY to Toast paused 2029:9854.

**Button order**
- AR: destructive «أوقف الدخول» on the **right**, «تراجع» left (primary rightmost — correct).
- EN: Back left, Pause access right.

**INCONSISTENT / UNSURE**
- Gendered copy: AR «ما يقدر… مواعيده» and EN "He… His" assume a male user. Code needs neutral or gender-aware strings (e.g. AR «ما يقدر المستخدم…» is not drawn). Flag.
- Sample user = «د. بندر الغامدي» / Dr. Bandar Al-Ghamdi (a doctor), so pausing a doctor; description talks about moving his bookings, which only applies to doctors. For non-doctor roles the second sentence should drop (copy not drawn).
- No "Resume access" counterpart drawn (menu item for paused users, toast). Inferred need.
- Cancel label «تراجع» / "Back" (not «إلغاء» / Cancel as in the sheets). Keep as drawn.
- No ghost buttons; destructive tone correct; no formal «تم».

### Menu Sections — tablet (AR 2030:8652 / EN 2031:29180)

Read with: get_design_context (AR + EN), get_interaction_context (AR), get_screenshot AR → `menu-sections-ar.png`.

**Layout**
- Dropdown 234 × 276, popover fill, border, radius md, `p-1`, Shadow/md. 8 Menu Items (32 high), all links (`<a>`), no separators, no header, **no selected/current indicator** (no check, no accent bg).
- Used at 768 in place of the 1440 Section nav (the «القسم» Select / section picker opens this list; inferred).

**DS components seen** → code: `ui/dropdown-menu` items as links, or `portal/section-nav` (mobile/tablet mode) / `nabdi/responsive-select`. Prefer reusing `portal/section-nav`'s collapsed variant if it exists.

**Menu items in order**

| # | key | AR | EN | icon | prototype target |
|---|---|---|---|---|---|
| 1 | sections.facility | معلومات المنشأة | Facility info | `hospital` | NAVIGATE_TO 2019:925 |
| 2 | sections.branches | الفروع | Branches | `location` | NAVIGATE_TO 2020:1532 |
| 3 | sections.clinics | العيادات والتخصصات | Clinics & specialties | `health` | NAVIGATE_TO 2020:2483 |
| 4 | sections.users | المستخدمون والصلاحيات | Users & permissions | `profile-2-user` | NAVIGATE_TO 2023:2978 |
| 5 | sections.contract | العقد والعمولة | Contract & commission | `document-text` | NAVIGATE_TO 2024:4000 |
| 6 | sections.bank | الحساب البنكي والتحصيل | Bank & collection | `wallet-money` | NAVIGATE_TO 2024:4839 |
| 7 | sections.notifications | الإشعارات | Notifications | `notification` | NAVIGATE_TO 2025:5195 |
| 8 | sections.channels | قنوات الحجز | Booking channels | `calendar-1` | NAVIGATE_TO 2025:6212 |

(Targets are the AR 1440 screen frames of each section; inferred from ids.)

**INCONSISTENT / UNSURE**
- No current-section marker: code should show the active item (check icon or `bg-accent`), as the Menu Item spec allows a check.
- AR «المستخدمون والصلاحيات» uses the formal nominative «المستخدمون»; fine as a label, but check it matches the 1440 section nav label exactly.
- Settlements page text (Wave 5) says «بيانات المنشأة › الحساب البنكي والتحصيل» while this menu says «معلومات المنشأة» — «بيانات» vs «معلومات» mismatch across waves. Flag.
- Icons on the right in AR (checked in screenshot) — correct.

### Toasts (AR 2029:9628…9854 / EN 2031:28934…29116)

Read with: get_design_context on all 14 frames (7 AR + 7 EN); get_interaction_context on AR saved (Toast click → CLOSE_OVERLAY; same pattern assumed for the rest). No screenshots (structure is identical; layout clear from context).

**Layout (all toasts)**
- Toast 360 wide, popover fill, border, radius xl 14, `px-4 py-3.5`, gap 12, Shadow/lg. Round soft icon chip (p-1.5, `rounded-full`) + text block (title Label sm 14 Medium, description Caption 12 muted). No action button, no close X.
- AR: icon chip on the **right**, text right-aligned; the toast frame sits at the left of its holder (`items-start`) = bottom-end in RTL. EN: icon left, toast at the right (`items-end`).
- Code: `ui/sonner` via `nabdi/notify` (`notify.success` / `notify.info`), title + `description`. 5 s auto-dismiss per DS note.

| toast | AR id / EN id | tone + icon | key | AR title | AR description | EN title | EN description | triggered by (prototype) |
|---|---|---|---|---|---|---|---|---|
| saved | 2029:9628 / 2031:28934 | success, `tick-circle` on success-soft | toast.saved | انحفظت التغييرات | تطلع للمرضى في ملفكم خلال دقايق | Changes saved | They show on your profile within minutes | not from these overlays (page Save buttons; other pass) |
| branch | 2029:9650 / 2031:28961 | success, `tick-circle` | toast.branchAdded | انضاف الفرع | فرع الملز · بانتظار تحقق نبضي من الترخيص | Branch added | Al Malaz · waiting for Nabdi to check the licence | Sheet Branch «أضف الفرع» |
| clinic | 2029:9672 / 2031:28977 | success, `tick-circle` | toast.clinicAdded | انضافت العيادة | عيادة الأنف والأذن · فرع العزيزية | Clinic added | Ear, Nose & Throat Clinic · Al Aziziyah | Sheet Clinic «أضف العيادة» |
| invite | 2029:9694 / 2031:28993 | success, `tick-circle` | toast.inviteSent | انرسلت الدعوة | ريان الدوسري · بالجوال والبريد | Invite sent | Rayan Al-Dossari · by SMS and email | Sheet Invite «أرسل الدعوة» |
| resent | 2029:9722 / 2031:29009 | **info**, `info-circle` on info-soft | toast.inviteResent | انرسلت الدعوة مرة ثانية | هند الشمري · صالحة 7 أيام | Invite resent | Hind Al-Shammari · valid for 7 days | Menu User «أرسل الدعوة مرة ثانية» |
| perms | 2029:9744 / 2031:29036 | success, `tick-circle` | toast.permsSaved | انحفظت الصلاحيات | تنطبق من الدخول الجاي | Permissions saved | They apply from the next sign-in | not from these overlays (Permissions save; other pass) |
| paused | 2029:9854 / 2031:29116 | **info**, `info-circle` on info-soft | toast.userPaused | انوقف دخول المستخدم | د. بندر الغامدي | Access paused | Dr. Bandar Al-Ghamdi | Alert Pause user «أوقف الدخول» |

Interpolations: `{branch}`, `{clinic} · {branch}`, `{name}`; descriptions in code should be templates (e.g. `toast.branchAdded.desc` = «{branch} · بانتظار تحقق نبضي من الترخيص» / "{branch} · waiting for Nabdi to check the licence").

**INCONSISTENT / UNSURE**
- Branch toast: AR description has «فرع الملز» (with «فرع»), EN "Al Malaz" (without "branch"). Clinic toast: AR «فرع العزيزية» vs EN "Al Aziziyah" (no "branch"). Fine, but templates differ per language.
- Clinic toast AR name «عيادة الأنف والأذن» vs EN "Ear, Nose & Throat Clinic" (same sample mismatch as the sheet).
- Resent toast names «هند الشمري» / Hind Al-Shammari — a different person than the invite sheet sample (Rayan). OK as long as Hind is an Invited row on the Users screen; check against the Users table (other pass).
- Paused toast tone is info (blue), not warning; keep as drawn.
- No formal «تم» anywhere: all use colloquial passive («انحفظت / انضاف / انضافت / انرسلت / انوقف»). Good.
- AR «ملفكم» (your profile, plural) — fine for a facility.
- No error/failure toasts drawn for any of these actions.

---

### Missing from DS / to confirm in code

- Everything maps to existing code components: `ui/sheet`, `ui/input`, `ui/select`, `ui/checkbox`, `nabdi/choice-row`, `ui/alert` (info + default), `ui/button` (default / outline / destructive / icon-sm ghost), `ui/dropdown-menu`, `ui/alert-dialog`, `ui/sonner` + `nabdi/notify`, `nabdi/phone-input`, `nabdi/responsive-select`, `portal/multi-select`, `portal/section-nav`.
- Not drawn in Figma (copy missing; code will need it): edit-mode titles/buttons for the three sheets, validation/required states, error toasts, "Resume access" / "Show on Nabdi" counterparts, branch "Pause bookings" dialog, gender-neutral pause copy, active-item marker in Menu Sections.

### Overlay → target map (prototype)

| from | element | action | target |
|---|---|---|---|
| Sheet Branch | Close / «إلغاء» | CLOSE_OVERLAY | — |
| Sheet Branch | «أضف الفرع» | SWAP_OVERLAY | Toast branch 2029:9650 |
| Sheet Clinic | Close / «إلغاء» | CLOSE_OVERLAY | — |
| Sheet Clinic | «أضف العيادة» | SWAP_OVERLAY | Toast clinic 2029:9672 |
| Sheet Invite | Close / «إلغاء» | CLOSE_OVERLAY | — |
| Sheet Invite | «أرسل الدعوة» | SWAP_OVERLAY | Toast invite 2029:9694 |
| Menu User | Edit role and branches | SWAP_OVERLAY | Sheet Invite 2029:8001 |
| Menu User | Resend invite | SWAP_OVERLAY | Toast resent 2029:9722 |
| Menu User | Pause access | SWAP_OVERLAY | Alert Pause user 2029:9456 |
| Menu Branch | Edit branch | SWAP_OVERLAY | Sheet Branch 2029:7524 |
| Menu Branch | Working hours / Pause bookings | none | — |
| Menu Clinic | Edit clinic | SWAP_OVERLAY | Sheet Clinic 2029:7838 |
| Menu Clinic | Clinic services / Hide from Nabdi | none | — |
| Alert Pause user | «تراجع» | CLOSE_OVERLAY | — |
| Alert Pause user | «أوقف الدخول» | SWAP_OVERLAY | Toast paused 2029:9854 |
| Menu Sections | 8 items | NAVIGATE_TO | 2019:925, 2020:1532, 2020:2483, 2023:2978, 2024:4000, 2024:4839, 2025:5195, 2025:6212 |
| Toasts | click | CLOSE_OVERLAY | — |
## Pass B · Settings: Contract & commission, Bank & collection, Notification settings, Booking channels + Change bank dialog + toasts

What was read: see "Read log" at the end of this file.

---

### Shared · Settings sub-nav (seen on every screen in this pass)

**Layout (1440):** Settings body = 2 columns, gap 24. A **Settings nav** card (white, border, radius-xl 14, p 8, width 248) plus **Settings content** (flex 1, gap 16). In AR the nav is on the right, in EN on the left. Each item: icon 18 + label (Label sm), px 12 py 10, radius 8; active item = `accent` bg + `primary` text.

| proposed key | AR | EN | icon |
|---|---|---|---|
| settings.nav.facility | معلومات المنشأة | Facility info | hospital |
| settings.nav.branches | الفروع | Branches | location |
| settings.nav.clinics | العيادات والتخصصات | Clinics & specialties | health |
| settings.nav.users | المستخدمون والصلاحيات | Users & permissions | profile-2-user |
| settings.nav.contract | العقد والعمولة | Contract & commission | document-text |
| settings.nav.bank | الحساب البنكي والتحصيل | Bank & collection | wallet-money |
| settings.nav.notifications | الإشعارات | Notifications | notification |
| settings.nav.channels | قنوات الحجز | Booking channels | calendar-1 |

**Prototype (AR):** Facility info → 2019:55, Branches → 2020:1004, Clinics → 2020:1902, Users → 2023:2083, Contract → 2024:3482, Bank → 2024:4369, Booking channels → 2025:5723. **«الإشعارات» / Notifications is NOT wired** from Contract and Bank (no interaction, and the layer is a plain frame, not a link) — in code it must still link to the Notification settings page.

DS: `portal/section-nav.jsx` (SectionNav) — already used for Facility/Branches/Clinics/Users in Wave 6 pass A presumably.

---

### Contract & commission (AR 1440 2024:3482 / AR 768 2024:4000 / EN 1440 2031:16680 / EN 768 2031:17379)

**Layout (1440)**
- **Section head** (row, gap 16): Section text (title Heading 4 20/32 AR · 20/28 EN; description Body sm muted) + Section actions: one **Outline sm (32)** button "Download contract" with `document-download` icon start. In AR the button is at the far left; in EN at the far right.
- **Contract cards row** (2 equal cards, gap 16, fixed height 258 AR / 236 EN — equal height):
  - **Contract card** (first in reading order: right in AR, left in EN): Card head = title Title 18 + Badge Soft Success «ساري» / "Active". Then 5 label/value rows (justify-between; label muted Body sm, value Label sm foreground; contract no. in Inter Medium).
  - **Manager card** (left in AR, right in EN): head title; Person row = Avatar 40 initials (primary-soft bg, primary text) + name (Label 16) + role caption; body text muted; flex spacer; actions row at the bottom: Outline sm "Message" (`message-text` icon) + Primary sm "Request a change" (`edit-2` icon).
- **Commission card** (full width, pt 24, no bottom padding): head "Commission by booking channel"; then 5 rows separated by border-top, px 20 py 12: Text (name Label sm + caption muted) and the rate at the end (Inter Medium 16, `primary` colour). AR: rate on the left; EN: rate on the right.
- **Commission example**: Alert-style card (white bg, border, radius-xl 14, `info-circle` icon 16, Label sm foreground text) — Alert, neutral/default tone (not info-blue).
- **768:** see "768 notes" below (screenshot).

**DS components seen**
- Button: Outline sm (32) with icon (Download contract, Message); Primary/default sm (Request change)
- Badge Soft Success
- Avatar (Initials)
- Card (×4)
- Alert (default tone) for the worked example
- SectionNav

**Icons:** document-download, message-text, edit-2, info-circle; nav icons above.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.contract.title | العقد والعمولة | Contract & commission |
| settings.contract.desc | شروط شغلكم مع نبضي. أي تعديل يصير عن طريق مدير حسابكم. | Your terms with Nabdi. Any change goes through your account manager. |
| settings.contract.download | حمّل العقد | Download contract |
| settings.contract.card.title | العقد | Contract |
| settings.contract.card.status | ساري | Active |
| settings.contract.no.label | رقم العقد | Contract no. |
| settings.contract.no.value | NB-CT-1447-0381 | NB-CT-1447-0381 |
| settings.contract.start.label | بداية العقد | Start date |
| settings.contract.start.value | 1 محرم 1447 | 1 Muharram 1447 |
| settings.contract.renew.label | يتجدد تلقائي | Renews automatically |
| settings.contract.renew.value | 1 محرم 1449 | 1 Muharram 1449 |
| settings.contract.settlement.label | التسوية | Settlement |
| settings.contract.settlement.value | أسبوعية · تنصرف كل أحد | Weekly · paid every Sunday |
| settings.contract.notice.label | إشعار الإنهاء | Notice to end |
| settings.contract.notice.value | 60 يوم قبل التجديد | 60 days before renewal |
| settings.contract.manager.title | مدير حسابكم | Your account manager |
| settings.contract.manager.initials | عش | AS |
| settings.contract.manager.name | عبدالله الشهري | Abdullah Al-Shehri |
| settings.contract.manager.role | مدير حسابات المستشفيات · نبضي | Hospital accounts manager · Nabdi |
| settings.contract.manager.body | يرد عليكم بأيام العمل من 9 الصبح إلى 5 العصر، ويرتب أي تعديل على العقد أو العمولة. | Replies on working days, 9 AM to 5 PM, and arranges any change to the contract or commission. |
| settings.contract.manager.message | راسله | Message |
| settings.contract.manager.request | اطلب تعديل | Request a change |
| settings.contract.commission.title | العمولة حسب قناة الحجز | Commission by booking channel |
| settings.contract.commission.nabdi.name | حجوزات نبضي | Nabdi bookings |
| settings.contract.commission.nabdi.note | التطبيق والموقع · تنخصم من التسوية | App and website · taken from the settlement |
| settings.contract.commission.nabdi.rate | 10% | 10% |
| settings.contract.commission.payAtClinic.name | الدفع بالعيادة لحجز نبضي | Pay at clinic for a Nabdi booking |
| settings.contract.commission.payAtClinic.note | كاش أو شبكة · تنضاف لفاتورة نبضي الشهرية | Cash or card · added to the monthly Nabdi invoice |
| settings.contract.commission.payAtClinic.rate | 10% | 10% |
| settings.contract.commission.website.name | الحجز أونلاين من موقعكم | Online booking from your website |
| settings.contract.commission.website.note | بدون عمولة · رسوم الدفع بس | No commission · payment fee only |
| settings.contract.commission.website.rate | 0% | 0% |
| settings.contract.commission.walkIn.name | الحضور المباشر | Walk-in |
| settings.contract.commission.walkIn.note | بدون عمولة | No commission |
| settings.contract.commission.walkIn.rate | 0% | 0% |
| settings.contract.commission.fee.name | رسوم الدفع | Payment fee |
| settings.contract.commission.fee.note | مدى · بطاقات · Apple Pay · تمارا · ما ترجع مع الاسترداد | mada · cards · Apple Pay · Tamara · not returned on refunds |
| settings.contract.commission.fee.rate | 2.5% | 2.5% |
| settings.contract.example | مثال: حجز كشف بـ250.00 ر.س عن طريق نبضي، تنخصم منه عمولة 25.00 ورسوم دفع 6.25، ويوصلكم 218.75 ر.س. | Example: a SAR 250.00 consultation booked through Nabdi has 25.00 commission and a 6.25 payment fee taken off, so you receive SAR 218.75. |

(Rates are drawn with a leading LRM `‎` in both languages so "10%" reads LTR in RTL.)

**Numbers shown**
- Contract NB-CT-1447-0381; start 1 Muharram 1447; renewal 1 Muharram 1449 (2-year term); notice 60 days before renewal; settlement weekly, paid every Sunday.
- Commission: Nabdi bookings 10% (deducted from settlement); pay-at-clinic for a Nabdi booking 10% (invoiced monthly); own-website online booking 0%; walk-in 0%; payment fee 2.5% (non-refundable).
- Worked example: 250.00 − 25.00 (10%) − 6.25 (2.5%) = 218.75. Arithmetic checks out. Matches Finance (Wave 5) columns "Nabdi 10%" / "Payment 2.5%".
- Manager hours 9 AM–5 PM, working days.

**Actions**
- «حمّل العقد» / Download contract → downloads the contract PDF (inferred; no prototype link). Toast likely (none drawn in this pass).
- «راسله» / Message → opens a message to the account manager (inferred; no prototype link — probably Help › contact Nabdi or a mailto/chat).
- «اطلب تعديل» / Request a change → **OPEN_OVERLAY 2029:8528** (prototype, AR). That overlay is not in this pass's list — a "Request a change" dialog; read it in the overlay pass (lead to check).
- Sub-nav: see Shared.

**Button order**
- Manager actions: AR right→left = «اطلب تعديل» (Primary, rightmost) · «راسله» (Outline). EN left→right = Message (Outline) · Request a change (Primary). Primary rightmost in both — correct per RTL rule.
- Section action: single button.

**INCONSISTENT / UNSURE**
- Card heights differ AR 258 vs EN 236 (fixed heights per language; both pairs equal — OK; in code use equal-height grid, not fixed px).
- Prototype for "Request a change" points to 2029:8528, which is outside this pass (not in the brief's list).
- «يتجدد تلقائي» row label + date value: label says "renews automatically" and the value is a date — reads as "renews automatically on 1 Muharram 1449". Fine, but a code reader may want label "Renews on" — keep as drawn.
- Commission example is drawn as a white Alert (default tone), not info-blue as the Bank note is.

---

### Bank & collection (AR 1440 2024:4369 / AR 768 2024:4839 / EN 1440 2031:17922 / EN 768 2031:18645)

**Layout (1440)**
- **Section head**: title + description, **no section actions**.
- **Bank cards row** (2 equal cards, gap 16, fixed height 584 AR / 592 EN — equal):
  - **Bank card** «حساب التسويات» / Settlement account (first in reading order: right in AR, left in EN), p 24, gap 12:
    - Card head: title + Badge Soft Success «موثّق» / Verified.
    - Bank row: Icon tile 40 (accent bg, radius-lg, `building-3` 20) + bank name (Label 16) + holder caption.
    - 3 label/value rows (justify-between): IBAN masked; Last settlement amount; Next settlement amount.
    - Spacer, then **Change steps** box (muted bg, radius-lg 10, px 14 py 12): heading Label sm + 3 steps; each step = round 22 number chip (card bg, primary text, Inter 12) + caption muted 12.
    - **Outline sm** button «غيّر الحساب» / Change account with `edit-2` icon (left-aligned under the steps in EN, right in AR — at the card's start).
  - **Collection card** «طرق الدفع للمرضى» / How patients pay (left in AR, right in EN), pt 24, no side padding on rows:
    - Card head (px 20 pb 12): title + Badge Soft Success «ماي فاتورة · متصل» / "MyFatoorah · connected".
    - 6 **Method rows** (border-top, px 20 py 12, gap 12): Icon tile 40 + Text (name Label sm, caption muted 12) + **Switch sm (28×16)** at the end (AR: switch on the far left; EN: far right).
- **Bank note**: Alert **info** tone (info-soft bg, info border, info-soft-foreground text, `info-circle`), full width under the row.
- **768:** see "768 notes".

**Method rows — switch states (same in AR and EN)**

| row | icon (layer) | switch |
|---|---|---|
| mada | card | On (Default) |
| Visa and Mastercard | card | On (Default) |
| Apple Pay | card (layer named `Icon / setting-2` but draws the card glyph) | On (Default) |
| Tamara | wallet-money | On (Default) |
| Pay at clinic | empty-wallet | On (Default) |
| Bank transfer for companies | global | **Off + Disabled** |

**DS components seen**
- Card, Badge Soft Success (×2), Icon tile (no code component — a 40px accent square; check `portal/list-row.jsx`/`choice-row.jsx` for an existing tile), Switch sm (On/Default and Off/Disabled; Dir=RTL/LTR variants), Button Outline sm with icon, Alert (info tone), step number chips (no DS component — plain markup or `nabdi/stepper.jsx` is NOT this; it's a numbered list).

**Icons:** building-3, card, wallet-money, empty-wallet, global, edit-2, info-circle.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.bank.title | الحساب البنكي والتحصيل | Bank & collection |
| settings.bank.desc | وين تنزل تسوياتكم، وكيف يدفع المرضى | Where your settlements go, and how patients pay |
| settings.bank.account.title | حساب التسويات | Settlement account |
| settings.bank.account.verified | موثّق | Verified |
| settings.bank.account.bank | مصرف الراجحي | Al Rajhi Bank |
| settings.bank.account.holder | شركة طيبة للخدمات الطبية | Taiba Medical Services Co. |
| settings.bank.account.iban.label | الآيبان | IBAN |
| settings.bank.account.iban.value | SA•• •••• •••• •••• 4417 | SA•• •••• •••• •••• 4417 |
| settings.bank.account.last.label | آخر تسوية وصلت · 4 رجب | Last settlement · 4 Rajab |
| settings.bank.account.last.value | 18,545.00 ر.س | SAR 18,545.00 |
| settings.bank.account.next.label | التسوية الجاية · 11 رجب (تقريبًا) | Next settlement · 11 Rajab (estimate) |
| settings.bank.account.next.value | 5,250.00 ر.س | SAR 5,250.00 |
| settings.bank.steps.title | لو تبي تغيّر الحساب | If you need to change the account |
| settings.bank.steps.1 | أدخل الآيبان الجديد وارفع خطاب البنك | Enter the new IBAN and upload the bank letter |
| settings.bank.steps.2 | نرسل رمز تحقق لجوال المالك | We send a code to the owner’s mobile |
| settings.bank.steps.3 | نبضي يتحقق خلال يوم عمل ويبلغكم | Nabdi checks within 1 working day and tells you |
| settings.bank.change | غيّر الحساب | Change account |
| settings.bank.methods.title | طرق الدفع للمرضى | How patients pay |
| settings.bank.methods.gateway | ماي فاتورة · متصل | MyFatoorah · connected |
| settings.bank.methods.mada.name | مدى | mada |
| settings.bank.methods.mada.hint | الأكثر استخدامًا · 61% من المدفوعات | Most used · 61% of payments |
| settings.bank.methods.cards.name | فيزا وماستركارد | Visa and Mastercard |
| settings.bank.methods.cards.hint | بطاقات محلية ودولية | Local and international cards |
| settings.bank.methods.applePay.name | Apple Pay | Apple Pay |
| settings.bank.methods.applePay.hint | من الجوال بضغطة | One tap from the phone |
| settings.bank.methods.tamara.name | تمارا | Tamara |
| settings.bank.methods.tamara.hint | قسّمها على 4 دفعات بدون فوائد · تستلمون المبلغ كامل | Split in 4, interest-free · you get the full amount |
| settings.bank.methods.payAtClinic.name | الدفع بالعيادة | Pay at clinic |
| settings.bank.methods.payAtClinic.hint | كاش أو شبكة · عمولة نبضي تنضاف للفاتورة الشهرية | Cash or card · Nabdi commission goes on the monthly invoice |
| settings.bank.methods.transfer.name | تحويل بنكي للشركات | Bank transfer for companies |
| settings.bank.methods.transfer.hint | للتأمين والعقود · يحتاج موافقة نبضي | For insurers and contracts · needs Nabdi approval |
| settings.bank.note | تغيير الحساب يحتاج تحقق نبضي خلال يوم عمل، وتسوياتكم تنزل في الحساب الحالي لين يتأكد الجديد. | Changing the account needs a Nabdi check within 1 working day; settlements keep going to the current account until the new one is confirmed. |

**Numbers shown**
- IBAN masked `SA•• •••• •••• •••• 4417` (bidi-wrapped with LRE/PDF `‪…‬` in both languages) — same last 4 as Finance (Wave 5).
- Last settlement 18,545.00 SAR on 4 Rajab — same amount as Finance "Paying today 18,545.00" (week 26 Jumada II → 3 Rajab). Next 5,250.00 SAR on 11 Rajab "(estimate)" — same as Finance "Collecting this week 5,250.00 · paid Sun 11 Rajab".
- mada = 61% of payments.
- Steps 1–3; verification "within 1 working day".

**Actions**
- «غيّر الحساب» / Change account → **OPEN_OVERLAY 2029:8317** (Dialog · Change bank) — prototype, AR.
- Method switches → toggle immediately (Switch = "settings that apply immediately"; inferred). Probably fires the "bank" toast? No — see Toasts: the bank toast is about the change request.
- Bank transfer switch is disabled ("needs Nabdi approval") — no action; in code render disabled with the hint as the reason.
- Sub-nav per Shared.

**Button order:** single button per card.

**INCONSISTENT / UNSURE**
- **Holder name differs from Finance (Wave 5)**: here «شركة طيبة للخدمات الطبية» / "Taiba Medical Services Co."; Finance bank card says «شركة طيبة الطبية» / "Taiba Medical Co.". Pick one for the seed (lead decision).
- **Last settlement date**: Finance showed the 18,545.00 settlement as "Paying today" (Sunday); here it already "arrived" on 4 Rajab. Finance's week ran to 3 Rajab, paid on the Sunday after → 4 Rajab is consistent if "today" = 4 Rajab. OK.
- Finance bank note said «تغيّره من بيانات المنشأة › الحساب البنكي والتحصيل» / "Settings › Bank & collection" — this page is the target; link it.
- Apple Pay icon layer is named `Icon / setting-2` but renders the `card` glyph → use `card` (or an Apple Pay mark) in code; flag as Figma naming slip.
- AR switch rendering: AR uses the Dir=RTL variants (per DS: On thumb on the left in RTL). In the screenshot the On switches sit at the far left of each row. Code: shadcn Switch with `dir` handles this.
- Card heights AR 584 vs EN 592 (fixed per language; equal within each row — OK).
- No toast for method switches is drawn.

---

### Notification settings (AR 1440 2025:4511 / AR 768 2025:5195 / EN 1440 2031:19212 / EN 768 2031:20079)

**Layout (1440)**
- **Section head**: title + description + **Section actions = Mine / Whole facility toggle**. Control type: **two sm (32) Buttons acting as a 2-option toggle** — the active option is **Secondary** (purple-soft bg, secondary-foreground), the inactive one is **Outline**. Not the Tabs/Segmented component. "Mine" is active in both AR and EN. AR: «إشعاراتي» rightmost, «للمنشأة كلها» to its left; EN: Mine · Whole facility (left→right). Code: a 2-item toggle group (ToggleGroup is not in the DS list → use Tabs Segmented or two Buttons with `aria-pressed`; lead to decide — see missing-from-DS).
- **Notification matrix** (card, radius-xl 14, overflow clip, shadow-sm):
  - Table head (muted bg, px 16 py 10): «الإشعار»/Notification (flex 1) + 4 channel columns, each 96 wide centred: Portal · SMS · WhatsApp · Email. **AR frame is NOT mirrored** (see INCONSISTENT): the name column sits on the LEFT (text right-aligned inside it), channel columns run left→right Portal · SMS · WhatsApp · Email, and group headings sit at the left edge. Code must mirror properly: in AR name column on the right, Portal next to it, Email leftmost.
  - **Group rows** (muted/50 bg, px 16 py 8, Label sm foreground): Bookings, Home care, Finance, Reviews, Security.
  - **Event rows** (border-top, px 16 py 12): name Body sm + 4 Switch sm (28×16) centred in each column.
  - **Locked cells** = Switch **On + Disabled** (muted purple). No lock icon, no tooltip — the lock is explained only by the note under the table.
- **Lock note** (caption 12 muted, under the matrix).
- **Notif cards row** (2 equal cards, gap 16, fixed h 218 AR / 202 EN): **Quiet hours** card (first in reading order: right in AR, left in EN) + **Contact** card «وين نوصلك»/Where we reach you.
  - Quiet hours: Card head = title + **Switch sm On** (AR: switch at the far left; EN: far right); description; Field pair of two **Select** (default 36) fields: From / To. Reading order From → To (AR: «من» right, «إلى» left).
  - Contact: title; 3 label/value rows; caption note.
- **No Save / Reset buttons are drawn** — switches "apply immediately" per the DS Switch description.
- **768:** see "768 notes".

**Matrix — every switch (identical in AR and EN)**

| group | event (AR) | event (EN) | Portal | SMS | WhatsApp | Email |
|---|---|---|---|---|---|---|
| Bookings | حجز نبضي جديد بانتظار ردك | New Nabdi booking awaiting your reply | **On, locked** | **On, locked** | On | On |
| Bookings | إلغاء أو تعديل حجز | Booking cancelled or changed | On | Off | On | Off |
| Bookings | مريض ما حضر | Patient no-show | On | Off | Off | Off |
| Home care | زيارة متأخرة | Visit running late | On | On | On | Off |
| Home care | المريض وافق أو رفض البديل | Patient answered a substitute request | On | Off | On | Off |
| Finance | تسوية انصرفت | Settlement paid | On | Off | Off | On |
| Finance | طلب استرداد جديد | New refund request | On | On | Off | On |
| Reviews | تقييم جديد | New review | On | Off | Off | Off |
| Reviews | نتيجة بلاغ | Report outcome | On | Off | Off | On |
| Security | دخول من جهاز جديد | Sign-in from a new device | **On, locked** | **On, locked** | Off | Off |

Totals: 10 events × 4 channels = 40 switches; 4 locked (all On); 22 On in total (incl. locked), 18 Off.

**DS components seen**
- Button sm Secondary + Outline (as toggle)
- Switch sm: On/Default, Off/Default, On/Disabled (Dir RTL/LTR variants)
- Select (default 36, Filled) ×2
- Card; matrix is custom rows (not the Table component — a grid with group rows). Code could use `ui/table.jsx` with group header rows, or plain grid; `portal/permissions-matrix.jsx` (PermissionsMatrix) is the closest existing pattern (rows × columns of toggles with group headings) — reuse if it fits.

**Icons:** only nav icons; Select chevron (`arrow-down-2`).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.notifications.title | الإشعارات | Notifications |
| settings.notifications.desc | وش يوصلك وعلى أي قناة | What reaches you, and where |
| settings.notifications.scope.mine | إشعاراتي | Mine |
| settings.notifications.scope.facility | للمنشأة كلها | Whole facility |
| settings.notifications.col.event | الإشعار | Notification |
| settings.notifications.col.portal | البوابة | Portal |
| settings.notifications.col.sms | رسالة نصية | SMS |
| settings.notifications.col.whatsapp | واتساب | WhatsApp |
| settings.notifications.col.email | البريد | Email |
| settings.notifications.group.bookings | الحجوزات | Bookings |
| settings.notifications.event.newNabdiBooking | حجز نبضي جديد بانتظار ردك | New Nabdi booking awaiting your reply |
| settings.notifications.event.bookingChanged | إلغاء أو تعديل حجز | Booking cancelled or changed |
| settings.notifications.event.noShow | مريض ما حضر | Patient no-show |
| settings.notifications.group.homeCare | الرعاية المنزلية | Home care |
| settings.notifications.event.visitLate | زيارة متأخرة | Visit running late |
| settings.notifications.event.substituteAnswered | المريض وافق أو رفض البديل | Patient answered a substitute request |
| settings.notifications.group.finance | المالية | Finance |
| settings.notifications.event.settlementPaid | تسوية انصرفت | Settlement paid |
| settings.notifications.event.refundRequest | طلب استرداد جديد | New refund request |
| settings.notifications.group.reviews | التقييمات | Reviews |
| settings.notifications.event.newReview | تقييم جديد | New review |
| settings.notifications.event.reportOutcome | نتيجة بلاغ | Report outcome |
| settings.notifications.group.security | الأمان | Security |
| settings.notifications.event.newDevice | دخول من جهاز جديد | Sign-in from a new device |
| settings.notifications.lockedNote | المقفلة ما تنطفي: حجوزات نبضي لازم تردون عليها خلال 15 دقيقة، وتنبيهات الأمان تحمي حسابك. | Locked ones stay on: Nabdi bookings need a reply within 15 minutes, and security alerts protect your account. |
| settings.notifications.quiet.title | أوقات الهدوء | Quiet hours |
| settings.notifications.quiet.desc | ما نرسل لك رسائل أو واتساب بهالوقت، إلا حجوزات نبضي الجديدة. | No SMS or WhatsApp in this window, except new Nabdi bookings. |
| settings.notifications.quiet.from | من | From |
| settings.notifications.quiet.fromValue | 11:00 م | 11:00 PM |
| settings.notifications.quiet.to | إلى | To |
| settings.notifications.quiet.toValue | 7:00 ص | 7:00 AM |
| settings.notifications.contact.title | وين نوصلك | Where we reach you |
| settings.notifications.contact.mobile | الجوال | Mobile |
| settings.notifications.contact.mobileValue | 05•• ••• 2290 | 05•• ••• 2290 |
| settings.notifications.contact.whatsapp | واتساب | WhatsApp |
| settings.notifications.contact.whatsappValue | نفس الجوال | Same number |
| settings.notifications.contact.email | البريد | Email |
| settings.notifications.contact.emailValue | sarah@taiba.sa | sarah@taiba.sa |
| settings.notifications.contact.note | تعدّلها من ملفك الشخصي بقائمة المستخدم. | Change them from your profile in the user menu. |

**Numbers shown**
- Nabdi bookings need a reply within **15 minutes** (matches the Bookings countdown in earlier waves).
- Quiet hours 11:00 PM → 7:00 AM, On.
- Mobile masked `05•• ••• 2290` (bidi-wrapped LRE/PDF). Email sarah@taiba.sa (signed-in user = Sarah).
- Matrix counts above.

**Actions**
- Mine / Whole facility → switches the matrix scope (inferred; no prototype link, no "Whole facility" state drawn). Whole facility is presumably owner/admin only.
- Each Switch → toggles immediately (inferred, DS Switch rule). Locked switches do nothing.
- Quiet hours Switch → enables/disables the window; Selects pick times (inferred: 30-min or hourly options; none drawn).
- Contact note "from your profile in the user menu" → user menu › profile (`portal/user-menu.jsx`); not a link in the design.
- No save, no reset, no toast drawn.
- Sub-nav per Shared (Notifications item is the active one here).

**Button order**
- Scope toggle: AR right→left «إشعاراتي» (active, Secondary) · «للمنشأة كلها» (Outline). EN left→right Mine · Whole facility. Active/first option at the start in both.

**INCONSISTENT / UNSURE**
- **AR matrix RTL defect**: the AR 1440 matrix keeps LTR column order (name column on the left with right-aligned text, Portal→Email left→right, group headings «الحجوزات» etc. at the LEFT edge). Do not copy — build one table with `dir` so AR mirrors (name right, Portal … Email leftward, group headings right-aligned).
- **Whole facility state is not drawn** (which rows / who can edit). Code must invent; flag to lead.
- **Locked rows have no lock icon/tooltip**: only the disabled-On switch + the note. Consider aria-label/tooltip from the note text.
- Quiet-hours description says "no SMS or WhatsApp … except new Nabdi bookings", but the Security row also has SMS locked On — does quiet hours suppress the new-device SMS? Not stated.
- Quiet hours times are a **Select**, not a time picker (DS `nabdi/time-slot-picker.jsx` exists but is for slots). Keep Select per design.
- Card heights AR 218 vs EN 202 (fixed per language; equal within row — OK).
- Arabic «المقفلة ما تنطفي» — conversational, OK. No formal «تم».

---

### Booking channels (AR 1440 2025:5723 / AR 768 2025:6212 / EN 1440 2031:20786 / EN 768 2031:21518)

**Layout (1440)**
- **Section head**: title + description, **no section actions**.
- **Channel cards row**: 3 equal cards (gap 16, fixed h 353, p 24, gap 12). Reading order: **Book through Nabdi · Online booking · Walk-in** (AR right→left, EN left→right). Each card:
  - Card head: Icon tile 40 (accent, radius-lg, icon 20) + title (Title 18).
  - Description (Body sm muted).
  - Stat line (Label sm, **primary** colour): "N bookings in 30 days · X% of all".
  - 2 label/value fact rows (justify-between).
  - Online card only: **Embed code** box (muted bg, radius-md 8, px 10 py 8): URL text (Inter 12) + **Outline sm** "Copy" button with `copy` icon. AR: URL on the left, «انسخ» on the right (row not mirrored); EN: Copy button on the LEFT, URL on the right.
  - Flex spacer, then **Channel foot** (border-top, pt 12): label «القناة شغّالة»/"Channel on" + Switch sm On (AR: switch far left; EN: far right).
- **Channels by branch** table (card, radius-xl, overflow clip, shadow-sm): head row (muted bg) Branch (flex 1) + 3 columns 150 wide centred: Nabdi · Online · Walk-in; 3 branch rows (border-top, px 16 py 12), each cell a Switch sm. Sharaie row has a caption under the branch name.
- **Channel note**: Alert info tone (info-soft bg, info border, `info-circle`).
- **768:** see "768 notes".

**Per-branch table — every cell (identical AR/EN)**

| branch (AR) | branch (EN) | Nabdi | Online | Walk-in |
|---|---|---|---|---|
| فرع العزيزية | Al Aziziyah branch | On | On | On |
| فرع النسيم | Al Naseem branch | On | On | On |
| فرع الشرائع — «متوقف مؤقتًا في نبضي لين 10 رجب» | Al Sharaie branch — "Paused on Nabdi until 10 Rajab" | **Off** (Default state, not disabled) | On | On |

Channel-card switches: all 3 On.

**DS components seen**
- Card ×3 + table card; Icon tile; Switch sm (On/Off, Default); Button Outline sm with icon (Copy); Alert info.
- `portal/channel-badge.jsx` / `portal/channel-rows.jsx` exist (Nabdi/Online/Walk-in channel naming from earlier waves) — reuse channel names/icons from there.

**Icons:** magic-star (Nabdi), global (Online), profile-2-user (Walk-in), copy, info-circle.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.channels.title | قنوات الحجز | Booking channels |
| settings.channels.desc | من وين يحجز المرضى عندكم، ولكل فرع | Where patients book with you, per branch |
| settings.channels.nabdi.title | احجز عن طريق نبضي | Book through Nabdi |
| settings.channels.nabdi.desc | تطلعون في بحث نبضي وتطبيقه، والمريض يدفع مقدم. | You show in Nabdi search and app, and the patient pays upfront. |
| settings.channels.nabdi.stat | 1,912 حجز بآخر 30 يوم · 58% من الكل | 1,912 bookings in 30 days · 58% of all |
| settings.channels.nabdi.reply.label | الرد | Reply |
| settings.channels.nabdi.reply.value | خلال 15 دقيقة | Within 15 min |
| settings.channels.nabdi.commission.label | العمولة | Commission |
| settings.channels.nabdi.commission.value | 10% | 10% |
| settings.channels.online.title | الحجز أونلاين | Online booking |
| settings.channels.online.desc | زر حجز في موقعكم يفتح مواعيدكم المتاحة. | A booking button on your website showing your free slots. |
| settings.channels.online.stat | 890 حجز بآخر 30 يوم · 27% من الكل | 890 bookings in 30 days · 27% of all |
| settings.channels.online.commission.label | العمولة | Commission |
| settings.channels.online.commission.value | بدون | None |
| settings.channels.online.payment.label | الدفع | Payment |
| settings.channels.online.payment.value | مقدم أو بالعيادة | Upfront or at the clinic |
| settings.channels.online.embed | nabdi.sa/w/taiba | nabdi.sa/w/taiba |
| settings.channels.online.copy | انسخ | Copy |
| settings.channels.walkIn.title | الحضور المباشر | Walk-in |
| settings.channels.walkIn.desc | الاستقبال يسجل الحجز من البوابة ويطلع بالجدول. | Front desk books it in the portal and it joins the schedule. |
| settings.channels.walkIn.stat | 495 حجز بآخر 30 يوم · 15% من الكل | 495 bookings in 30 days · 15% of all |
| settings.channels.walkIn.commission.label | العمولة | Commission |
| settings.channels.walkIn.commission.value | بدون | None |
| settings.channels.walkIn.payment.label | الدفع | Payment |
| settings.channels.walkIn.payment.value | بالعيادة | At the clinic |
| settings.channels.channelOn | القناة شغّالة | Channel on |
| settings.channels.table.branch | الفرع | Branch |
| settings.channels.table.nabdi | نبضي | Nabdi |
| settings.channels.table.online | أونلاين | Online |
| settings.channels.table.walkIn | حضور مباشر | Walk-in |
| settings.channels.branch.aziziyah | فرع العزيزية | Al Aziziyah branch |
| settings.channels.branch.naseem | فرع النسيم | Al Naseem branch |
| settings.channels.branch.sharaie | فرع الشرائع | Al Sharaie branch |
| settings.channels.branch.sharaie.pausedNote | متوقف مؤقتًا في نبضي لين 10 رجب | Paused on Nabdi until 10 Rajab |
| settings.channels.note | لو قفلتوا قناة، الحجوزات اللي فيها تظل زي ما هي، بس ما ينفتح فيها مواعيد جديدة. | Turning a channel off keeps its existing bookings; it just stops new ones. |

**Numbers shown**
- Last 30 days: Nabdi 1,912 (58%), Online 890 (27%), Walk-in 495 (15%). Sum 3,297; percents round correctly (58.0 / 27.0 / 15.0) and total 100%.
- Nabdi reply within 15 minutes; Nabdi commission 10%; Online and Walk-in commission none (matches Contract page: website 0%, walk-in 0%).
- Sharaie paused on Nabdi until 10 Rajab (ties to the Wave-? "Pause" feature — `portal/pause-dialog.jsx` / `paused-banner.jsx`).
- Embed URL nabdi.sa/w/taiba.

**Actions**
- «انسخ» / Copy → copies the embed link → **OPEN_OVERLAY 2029:9832** (the "copied" toast) — prototype, AR.
- Channel-card switch → turns the channel on/off for all branches (inferred). Per-branch switches → per branch (inferred). No confirm dialog drawn for turning a channel off; note explains the consequence.
- Sharaie × Nabdi Off: drawn as a normal Off switch — turning it On presumably ends the pause early (inferred; not drawn). Caption is the only "copy" for that cell (under the branch name, not in the cell).
- Breadcrumb → 2019:55 (Settings / Facility info). Language switch → EN 2031:20786. Rail/sidebar Notifications → 2026:5575, Settings → 2019:55, Help → 2027:6668.
- Sub-nav per Shared.

**Button order:** single Copy button.

**INCONSISTENT / UNSURE**
- **EN Online card overflows**: at fixed h 353 the EN Online card's "Channel on" foot is clipped at the bottom (embed box + 2-line stat push it down). Code: let cards grow / use equal-height grid, not fixed height.
- **AR branch table not mirrored** (same defect as the Notification matrix): Branch column on the LEFT with right-aligned text, columns Nabdi → Walk-in run left→right. In code mirror it (Branch right, Nabdi next to it, Walk-in leftmost).
- Embed box order differs: AR URL-left / button-right; EN button-left / URL-right — neither follows "button at the end". Pick one rule (suggest URL at start, Copy at end, mirrored).
- Channel cards switch is the master; per-branch Nabdi for Sharaie is Off while the master Nabdi switch is On — code should allow master On + branch Off.
- Column header "Walk-in" in AR table is «حضور مباشر» while the card title is «الحضور المباشر» (with article) — minor, keep as drawn.
- The pause «لين 10 رجب» uses Hijri, consistent with Hijri default.

---

### 768 notes (all 4 screens; screenshots in `figma\contract-*-768.png`, `bank-*-768.png`, `notifset-*-768.png`, `channels-*-768.png`)

Common to all 4 at 768:
- Rail sidebar (64): right in AR, left in EN. Header: breadcrumb + "Accepting bookings" switch chip + language button + bell (dot) + avatar. **Breadcrumb copy differs by language**: AR «الرئيسية › بيانات المنشأة», EN "Home › Settings" (pass A / shell owner to reconcile; AR «بيانات المنشأة» ≠ EN "Settings").
- The Settings nav card is replaced by a **«القسم» / "Section" Select** (full width, Filled) whose value is the current section name: «العقد والعمولة»/"Contract & commission", «الحساب البنكي والتحصيل»/"Bank & collection", «الإشعارات»/"Notifications", «قنوات الحجز»/"Booking channels". Use `nabdi/responsive-select.jsx` or `ui/select.jsx`.
- All 2- and 3-card rows **stack to one column**, full width; no copy is dropped or shortened. No 768-only strings → no extra get_design_context needed.

Per screen:
- **Contract 768:** section head keeps the Outline sm "Download contract" button beside the title (EN: description wraps to 2 lines). Stack order: Contract card → Manager card → Commission card → Example. Manager buttons stay inline (AR «اطلب تعديل» rightmost then «راسله»; EN Message · Request a change).
- **Bank 768:** Settlement account card → How patients pay card → note. Change account button stays at the card's start.
- **Notifications 768:** scope toggle stays top-end beside the title. Matrix keeps all 4 channel columns (narrower; EN "WhatsApp" fits). **AR 768 matrix has the same non-mirrored column order** as 1440 (name column left, group headings at the left). Quiet hours card → Contact card stacked; quiet hours From/To Selects stay side by side.
- **Booking channels 768:** Nabdi → Online → Walk-in cards stacked (no overflow at 768; EN Online card's foot is fully visible). Branch table keeps 3 switch columns; **AR 768 table still not mirrored**. In AR 768 the On switches show thumb at the left (RTL variant) — correct.

---

### Overlay · Dialog · Change bank (AR 2029:8317 / EN 2031:28500) — screenshot `figma\dialog-changebank-ar.png`

**Layout:** Dialog card 536 wide (radius-xl 14, p 24, gap 20, shadow-lg). Header = title (Title 18) + description (Body sm muted) + Close icon button 32 (`nabdi-x`) at the end (AR: X at the top-left; EN: top-right). Body (gap 16): 4 fields + warning Alert. Footer: 2 Buttons default (36).

**Fields (all drawn in ONE state: Filled; no empty/error/loading states drawn)**

| # | field | control | value drawn | helper under it |
|---|---|---|---|---|
| 1 | الآيبان الجديد / New IBAN | **Input** (default 36, full width) — plain DS Input, no mask component | `SA44 1000 0000 1234 5678 9012` (LTR in both) | «البنك: البنك الأهلي السعودي» / "Bank: Saudi National Bank" (bank detected from IBAN; code 10 = SNB — correct) |
| 2 | اسم صاحب الحساب / Account holder | **Input** (Filled) | «شركة طيبة للخدمات الطبية» / "Taiba Medical Services Co." | «لازم يطابق السجل التجاري» / "Must match the commercial registration" |
| 3 | خطاب البنك / Bank letter | **Uploaded-file row** (border, radius-lg 10, px 12 py 10): `document-text` 18 + file name + Outline icon-sm 32 **Remove** (`trash`). No dropzone/empty state drawn. | «خطاب البنك (PDF) · 240 ك.ب» / "Bank letter (PDF) · 240 KB" | — |
| 4 | رمز التحقق / Verification code | **Input OTP**, 6 slots 44×48, digits LTR | `4 8 2 9 1 6` (same both langs) | «أرسلناه لجوال المالك اللي آخره 2290» / "Sent to the owner’s mobile ending 2290" |

- **Alert warning** (warning-soft bg, warning border, `danger` icon): «تسوية 11 رجب تنزل في الحساب الحالي. الجديد يبدأ بعد ما يتحقق منه نبضي.» / "The 11 Rajab settlement goes to the current account. The new one starts after Nabdi verifies it."
- **No stepper** inside the dialog — the 3 steps live on the Bank card; the dialog shows all fields at once (OTP already filled → implies the code was sent when the dialog opened, or after IBAN entry; no "Send code"/"Resend" control drawn).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| settings.bank.dialog.title | غيّر حساب التسويات | Change the settlement account |
| settings.bank.dialog.current | الحساب الحالي: مصرف الراجحي، آخره 4417 | Current: Al Rajhi Bank, ending 4417 |
| settings.bank.dialog.iban.label | الآيبان الجديد | New IBAN |
| settings.bank.dialog.iban.value | SA44 1000 0000 1234 5678 9012 | SA44 1000 0000 1234 5678 9012 |
| settings.bank.dialog.iban.bankDetected | البنك: البنك الأهلي السعودي | Bank: Saudi National Bank |
| settings.bank.dialog.holder.label | اسم صاحب الحساب | Account holder |
| settings.bank.dialog.holder.value | شركة طيبة للخدمات الطبية | Taiba Medical Services Co. |
| settings.bank.dialog.holder.hint | لازم يطابق السجل التجاري | Must match the commercial registration |
| settings.bank.dialog.letter.label | خطاب البنك | Bank letter |
| settings.bank.dialog.letter.file | خطاب البنك (PDF) · 240 ك.ب | Bank letter (PDF) · 240 KB |
| settings.bank.dialog.otp.label | رمز التحقق | Verification code |
| settings.bank.dialog.otp.hint | أرسلناه لجوال المالك اللي آخره 2290 | Sent to the owner’s mobile ending 2290 |
| settings.bank.dialog.warning | تسوية 11 رجب تنزل في الحساب الحالي. الجديد يبدأ بعد ما يتحقق منه نبضي. | The 11 Rajab settlement goes to the current account. The new one starts after Nabdi verifies it. |
| settings.bank.dialog.cancel | إلغاء | Cancel |
| settings.bank.dialog.submit | أرسل للتحقق | Submit for review |

**Actions (prototype, AR):** Close X → CLOSE_OVERLAY; «إلغاء» → CLOSE_OVERLAY; «أرسل للتحقق» → **SWAP_OVERLAY 2029:9766** (bank toast). Remove-file icon → clears the file (inferred; shows an upload control not drawn).

**Footer button order:** AR (footer aligned to the left/end): «إلغاء» (Outline) on the left, «أرسل للتحقق» (Primary) to its right → primary is the rightmost of the pair ✔ RTL rule. EN (aligned right/end): Cancel · Submit for review (primary rightmost) ✔.

**DS components:** Dialog (`ui/dialog.jsx` / `nabdi/responsive-dialog.jsx` → Sheet at 768), Icon Button (close, remove), Input ×2, Input OTP (`nabdi/otp-field.jsx` / `ui/input-otp.jsx`), Field (`ui/field.jsx`) for label+helper, Alert warning, Button Outline + Primary. **File-upload row has no DS component** (missing — see below).

**INCONSISTENT / UNSURE**
- **AR bank-letter row is not mirrored**: `document-text` icon sits at the far LEFT and the trash button right next to the file name (row order icon · name · trash, LTR). EN is icon · name · … trash at the right. Code: file icon at start, remove at end, mirrored.
- AR primary «أرسل للتحقق» ("send for verification") vs EN "Submit for review" — meaning close enough, keep both as drawn.
- AR description uses bidi-wrapped `‪4417‬`.
- Holder value again «شركة طيبة للخدمات الطبية» (matches the Bank page, differs from Finance Wave 5 «شركة طيبة الطبية»).
- No validation/error/disabled-submit states drawn (e.g. invalid IBAN, holder mismatch, wrong OTP, missing letter). Code must invent; flag.
- Body is not scrollable in the drawing (dialog height 696 fits at 1440). At 768 use Sheet/responsive dialog.

---

### Toasts (AR / EN)

| toast | node AR / EN | tone / icon | title AR | title EN | body AR | body EN | triggered by |
|---|---|---|---|---|---|---|---|
| bank | 2029:9766 / 2031:29052 | **info** (info-soft circle, `info-circle`) | وصلنا طلب تغيير الحساب | Account change received | نتحقق خلال يوم عمل ونبلغك | We’ll check within 1 working day and tell you | Change bank dialog → «أرسل للتحقق» (SWAP_OVERLAY) |
| copied | 2029:9832 / 2031:29100 | **success** (success-soft circle, `tick-circle`) | انتسخ الكود | Code copied | حطه في صفحة الحجز بموقعكم | Paste it on your website’s booking page | Booking channels → «انسخ» (OPEN_OVERLAY) |

- Toast = Sonner via `nabdi/notify.js` (`notify.info` / `notify.success`), 360 wide, popover bg, radius-xl, shadow-lg; 5 s; bottom-end on desktop. AR icon at the right, EN at the left.
- **UNSURE:** copied toast says "Code copied" / «انتسخ الكود», but the box shows and copies a **link** (`nabdi.sa/w/taiba`), not an embed code. Either the copy should be the embed snippet (the layer is named "Embed code") or the toast should say "Link copied". Flag to lead.
- Keys: `settings.bank.toast.title/body`, `settings.channels.toast.copied.title/body`.

---

### DS components → code map (this pass)

| Figma | code |
|---|---|
| Settings nav (SubNav items) | `portal/section-nav.jsx` (SectionNav); 768 → Select «القسم» (`nabdi/responsive-select.jsx` / `ui/select.jsx`) |
| Card | `ui/card.jsx` |
| Badge Soft Success | `ui/badge.jsx` (variant success, soft className) |
| Button default/Outline/Secondary sm & default; Icon Button | `ui/button.jsx` |
| Avatar Initials | `ui/avatar.jsx` |
| Switch sm (On/Off/Disabled) | `ui/switch.jsx` |
| Select (quiet hours) | `ui/select.jsx` (or `nabdi/responsive-select.jsx`) |
| Alert (default / info / warning) | `ui/alert.jsx` |
| Input | `ui/input.jsx` + `ui/field.jsx` |
| Input OTP | `nabdi/otp-field.jsx` (wraps `ui/input-otp.jsx`) |
| Dialog | `ui/dialog.jsx` / `nabdi/responsive-dialog.jsx` |
| Toast | `ui/sonner.jsx` + `nabdi/notify.js` |
| Notification matrix / branch-channel table | closest: `portal/permissions-matrix.jsx` or `ui/table.jsx` with group rows |
| Label/value rows ("Money row") | plain markup; maybe `portal/list-row.jsx` / `summary-box.jsx` |
| Channel names | `portal/channel-badge.jsx`, `portal/channel-rows.jsx` |

**Missing from DS (no code component):**
- **Icon tile** (40×40 accent square, radius-lg, icon 20) — used on Bank (bank, 6 methods) and Booking channels (3). Check whether an earlier wave already made one inside `portal/*`; otherwise add a tiny `IconTile`.
- **Two-option toggle** (Mine / Whole facility) drawn as Secondary+Outline buttons — no ToggleGroup in DS; decide Tabs Segmented vs buttons with `aria-pressed`.
- **Uploaded-file row** (file icon + name·size + remove icon button) and its empty/upload state — no FileUpload/Dropzone component.
- **Numbered steps list** (round 22 number chips + caption) in the Bank card — no component (`nabdi/stepper.jsx` is a different, horizontal stepper).
- **Copy-link field** (muted box + URL + Copy button) — no CopyField component.

---

### Read log

- **get_design_context (1440 Content):** Contract AR 2024:3731 + EN 2031:16683; Bank AR 2024:4618 + EN 2031:17925; Notifications AR 2025:4760 + EN 2031:19215; Booking channels AR 2025:5972 + EN 2031:20789. All returned full code (no metadata fallback).
- **get_design_context (overlays):** Dialog Change bank AR 2029:8317 + EN 2031:28500; toasts bank AR 2029:9766 + EN 2031:29052; copied AR 2029:9832 + EN 2031:29100.
- **get_interaction_context:** Contract Content 2024:3731; Bank Content 2024:4618; Notifications Content 2025:4760; Booking channels frame 2025:5723; Dialog 2029:8317.
- **get_screenshot (768, saved + viewed):** contract-ar/en-768, bank-ar/en-768, notifset-ar/en-768, channels-ar/en-768; dialog-changebank-ar.png (AR overlay). EN overlay seen via design-context render only.
- **Not read:** overlay 2029:8528 (target of "Request a change") — not in this pass's list. No rate limits hit.
### 2.3 Pass C · Notifications (All / Unread / Empty) + Help + overlays and toasts

What was read (file C `WgW8TmYfbGcn6XhGnMy2Ux`, page 2002:4):
- **get_design_context**
  - Content nodes: Notifications All AR 2026:5824 and EN 2031:22100; Unread AR 2026:6916; Help AR 2027:6917 and EN 2031:24754; Empty AR 2029:10663 and EN 2031:26949.
  - Overlays: Dialog Support AR 2029:8528 and EN 2031:28587; Sheet Article AR 2029:8681 and EN 2031:28660; Alert Not me AR 2029:9512 and EN 2031:28910.
  - All 10 listed toasts, plus 2 toasts that were **not in the brief** but are prototype targets: **Toast · resent** AR 2029:9722 and EN 2031:29009.
- **get_interaction_context** (prototype links)
  - Frames: AR All 2026:5575, AR Unread 2026:6667, EN All 2031:22097, AR Help 2027:6668, EN Help 2031:24751, AR Empty 2029:10414.
  - Overlays: AR Dialog Support, AR Sheet, AR Alert.
- **get_screenshot**, saved to `map6\figma\` and viewed:
  - `notif-all-ar-1440.png` (full frame, for the header and sidebar)
  - `notif-all-ar-768.png`, `notif-all-en-768.png`
  - `notif-unread-ar-768.png`, `notif-unread-en-768.png`
  - `help-ar-768.png`, `help-en-768.png`
- **Seen only as the inline image from get_design_context, not saved as PNGs:** AR overlays (Dialog Support, Sheet Article, Alert Not me), AR Empty, AR Unread 1440, AR Help 1440.
- **Not read**
  - EN Unread Content 2031:23526. It has the same 5 rows as EN All "Today", confirmed by the EN Unread 768 screenshot.
  - Interaction context on the EN Unread / EN Empty frames and the EN overlays. Assume they mirror AR (same targets with EN ids).
  - Frame 2025:4511 (AR) / 2031:19212 (EN), the target of «إعدادات الإشعارات». Its name was not read. **Inferred**: Settings › Notifications preferences (Pass A/B frame).
- No rate limit was hit.

---

### Shell / header (from `notif-all-ar-1440.png`, EN 768 screenshots)

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.notifications (current) | الإشعارات | Notifications |
| crumb.help (current) | المساعدة | Help |
| header.accepting | تستقبل حجوزات | Accepting bookings |
| header.search.placeholder | دوّر على مريض، حجز أو فاتورة | (EN 1440 not screenshotted; search hidden at 768) |
| header.search.kbd | ⌘K | ⌘K |
| header.langSwitch | English | العربية |

**Sidebar (AR 1440)**
- Group «العمل اليومي»: الرئيسية · الحجوزات **4** · الجدول والتوفر · الرعاية المنزلية **3**.
- Group «الخدمات والمال»: الخدمات والأسعار · المالية والتسويات · التقييمات **2**.
- Group «النظام»: **الإشعارات 5** (active; the counter is a solid primary badge when active) · بيانات المنشأة · المساعدة.
- User card: «سارة العتيبي / مديرة النظام», avatar «سع».
- The header bell has a red dot.

**Sidebar counter = Unread tab count = 5**, and the "mark all read" toast also says 5. These all match.

**At 768**
- The sidebar becomes the rail. It has no counters.
- The header search field is hidden.
- The crumb stays `Home › Notifications` / `Home › Help` (2 levels, no collapse).

**Prototype (shell)**
- Sidebar Notifications → AR All 2026:5575.
- Sidebar Settings → 2019:55 (EN 2031:8469).
- Sidebar Help → Help 2027:6668 (EN 2031:24751).
- Language switch → the matching frame in the other language.
- In Unread and Empty, the crumb "Breadcrumb" click → AR All. **INCONSISTENT**: the current crumb «الإشعارات» is clickable there.

---

### Notifications · All (AR 1440 2026:5575 / AR 768 2026:6204 / EN 1440 2031:22097 / EN 768 2031:22899)

**Layout 1440**
- **No page-title block** (compact page top). The Tabs row comes first:
  - Segmented glass Tabs: «الكل» (active) · «غير المقروءة · 5». In AR "All" is rightmost; in EN "All" is leftmost.
  - **Page actions** sit at the opposite end: Outline default 36 «إعدادات الإشعارات» (icon setting-2) and Primary default 36 «علّم الكل مقروء» (icon tick-circle).
  - In AR the primary is to the right of the outline (primary rightmost in the group). The group is at the far left.
  - In EN the order is outline, then primary, with the group at the far right.
- **Day headings**: muted Label sm, full width, aligned to start.
- **Day groups**: one Card per group (radius-xl, border, shadow-sm) holding rows split by border-t separators.
- **Row** (padding 20/14, gap 12). In AR, right→left: Icon tile 40 (radius-lg, tone background, icon 20) · Text column (title / meta / time·source) · End group (unread dot 8 + optional action Button sm 32). In EN the order is the same but left→right: tile, text, then dot and button at the far right. In EN the dot comes before the button; in AR the button is at the outer edge and the dot sits next to it.
- **Unread rows**
  - Background accent ~35% (`--accent` #f6f2fc59).
  - Title in **Medium** (Label 16).
  - Dot in primary.
- **Read rows**
  - Plain card background.
  - Title in **Regular** (Body 16).
  - The dot keeps its 8 px slot but is filled with the card colour, so it is invisible.

**Layout 768** (AR and EN screenshots)
- Rail, no counters.
- **Page actions collapse to ONE round icon-only primary button** (tick-circle = mark all read). **"Notification settings" is dropped at 768.**
- Tabs keep "Unread · 5".
- Rows keep every action button.
- In EN, long meta lines wrap to 2 lines (booking row, refund row "…within 2 / days").
- In AR the meta lines still fit on one line.

**Rows (All). The Unread tab = the 5 "Today" rows only**

| # | group | id/name in Figma | icon · tile tone | unread? | action (variant) | points at | target route (inferred; no prototype link unless stated) |
|---|---|---|---|---|---|---|---|
| 1 | Today | Notif · Booking | calendar-1 · accent (primary) | yes | «رد على الطلب» / "Reply to request" — **Primary sm** | Nabdi booking request (Salma Al-Shehri, Dermatology visit, Sun 11 Rajab 4:30 PM, 12 min left) | `/bookings` with the request's pending-reply view/sheet |
| 2 | Today | Notif · Late visit | routing-2 · warning-soft | yes | «تابع الزيارة» / "Track visit" — Outline sm | home visit to Munira Al-Ghamdi, staff Nawaf (no NB-HV id drawn) | `/home-care` visit detail / live tracking |
| 3 | Today | Notif · Review | star-1 · warning-soft | yes | «رد» / "Reply" — Outline sm | 2-star review by Fahd S. (Teeth cleaning) | `/reviews` → that review's reply |
| 4 | Today | Notif · Settlement | wallet-money · success-soft | yes | «شوف التسوية» / "View settlement" — Outline sm | settlement week 26 Jumada II → 3 Rajab, 18,545.00 | `/finance` settlement detail (the "Settlement 26 Jumada II" detail from Pass A) |
| 5 | Today | Notif · Refund | empty-wallet · accent | yes | «راجع الطلب» / "Review request" — Outline sm | refund request Munira Al-Ghamdi 150.00 | `/finance` Payments & refunds tab → that request |
| 6 | Yesterday | Notif · Conflict | warning-2 · destructive-soft | no | «حل التعارض» / "Resolve" — Outline sm | schedule conflict, Dr. Khalid Al-Mutairi, Tue 6 Rajab, Al Aziziyah vs Al Malaz | `/schedule` (conflict view for that doctor/day) |
| 7 | Yesterday | Notif · Service | shield-tick · success-soft | no | none | service "IV drip at home" approved | `/services` (row click, inferred) |
| 8 | Yesterday | Notif · Sign-in | lock · accent | no | «مو أنا» / "Not me" — Outline sm | sign-in from a new device (Sarah Al-Otaibi, Chrome on Windows, Riyadh) | **prototype: OPEN_OVERLAY Alert Not me** 2029:9512 / EN 2031:28910 |
| 9 | Earlier | Notif · Invite | user-add · accent | no | «أرسلها مرة ثانية» / "Resend invite" — Outline sm | user invite (Hind Al-Shammari) | **prototype: OPEN_OVERLAY Toast · resent** 2029:9722 / EN 2031:29009 (row click → `/settings` Users, inferred) |
| 10 | Earlier | Notif · News | info-circle · accent | no | none | "what's new" (turn a module off per branch) | none / `/settings` modules (inferred) |

**DS components seen**
- Tabs + Tab Trigger (Segmented glass) → `ui/tabs`
- Button (Primary default, Outline default, Primary sm, Outline sm; round icon-only at 768) → `ui/button`
- Card → `ui/card`
- **Notification row: no DS component** (closest is `portal/list-row.jsx`; check fit)
- Icon tile (40, tone backgrounds) → no shared component (repeated in Help)
- Unread dot → none (plain span)

**Icons**: setting-2, tick-circle, calendar-1, routing-2, star-1, wallet-money, empty-wallet, warning-2, shield-tick, lock, user-add, info-circle.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| notifications.tabs.all | الكل | All |
| notifications.tabs.unread | غير المقروءة · 5 | Unread · 5 |
| notifications.action.settings | إعدادات الإشعارات | Notification settings |
| notifications.action.markAllRead | علّم الكل مقروء | Mark all as read |
| notifications.day.today | اليوم · 4 رجب | Today · 4 Rajab |
| notifications.day.yesterday | أمس · 3 رجب | Yesterday · 3 Rajab |
| notifications.day.earlier | قبل كذا | Earlier |
| notifications.booking.title | حجز نبضي جديد بانتظار ردك | New Nabdi booking awaiting your reply |
| notifications.booking.meta | سلمى الشهري · كشف جلدية · الأحد 11 رجب 4:30 م · باقي 12 دقيقة | Salma Al-Shehri · Dermatology visit · Sun 11 Rajab 4:30 PM · 12 min left |
| notifications.booking.time | قبل 3 دقايق · فرع العزيزية | 3 min ago · Al Aziziyah |
| notifications.booking.action | رد على الطلب | Reply to request |
| notifications.lateVisit.title | زيارة منزلية متأخرة | Home visit running late |
| notifications.lateVisit.meta | نواف · زيارة منيرة الغامدي · متأخر 18 دقيقة | Nawaf · visit to Munira Al-Ghamdi · 18 min late |
| notifications.lateVisit.time | قبل 20 دقيقة · الرعاية المنزلية | 20 min ago · Home care |
| notifications.lateVisit.action | تابع الزيارة | Track visit |
| notifications.review.title | تقييم جديد 2 من 5 | New 2-star review |
| notifications.review.meta | فهد س. · تنظيف أسنان · باقي 20 ساعة للرد | Fahd S. · Teeth cleaning · 20 h left to reply |
| notifications.review.time | قبل ساعة · التقييمات | 1 h ago · Reviews |
| notifications.review.action | رد | Reply |
| notifications.settlement.title | انصرفت تسوية ‎18,545.00 ر.س | Settlement of SAR 18,545.00 paid |
| notifications.settlement.meta | أسبوع 26 جمادى الآخرة إلى 3 رجب · مصرف الراجحي | Week of 26 Jumada II to 3 Rajab · Al Rajhi Bank |
| notifications.settlement.time | 8:05 ص · المالية | 8:05 AM · Finance |
| notifications.settlement.action | شوف التسوية | View settlement |
| notifications.refund.title | طلب استرداد جديد | New refund request |
| notifications.refund.meta | منيرة الغامدي · ‎150.00 ر.س · وافق أو ارفض خلال يومين | Munira Al-Ghamdi · SAR 150.00 · approve or decline within 2 days |
| notifications.refund.time | 7:40 ص · المالية | 7:40 AM · Finance |
| notifications.refund.action | راجع الطلب | Review request |
| notifications.conflict.title | تعارض بالجدول | Schedule conflict |
| notifications.conflict.meta | د. خالد المطيري · الثلاثاء 6 رجب بين العزيزية والملز | Dr. Khalid Al-Mutairi · Tue 6 Rajab, Al Aziziyah and Al Malaz |
| notifications.conflict.time | 9:15 م · الجدول | 9:15 PM · Schedule |
| notifications.conflict.action | حل التعارض | Resolve |
| notifications.service.title | نبضي وافق على خدمة جديدة | Nabdi approved a new service |
| notifications.service.meta | تقطير وريدي بالبيت ‎220.00 ر.س · صارت تطلع للمرضى | IV drip at home SAR 220.00 · now visible to patients |
| notifications.service.time | 4:30 م · الخدمات | 4:30 PM · Services |
| notifications.signin.title | دخول من جهاز جديد | Sign-in from a new device |
| notifications.signin.meta | سارة العتيبي · Chrome على Windows · الرياض | Sarah Al-Otaibi · Chrome on Windows · Riyadh |
| notifications.signin.time | 11:02 ص · الأمان | 11:02 AM · Security |
| notifications.signin.action | مو أنا | Not me |
| notifications.invite.title | هند الشمري ما قبلت الدعوة للحين | Hind Al-Shammari hasn’t accepted the invite yet |
| notifications.invite.meta | الدعوة تنتهي بعد 5 أيام | The invite expires in 5 days |
| notifications.invite.time | 1 رجب · المستخدمون | 1 Rajab · Users |
| notifications.invite.action | أرسلها مرة ثانية | Resend invite |
| notifications.news.title | جديد في البوابة | New in the portal |
| notifications.news.meta | تقدرون الحين تقفلون وحدة عن فرع واحد بدون ما يتأثر الباقي | You can now turn a module off for one branch without affecting the rest |
| notifications.news.time | 29 جمادى الآخرة · نبضي | 29 Jumada II · Nabdi |

Note: the AR amounts carry a hidden U+200E LRM before the digits («‎18,545.00», «‎150.00», «‎220.00»). Keep it, or use `<bdi>`.

**Numbers shown**
- Unread **5** (tab, sidebar badge, toast). It matches the 5 "Today" rows that carry a dot.
- 12 min left on the booking reply (the Nabdi 15-minute rule).
- 18 min late; 20 h left to reply to the review.
- Settlement 18,545.00 SAR. This matches Pass A "Paying today 18,545.00, week 26 Jumada II → 3 Rajab". **INCONSISTENT**: Pass A says that settlement is "Paying today"; here it is already «انصرفت» / "paid" at 8:05 AM. That is plausible on the same day.
- Refund 150.00, 2 days to decide. Pass A says "Refunds: 1 request awaiting you"; this is consistent.
- Service 220.00.
- Invite expires in 5 days.

**Actions**

| element | goes to |
|---|---|
| Tab «غير المقروءة · 5» | **prototype** → Unread 2026:6667 / EN 2031:23523 |
| Tab «الكل» (from Unread or Empty) | **prototype** → All 2026:5575 |
| «إعدادات الإشعارات» | **prototype** NAVIGATE → 2025:4511 (EN 2031:19212). Name not read; **inferred** Settings › Notifications prefs (`/settings` notifications section) |
| «علّم الكل مقروء» | **prototype** OPEN_OVERLAY Toast allread 2029:9788 / EN 2031:29068. Clears the dots, sidebar badge and bell dot; Unread then goes to Empty (inferred) |
| Row 8 «مو أنا» | **prototype** → Alert Not me |
| Row 9 «أرسلها مرة ثانية» | **prototype** → Toast resent |
| Other row buttons / row click | no prototype; see the target column above. Clicking a row marks it read (inferred) |

**Button order**
- Page actions: AR outline «إعدادات الإشعارات» on the left, primary «علّم الكل مقروء» on its right (primary rightmost, correct). EN: outline then primary, at the right end.
- Rows have one button each.

**INCONSISTENT / UNSURE**
- At 768 the "Notification settings" page action is dropped. It is still reachable from Settings only.
- Day labels mix Hijri «4 رجب» with relative times «قبل 3 دقايق». OK per the Hijri-default rule.
- EN row 6 meta uses a comma: "Tue 6 Rajab, Al Aziziyah and Al Malaz". AR says «بين العزيزية والملز» (between …).
- The «Al Malaz» branch is not in DEMO_BRANCHES (aziziyah / naseem / sharaie). **Data contradiction** with the shell branch list.
- The late-visit row has no NB-HV visit id, so the route cannot address a specific visit without adding demo data.
- Row title weight changes with read state (Medium vs Regular). Keep that in code.
- The Today group card in the 1440 and 768 screenshots shows a grey bottom/side shadow strip (the card is clipped), unlike the other group cards. Drawing artefact; ignore.
- The sign-in row is the signed-in user herself (Sarah Al-Otaibi). "Not me" therefore ends a session of her own account.

---

### Notifications · Unread (AR 1440 2026:6667 / AR 768 2026:7120 / EN 1440 2031:23523 / EN 768 2031:24206)

**Layout**
- Same as All, with «غير المقروءة · 5» / "Unread · 5" active.
- Only the "Today · 4 Rajab" heading and its 5 rows (rows 1–5 above, identical copy and actions). No "Yesterday" or "Earlier" groups.
- Page actions are the same (both at 1440; the round mark-all-read icon at 768).

**Actions (prototype)**
- Tab All → 2026:5575.
- Crumb → All.
- Secondary → 2025:4511.
- Primary → Toast allread.
- In the Unread frame the row buttons have no links (not even Not me, which isn't in Unread).

**No new copy.**

---

### Notifications · Empty (AR 1440 2029:10414 / EN 1440 2031:26946) — 1440 only

**Layout**
- Tabs with **"Unread" active and no count**: «غير المقروءة» / "Unread". «الكل» / "All" is inactive.
- Page actions: only the Outline «إعدادات الإشعارات» (with setting-2). **"Mark all as read" is removed** (nothing to mark).
- One full-width Card (py 64) holding the **Empty** block (w 360):
  - icon wrap primary-soft, icon `notification` 24
  - title (Title 18)
  - one line of text
  - Primary default button

**DS**: Tabs, Button, Card, **Empty** → `ui/empty`.

| proposed key | AR | EN |
|---|---|---|
| notifications.tabs.unreadNoCount | غير المقروءة | Unread |
| notifications.empty.title | ما عندك شي جديد | You’re all caught up |
| notifications.empty.body | أول ما يوصل حجز نبضي أو تقييم أو تسوية، يطلع لك هنا وفي الجرس فوق. | When a Nabdi booking, review or settlement comes in, it shows here and on the bell above. |
| notifications.empty.action | إعدادات الإشعارات | Notification settings |

**Actions (prototype)**
- Empty action → 2025:4511.
- Secondary → 2025:4511.
- Tab 1 → All.
- Tab 2 → Unread.
- Crumb → All.

**INCONSISTENT / UNSURE**
- The same «إعدادات الإشعارات» button appears twice, as the page action and as the empty action.
- AR «ما عندك شي جديد» ("nothing new") vs EN "You’re all caught up". The meaning differs slightly; both are fine.
- No empty state is drawn for the **All** tab (a new account with zero notifications). Reuse this Empty block (inferred).
- No 768 Empty frame.

---

### Help · Center (AR 1440 2027:6668 / AR 768 2027:7307 / EN 1440 2031:24751 / EN 768 2031:25574)

**Layout 1440** (Content padding 32, gap 24)
1. **Tabs row**
   - No tabs, only Page actions: one **Primary default 36 «كلّم الدعم» / "Contact support"** (icon headphone).
   - AR: at the far left. EN: at the far right.
2. **Search card** (Card p24)
   - Title Heading 4 (20 SemiBold) «وش تبي تسوي؟».
   - **Input** full width, drawn in the **Filled** state with the value «كيف أغيّر سعر خدمة» / "How do I change a service price". No search icon is visible.
   - "Popular" row: muted caption «الأكثر بحثًا:», then 4 **Outline sm buttons** used as chips.
3. **Section title** «المواضيع» / "Topics" (Title 18), then **6 topic cards in one row** (flex-1, h 162, p24).
   - Each card: icon tile 40, title Label 16, count caption.
   - **No description line** is drawn.
   - Order AR right→left = EN left→right: Bookings · Schedule · Services · Home care · Finance · Settings.
4. **Row of 2 equal cards** (h 380 each, equal height).
   - **Tours card** at the start side (AR right / EN left).
   - **FAQ card** at the end side.
5. **Support card** (full width, p24)
   - Title «تواصل معنا».
   - 3 equal channel boxes (border, radius-lg, p14). Order AR right→left = EN left→right: Live chat · Call · Ticket.
   - Below: the "Your tickets" list.

**Layout 768**
- Rail. The page action becomes a **round icon-only primary** (headphone) at the top end.
- Search card: the chips drop **"Check in with the patient code"**, leaving 3 chips (AR: قبول حجز نبضي · استرداد · إضافة مستخدم).
- Topics: **3×2 grid**.
- The Tours card is full width, then the FAQ card full width below it (Tours first).
- Support: still 3 channel boxes side by side, with wrapped text. Tickets are unchanged.

**DS components seen**
- Button (Primary default, Outline sm, Primary sm) → `ui/button`
- Input (Filled) → `nabdi/search-input` (should be SearchInput with a search icon; drawn as a plain Input)
- Card → `ui/card`
- Badge Soft (Primary «خطوة بخطوة»; Warning «قيد المراجعة»; Success «انحلّت») → `ui/badge` / `portal/status-badge`
- **Missing from DS**: Topic card, Tour row, FAQ link row (an arrow list row, **not** an Accordion), Support channel box, Ticket row, Icon tile.

**Icons**
- headphone (page action)
- Topics: calendar-1 (Bookings), clock (Schedule), tag (Services), routing-2 (Home care), wallet-money (Finance), setting-2 (Settings)
- Tours: **video** (rendered). **INCONSISTENT**: the layer name says `Icon / setting-2`, but the screenshot shows a video/camera glyph and the component list includes `Icon/video 2027:7814`. Use `video`.
- FAQ rows: arrow-left-2 in AR, arrow-right-2 in EN (chevron mirrors).
- Channels: message-text (chat), call (phone), sms (ticket; it is a mail glyph).

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| help.action.contact | كلّم الدعم | Contact support |
| help.search.title | وش تبي تسوي؟ | What do you want to do? |
| help.search.value (drawn as filled value; use as placeholder) | كيف أغيّر سعر خدمة | How do I change a service price |
| help.search.popular | الأكثر بحثًا: | Most searched: |
| help.chip.acceptBooking | قبول حجز نبضي | Accept a Nabdi booking |
| help.chip.checkIn | تسجيل حضور برمز المريض | Check in with the patient code |
| help.chip.refunds | استرداد | Refunds |
| help.chip.addUser | إضافة مستخدم | Add a user |
| help.topics.title | المواضيع | Topics |
| help.topic.bookings | الحجوزات والحالات | Bookings & cases |
| help.topic.bookings.count | 14 مقال | 14 articles |
| help.topic.schedule | الجدول والتوفر | Schedule & availability |
| help.topic.schedule.count | 9 مقالات | 9 articles |
| help.topic.services | الخدمات والأسعار | Services & prices |
| help.topic.services.count | 7 مقالات | 7 articles |
| help.topic.homeCare | الرعاية المنزلية | Home care |
| help.topic.homeCare.count | 11 مقال | 11 articles |
| help.topic.finance | المالية والتسويات | Finance & settlements |
| help.topic.finance.count | 10 مقالات | 10 articles |
| help.topic.settings | الحساب والإعدادات | Account & settings |
| help.topic.settings.count | 8 مقالات | 8 articles |
| help.tours.title | جولات تعريفية | Guided tours |
| help.tours.badge | خطوة بخطوة | Step by step |
| help.tours.desc | نمشي معك على الشاشة نفسها، وكل دور يشوف الجولات اللي تخصه. | We walk you through the real screen; each role sees the tours that fit it. |
| help.tour.firstDay | أول يوم في البوابة | Your first day on the portal |
| help.tour.firstDay.meta | 3 دقايق · للكل | 3 min · everyone |
| help.tour.acceptBooking | تقبل حجز نبضي خلال 15 دقيقة | Accept a Nabdi booking in 15 minutes |
| help.tour.acceptBooking.meta | دقيقتين · المدير والاستقبال | 2 min · admin, front desk |
| help.tour.treatmentPlan | تفتح حالة وترسل خطة علاج | Open a case and send a treatment plan |
| help.tour.treatmentPlan.meta | 4 دقايق · الطبيب | 4 min · doctor |
| help.tour.dispatch | توزّع زيارات اليوم | Dispatch today’s visits |
| help.tour.dispatch.meta | 3 دقايق · المنسّق | 3 min · coordinator |
| help.tour.start | ابدأ | Start |
| help.faq.title | أشهر الأسئلة | Top questions |
| help.faq.settlement | متى تنزل التسوية في حسابنا؟ | When does the settlement reach our account? |
| help.faq.noReply | وش يصير لو ما رديت على حجز نبضي خلال 15 دقيقة؟ | What if we don’t reply to a Nabdi booking in 15 minutes? |
| help.faq.checkIn | كيف أسجل حضور مريض برمزه؟ | How do I check in a patient with their code? |
| help.faq.priceReview | ليش سعري الجديد بانتظار مراجعة نبضي؟ | Why is my new price waiting for Nabdi review? |
| help.faq.negativeReview | كيف أرد على تقييم سلبي؟ | How do I reply to a negative review? |
| help.contact.title | تواصل معنا | Contact us |
| help.chat.title | محادثة مباشرة | Live chat |
| help.chat.desc | متاحين الحين · نرد خلال 5 دقايق | Online now · replies in 5 min |
| help.chat.action | ابدأ محادثة | Start chat |
| help.call.title | اتصل علينا | Call us |
| help.call.desc | 920000123 · الأحد للخميس، 8 ص إلى 10 م | 920000123 · Sun–Thu, 8 AM to 10 PM |
| help.call.action | اتصل | Call |
| help.ticket.title | تذكرة دعم | Support ticket |
| help.ticket.desc | للطلبات اللي تحتاج متابعة · نرد خلال يوم عمل | For requests that need follow-up · reply in 1 working day |
| help.ticket.action | افتح تذكرة | Open a ticket |
| help.tickets.title | تذاكركم | Your tickets |
| help.tickets.t1.subject | جلسة ناقصة من تسوية 26 جمادى الآخرة | A session missing from the 26 Jumada II settlement |
| help.tickets.t1.id | NB-T-30418 | NB-T-30418 |
| help.tickets.t1.status | قيد المراجعة | In review |
| help.tickets.t2.subject | تغيير شعار المستشفى في الفواتير | Changing the hospital logo on invoices |
| help.tickets.t2.id | NB-T-30377 | NB-T-30377 |
| help.tickets.t2.status | انحلّت | Solved |

**Numbers shown**
- Article counts per topic: 14 / 9 / 7 / 11 / 10 / 8 (total 59).
- Tour lengths: 3 / 2 / 4 / 3 min.
- Chat reply 5 min; ticket reply 1 working day; phone 920000123, Sun–Thu 8 AM–10 PM.
- 2 tickets.
- **No ticket dates are drawn.** The brief asked for dates; there are none.

**Actions** (prototype; AR ids, EN mirrors to EN overlays)

| element | target |
|---|---|
| «كلّم الدعم» page action | OPEN_OVERLAY Dialog Support 2029:8528 / EN 2031:28587 |
| «افتح تذكرة» (Support · Ticket box) | OPEN_OVERLAY Dialog Support |
| 4 popular chips | OPEN_OVERLAY Sheet Article 2029:8681 / EN 2031:28660 (always the same article in the prototype) |
| 6 topic cards | OPEN_OVERLAY Sheet Article (same). In code, a topic should open that topic's article list (inferred; no topic list page is drawn) |
| 5 FAQ rows | OPEN_OVERLAY Sheet Article. The row *names* tell the article ids: Settlement, No reply, Check-in, Price review, Negative review |
| 4 «ابدأ» tour buttons | OPEN_OVERLAY Toast tour 2029:9898 / EN 2031:29148, then start the in-page tour of the target module (inferred: first-day → `/`, accept booking → `/bookings`, treatment plan → `/bookings` cases, dispatch → `/home-care`) |
| «ابدأ محادثة» (chat) | **no prototype** (inferred: open a chat widget; not designed) |
| «اتصل» | **no prototype** (inferred: `tel:920000123`) |
| ticket rows | no prototype; not clickable in the design |

**Button order**: Single buttons only. The channel boxes keep their button at the bottom start.

**INCONSISTENT / UNSURE**
- **No «جولة سريعة» (quick tour) entry** is drawn on this page; the brief mentioned it. Only the 4 tour rows exist.
- **Top questions is NOT an accordion.** It is a list of link rows with a chevron, each opening the Article sheet. No answers are visible inline.
- The search input is drawn as a filled Input without a search icon (and without ⌘K). Use SearchInput with this text as the placeholder.
- **EN topic cards**: the icon tile is aligned to the *end* (`items-end`, the tile sits right of centre) while the text is left-aligned. This is a mirroring defect; in EN the icon should be at the start like AR.
- AR topic counts use the singular «14 مقال» / «11 مقال» (the correct Arabic counted form for 11+) vs «9 مقالات». OK.
- Channel boxes (768 especially, but also 1440): the button sits under text of different lengths, and the boxes stretch to equal height, but **the buttons are not pinned to the bottom**. At 768 EN "Start chat" sits higher than "Call" and "Open a ticket". This breaks the equal-height rule (buttons should be bottom-aligned).
- At 768 the "Check in with the patient code" chip is dropped (overflow).
- The ticket NB-T-30418 subject references the 26 Jumada II settlement. That ties in with Pass A.
- Badge «انحلّت» (solved) is colloquial. OK per the Saudi tone.

---

### Dialog · Support (AR 2029:8528 / EN 2031:28587)

Frame names start "Settings · AR · Dialog · Support". This is a naming leftover, not a Settings dialog.

**Layout**
- Dialog card: radius-xl, p24, shadow-lg.
- Header: title + description, Close icon-button (nabdi-x) at the end (AR left / EN right).
- Body:
  - **Field pair**: Topic first (AR right / EN left), then Branch.
  - Textarea field (h 96).
  - **Attach**: an Outline sm button with the gallery icon.
  - A neutral **Alert** note with info-circle. It is card-coloured, not a soft tone.
- Footer: Outline «إلغاء» + Primary «أرسل التذكرة».

**DS**
- Dialog → `ui/dialog` / `nabdi/responsive-dialog`
- Field + Label → `ui/field`
- Select ×2 → `ui/select` (or `nabdi/responsive-select`)
- Textarea → `ui/textarea`
- Button
- Alert (default tone) → `ui/alert`
- **Attach / file picker: missing from DS.** It is drawn as a plain Outline button; there is no attached-file chip state.

| proposed key | AR | EN |
|---|---|---|
| help.support.title | كلّم الدعم | Contact support |
| help.support.desc | نرد خلال يوم عمل، والعاجل بالمحادثة المباشرة | We reply within 1 working day; urgent things go to live chat |
| help.support.topic.label | الموضوع | Topic |
| help.support.topic.value (drawn) | المالية والتسويات | Finance & settlements |
| help.support.branch.label | الفرع | Branch |
| help.support.branch.value (drawn) | فرع العزيزية | Al Aziziyah branch |
| help.support.problem.label | وش المشكلة؟ | What’s the problem? |
| help.support.problem.value (drawn) | فاتورة INV-1448-02415 طلعت بدون الرقم الضريبي في النسخة المطبوعة. | Invoice INV-1448-02415 printed without the VAT number. |
| help.support.attach | أرفق صورة | Attach a screenshot |
| help.support.note | لا ترسل بيانات المرضى الطبية. لو تحتاج نشوف حالة، اكتب رقمها بس. | Don’t send patients’ medical details. If we need to see a case, just write its number. |
| help.support.cancel | إلغاء | Cancel |
| help.support.submit | أرسل التذكرة | Send ticket |

**Fields**
- Topic: Select. Options are inferred to be the 6 Help topics (the drawn value is a topic name).
- Branch: Select, using DEMO_BRANCHES.
- Problem: Textarea.
- Attach: image upload, optional.
- **No helper text, required marks or validation messages are drawn.** Inferred: the problem is required.

**Actions (prototype)**
- Close → CLOSE_OVERLAY.
- «إلغاء» → close.
- «أرسل التذكرة» → **SWAP_OVERLAY Toast ticket** 2029:9810.

**Button order**
- AR: the footer group sits at the left; «أرسل التذكرة» (primary) is to the right of «إلغاء». Primary is rightmost, correct.
- EN: footer at the right, Cancel then Send ticket (primary last/right). Correct.

**INCONSISTENT / UNSURE**
- Labels differ between languages: «أرفق صورة» ("attach an image") vs "Attach a screenshot".
- AR branch value «فرع العزيزية» vs EN "Al Aziziyah branch". Consistent with the shell.

---

### Sheet · Article (AR 2029:8681 / EN 2031:28660)

**Layout**
- Side sheet (full height, p24, border on the inner edge).
- Header: title (the question) + caption "topic · read time" (acts as breadcrumb/topic), Close icon-button.
- Body:
  - lead paragraph (Body 16)
  - 3 numbered steps (24 px accent circle with a primary number, then text)
  - **info-tone Alert** (info-soft background, info border, info-circle)
  - Feedback row: question + 2 Outline sm buttons
- Footer: **2 equal-width buttons**, Outline «سكّر» + Primary «كلّم الدعم».

**DS**
- Sheet → `ui/sheet`
- Alert (info) → `ui/alert`
- Button
- **Numbered step list: no DS component.** `nabdi/stepper` is a progress stepper; check fit.

| proposed key | AR | EN |
|---|---|---|
| help.article.settlement.title | متى تنزل التسوية في حسابنا؟ | When does the settlement reach our account? |
| help.article.settlement.meta | المالية والتسويات · قراءة دقيقتين | Finance & settlements · 2 min read |
| help.article.settlement.lead | التسوية أسبوعية: الأسبوع يبدأ الأحد ويقفل السبت 11:59 م، ويتحول المبلغ يوم الأحد اللي بعده. | Settlements are weekly: the week runs Sunday to Saturday 11:59 PM, and the money is sent the following Sunday. |
| help.article.settlement.step1 | نقفل الأسبوع ونجمع الجلسات اللي أكدها المرضى برموزهم | We close the week and add up sessions patients confirmed with their code |
| help.article.settlement.step2 | نخصم عمولة نبضي ورسوم الدفع والمرتجعات | We take off the Nabdi commission, payment fees and refunds |
| help.article.settlement.step3 | نحوّل الصافي لحسابكم ويوصل خلال يوم عمل | We transfer the net; it arrives within 1 working day |
| help.article.settlement.note | الجلسات اللي ما تأكدت تظل محجوزة وتنضاف للتسوية اللي بعدها. | Unconfirmed sessions stay held and join the next settlement. |
| help.article.feedback.q | أفادك المقال؟ | Was this helpful? |
| help.article.feedback.yes | إيه | Yes |
| help.article.feedback.no | لا | No |
| help.article.close | سكّر | Close |
| help.article.contact | كلّم الدعم | Contact support |

**Actions (prototype)**
- Close → close.
- «سكّر» → close.
- «كلّم الدعم» → **SWAP_OVERLAY Dialog Support**.
- «إيه» / «لا» → **SWAP_OVERLAY Toast feedback** 2029:9920. Both answers give the same toast.

**Button order**
- Feedback, AR right→left: «أفادك المقال؟» · «إيه» · «لا». EN: "Was this helpful?" · Yes · No.
- Footer AR: «كلّم الدعم» (primary) on the right, «سكّر» on the left. Correct. EN: Close (left), Contact support (right). Correct.

**INCONSISTENT / UNSURE**
- **Only ONE article body is designed** (settlement). The other 4 FAQ articles, the topic lists and the chips all open this same sheet in the prototype. Bodies for the other articles need writing (Fill design gaps).
- **No related-article links** are drawn, despite the brief asking for them.
- The question is «أفادك المقال؟», not «هل أفادك؟».
- The sheet carries a right border (`border-r`) in both AR and EN. In EN the sheet probably docks at the right (border should be on the left). Minor.
- The lead sentence wraps the AR time «11:59 م» across lines (in the screenshot "11:59" ends a line and «م» starts the next). Use a non-breaking space.

---

### Alert · Not me (AR 2029:9512 / EN 2031:28910)

**Layout**
- AlertDialog card (p24, shadow-lg).
- Title + description.
- Footer: Outline «تراجع» + **Destructive** «اقفل الجلسة».
- No close X.

**DS**: AlertDialog → `ui/alert-dialog`; Button (outline, destructive).

| proposed key | AR | EN |
|---|---|---|
| notifications.notMe.title | مو أنت اللي دخلت؟ | Wasn’t you? |
| notifications.notMe.body | نقفل هالجلسة ونطلب منك تغيّر كلمة المرور، ونبلغ مدير النظام. | We end that session, ask you to change your password, and tell the admin. |
| notifications.notMe.cancel | تراجع | Back |
| notifications.notMe.confirm | اقفل الجلسة | End session |

**Actions (prototype)**
- «تراجع» → close.
- «اقفل الجلسة» → SWAP_OVERLAY Toast session 2029:9876.
- Inferred: then route to Settings › Security / change password.

**Button order**
- AR: the group sits at the left; «اقفل الجلسة» (destructive) is right of «تراجع». Primary rightmost, correct.
- EN: Back, then End session. Correct.

**INCONSISTENT / UNSURE**
- "tell the admin" / «ونبلغ مدير النظام»: the signed-in user IS the system admin (Sarah, «مديرة النظام»).
- AR «هالجلسة» ("this session") vs EN "that session".

---

### Toasts (all are Sonner `notify.*`, 360 wide; EN icon at start, AR icon at end)

| key | tone (icon) | AR title | AR description | EN title | EN description | fired by |
|---|---|---|---|---|---|---|
| notifications.toast.allRead (2029:9788 / 2031:29068) | success (tick-circle) | صارت كل الإشعارات مقروءة | 5 إشعارات | All marked as read | 5 notifications | «علّم الكل مقروء» |
| notifications.toast.inviteResent (2029:9722 / 2031:29009) — not in brief | info (info-circle) | انرسلت الدعوة مرة ثانية | هند الشمري · صالحة 7 أيام | Invite resent | Hind Al-Shammari · valid for 7 days | row 9 «أرسلها مرة ثانية» |
| notifications.toast.sessionEnded (2029:9876 / 2031:29132) | success (tick-circle) | انقفلت الجلسة | غيّر كلمة المرور الحين | Session ended | Change your password now | Alert Not me «اقفل الجلسة» |
| help.toast.ticketSent (2029:9810 / 2031:29084) | success (tick-circle) | انرسلت التذكرة | NB-T-30455 · نرد خلال يوم عمل | Ticket sent | NB-T-30455 · reply within 1 working day | Dialog Support «أرسل التذكرة» |
| help.toast.tourStarting (2029:9898 / 2031:29148) | info (info-circle) | الجولة بتبدأ | نمشي معك خطوة بخطوة على الشاشة | Tour starting | We’ll walk you through the screen | any «ابدأ» |
| help.toast.feedback (2029:9920 / 2031:29164) | success (tick-circle) | شكرًا على رأيك | نحسّن المقالات من ملاحظاتكم | Thanks for the feedback | We improve articles from your feedback | Article «إيه» / «لا» |

Toast notes:
- Frame names say "Settings · … · Toast" (naming leftover).
- The new ticket id NB-T-30455 should be added to "Your tickets" after sending (inferred).
- The resent invite is valid 7 days, while the row said it expires in 5. That is consistent: resending resets it.
- "Session ended" uses the success tone for a security action; warning might be better. Flag only.

---

### Pass C summary lists

**DS components needed (exist)**
- `ui/tabs`, `ui/button`, `ui/card`, `ui/badge` / `portal/status-badge`, `ui/empty`, `ui/dialog` / `nabdi/responsive-dialog`, `ui/sheet`, `ui/alert-dialog`, `ui/alert`, `ui/select` / `nabdi/responsive-select`, `ui/textarea`, `ui/field`, `nabdi/search-input`, `nabdi/notify.js` (sonner).

**Missing from DS** (build as portal components)
- NotificationRow (icon tile + 3-line text + unread dot + action)
- IconTile (40, tone backgrounds; used in Notifications and Help)
- HelpTopicCard
- TourRow
- LinkRow with a chevron (FAQ)
- SupportChannelCard (button pinned to the bottom)
- TicketRow
- Numbered StepList (article)
- Attachment / file-picker button

**Strings counted**
- About 46 Notifications (page + empty + alert).
- About 52 Help page strings.
- About 12 support-dialog strings and 12 article-sheet strings.
- 12 toast strings ×2 lines.
- Roughly 145 keys in total, each in AR and EN.

**Top issues**
1. Only one Help article body (settlement) is designed, and every chip, topic and FAQ opens it. No topic list or related links.
2. Help has no «جولة سريعة» entry; Top questions are link rows, not an accordion; tickets have no dates.
3. At 768, the "Notification settings" page action is dropped and the "Check in" chip is dropped.
4. EN Help topic-card icon is aligned to the end (mirroring defect); support channel buttons are not bottom-pinned (equal-height rule).
5. Data: the «الملز» branch in the conflict row is not in the demo branch list; the late visit has no NB-HV id.
6. The Not-me / Resend targets exist in the prototype, but booking / visit / review / settlement / refund / conflict row actions have no links. Routes are inferred: `/bookings`, `/home-care`, `/reviews`, `/finance`, `/schedule`, `/services`, `/settings`.
7. The «إعدادات الإشعارات» target frame 2025:4511 / 2031:19212 was not read. Inferred: Settings › Notifications.
8. Two extra toasts ("Invite resent" 2029:9722 / 2031:29009) are not in the brief's list.


---

## 4. Toasts — all 14, in one place (copy from the passes above; Sonner 360, AR icon at the start = right)

| # | Key | Tone / icon | AR title · description | EN title · description | Fired by |
|---|---|---|---|---|---|
| 1 | `settings.toasts.saved` | success `tick-circle` | انحفظت التغييرات · تطلع للمرضى في ملفكم خلال دقايق | Changes saved · They show on your profile within minutes | Facility «احفظ التغييرات»; also the edit-mode sheets (Q8) with the record name as the description |
| 2 | `settings.toasts.branch` | success `tick-circle` | انضاف الفرع · {branch} · بانتظار تحقق نبضي من الترخيص (drawn «فرع الملز · …») | Branch added · {branch} · waiting for Nabdi to check the licence (drawn "Al Malaz · …") | Sheet Branch «أضف الفرع» |
| 3 | `settings.toasts.clinic` | success `tick-circle` | انضافت العيادة · {clinic} · {branch} | Clinic added · {clinic} · {branch} | Sheet Clinic «أضف العيادة» |
| 4 | `settings.toasts.invite` | success `tick-circle` | انرسلت الدعوة · {name} · بالجوال والبريد | Invite sent · {name} · by SMS and email | Sheet Invite «أرسل الدعوة» |
| 5 | `settings.toasts.resent` | info `info-circle` | انرسلت الدعوة مرة ثانية · {name} · صالحة 7 أيام | Invite resent · {name} · valid for 7 days | Menu User «أرسل الدعوة مرة ثانية»; Notifications row «أرسلها مرة ثانية» |
| 6 | `settings.toasts.perms` | success `tick-circle` | انحفظت الصلاحيات · تنطبق من الدخول الجاي | Permissions saved · They apply from the next sign-in | Permissions «احفظ» |
| 7 | `settings.toasts.bank` | info `info-circle` | وصلنا طلب تغيير الحساب · نتحقق خلال يوم عمل ونبلغك | Account change received · We’ll check within 1 working day and tell you | Change bank «أرسل للتحقق» |
| 8 | `notifications.toasts.allRead` | success `tick-circle` | صارت كل الإشعارات مقروءة · {count} إشعارات | All marked as read · {count} notifications | «علّم الكل مقروء» (ICU plural: AR 1 «إشعار واحد», 2 «إشعارين», 3–10 «{n} إشعارات», 11+ «{n} إشعار») |
| 9 | `help.toasts.ticket` | success `tick-circle` | انرسلت التذكرة · {id} · نرد خلال يوم عمل | Ticket sent · {id} · reply within 1 working day | Support «أرسل التذكرة» (next id NB-T-30455) |
| 10 | `settings.toasts.copied` | success `tick-circle` | انتسخ الكود · حطه في صفحة الحجز بموقعكم (Q26 → «انتسخ الرابط») | Code copied · Paste it on your website’s booking page (Q26 → "Link copied") | Channels «انسخ» |
| 11 | `settings.toasts.paused` | info `info-circle` | انوقف دخول المستخدم · {name} | Access paused · {name} | Alert Pause user «أوقف الدخول» |
| 12 | `notifications.toasts.session` | success `tick-circle` | انقفلت الجلسة · غيّر كلمة المرور الحين | Session ended · Change your password now | Alert Not me «اقفل الجلسة» |
| 13 | `help.toasts.tour` | info `info-circle` | الجولة بتبدأ · نمشي معك خطوة بخطوة على الشاشة | Tour starting · We’ll walk you through the screen | any tour «ابدأ», «جولة سريعة» |
| 14 | `help.toasts.feedback` | success `tick-circle` | شكرًا على رأيك · نحسّن المقالات من ملاحظاتكم | Thanks for the feedback · We improve articles from your feedback | Article «إيه» / «لا» |

**Builder copy toasts (not drawn; write AR Saudi + EN and list them for the user):**
- Access restored (Q9)
- Clinic shown / hidden: none recommended (the switch is its own feedback)
- Error toasts use `common.errors` / `<ns>.errors.<key>` as in Waves 2–5.

---

## 5. States per screen

| Screen | Loading | Empty | Error |
|---|---|---|---|
| Settings (every section) | Drawn on Facility only (2029:9924): the nav stays, the content = 3 Cards each with a title bar + 2 field pairs (skeleton). **Build from the real layout**: the AR drawing overflows its cards. Branches / Clinics / Users / Permissions / Contract / Bank / Prefs / Channels reuse `StateSkeleton kind="settings"` (exists: 3 FormCards). Recommended: tables get 1 card of 6 rows. | None drawn. Settings is never empty: the lists always hold at least the main branch, its clinics and the signed-in admin. | Drawn (2029:10842): the nav stays; one centred card: `danger` in a destructive-soft circle, «ما قدرنا نجيب بيانات المنشأة» + body; Outline «كلّم الدعم» (`headphone`) + Primary «جرّب مرة ثانية» (`refresh`). The copy already exists in `settings.json` `error.*`. `ModuleErrorView` exists; EN order fixed (primary last). The same copy on every section (drawn wording; Pass A suggests a section-aware title, **not** adopted). |
| Notifications | Not drawn → `skeleton: 'rows'` (exists): a day heading + 1 card of 5 rows (icon tile + 2 lines). | Drawn on Unread (2029:10414): the tabs stay with «غير المقروءة» **without a count**; the page actions keep only «إعدادات الإشعارات»; Empty card `notification` icon, «ما عندك شي جديد» + body + Primary «إعدادات الإشعارات» → `/settings/notifications`. **All** with zero rows uses the same Empty (copy as is). Copy exists in `notifications.json`. | Not drawn → generic `ErrorWithIcon` with `notifications.error.*` (exists). |
| Help | Not drawn → `skeleton: 'cards'` (exists). | n/a (static content) | Not drawn → `help.error.*` (exists). Tickets failing to load don't break the page: the tickets block alone shows «ما قدرنا نجيب تذاكركم» + «جرّب مرة ثانية» (builder copy) — or the whole-page error; lead picks. |
| Overlays | Submit buttons show `Spinner` + disabled while the action runs (Waves 2–5 pattern) | — | Field errors under the field (`FieldError`) with `settings.errors.<key>`; server errors as a toast `notify.error` |

---

## 6. Data model (lead-owned; `repo.js` COLLECTIONS + `data/seed`)

### 6.1 `org` (exists) — fields to add / change
| Field | Value (seed) | Used by |
|---|---|---|
| `ownerUserId` | `'u-sarah'` | Bank OTP «جوال المالك اللي آخره 2290» (Q30), Not-me notice |
| `typeKey` | `'general-hospital'` (+ `type` {ar,en} kept) | Facility «نوع المنشأة» Select (Q47) |
| `profileUrl` | `'https://nabdi.sa/p/taiba'` | «شوف ملفك في نبضي» (Q37) |
| `logo` | `null` (the letter tile «ط» / "T" stands in) · `{ name, size, type, uploadedAt }` once changed | Facility logo card |
| `photos` | 4 × `{ id, name, placeholder: true }` | photo strip (4 at 1440, 3 + Add at 768: same data) |
| `lastEdit` | `{ at: '2026-12-11T…' (2 Rajab), by: 'u-sarah' }` | «آخر تعديل: سارة العتيبي · 2 رجب» |
| `bank` | exists: `{ name, holder, ibanMasked, last4, verified }`; add `bankCode '80'`, `verifiedAt` | Bank card, Finance bank card |
| `bankChange` | `null` · while pending `{ id BC-0001, iban (secret: store masked + last4 only; keep the full IBAN in a server-only field like `nabdiCode`), ibanMasked, last4, bankCode, bankName{ar,en}, holder{ar,en}, letter{ name, size, type }, requestedAt, requestedBy, otpVerifiedAt, status 'pending'|'verified'|'rejected', dueAt (+1 working day, Sun–Thu), appliesFromWeek, decidedAt, note }` | Bank card pending state, Finance bank card «قيد التحقق», Change dialog `pendingExists` |
| `bankOtp` | server-only `{ code, sentAt, expiresAt, tries }` (SECRET) | Change bank |
| `commission` | exists (one source, `contractRates()`) | Contract table (render %, never hard-code) |
| `contract` | exists; add `status 'active'`, `startHijri '1447-01-01'` | Contract card |
| `paymentMethods` | exists; add `paymentStats: { madaPct: 61 }` (Q45) | Bank methods |
| `channels` | exists (bookings30d, share, embed) | Booking channels cards |
| `notificationDefaults` | `{ [event]: { portal, sms, whatsapp, email } }`, seeded = the drawn matrix (§6.6), `quiet: { on: true, from: '23:00', to: '07:00' }` | Prefs «للمنشأة كلها» |

### 6.2 `branches` (exists) — add `district {ar,en}`, `licence`, `status: 'active'|'pending-licence'`, `createdAt`
| id | district | licence | modulesOff | channelsOff | label (computed, Q2) | clinics (computed) | status badge (computed from `bookingsStatus`) |
|---|---|---|---|---|---|---|---|
| aziziyah | العزيزية / Al Aziziyah | 1448-RYD-20417 (= org MOH licence; builder fill) | `[]` | `[]` | «كل الوحدات» | 12 | «تستقبل حجوزات» success |
| naseem | النسيم / Al Naseem | 1448-RYD-20488 (fill) | `['home-care']` | `[]` | «بدون الرعاية المنزلية» | 9 | «تستقبل حجوزات» |
| sharaie | الشرائع / Al Sharaie | 1448-MKK-20102 (fill) | `['home-care']` → **`['home-care','services']`** (Q2) | `['nabdi']` | «العيادات فقط» | 6 | «متوقف مؤقتًا · يرجع 10 رجب» warning (from `bookingsStatus` paused + `pausedUntil`) |

- A new branch (Al Malaz sample): `status: 'pending-licence'`. The status badge is «بانتظار تحقق نبضي» / "Waiting for Nabdi check" (warning, builder copy). Nabdi isn't connected, so `bookingsStatus` stays paused until a dev action `settings/branch-verify`.
- It is not in the branch switcher until verified? **Recommend**: it shows in Settings only; the switcher lists active branches.
- `clinics.json` counts per branch: 12 / 9 / 6 = 27 ✓ (computed from `clinics`).

### 6.3 `clinics` (exists, 27) — add `specialtyCode` (Q12), `onNabdi` (exists), `doctorIds` (derived from `users.clinicId`, Q14), `createdAt`; keep `staff` / `doctors` / `services` only if Q14 = stored
- The drawn Aziziyah order (8 of 12): int, ortho, dent, derm, peds, obgyn, pt, rad. Rad `onNabdi: false` (drawn off).
- The table filter «فرع العزيزية · 12 عيادة» = branch Select (options «{branch} · {n} عيادة») + «كل الحالات» / visible / hidden (builder copy for the 2 options: «تطلع في نبضي» / "On Nabdi", «مخفية» / "Hidden").
- Footer «8 من 12 عيادة» + «اعرض الكل» = the first 8, then all (no pager).

### 6.4 `users` (exists, 24 in 6 roles ✓) — add `mobile` (Q44, secret), `invitedAt`, `inviteExpiresAt`, `invitedBy`, `pausedAt`, `pausedBy`, `lastSignInAt`, `devices[]` (for the sign-in notification)
- Counts: 24 users; roles in seed: admin 3 · receptionist 4 · doctor 10 · coordinator 2 · field 4 · accountant 1 = 24 ✓.
- Hind = invited (Q33 dates); Bandar = paused (`pausedAt 2026-12-08`).
- Stat «دعوات معلّقة 1 · تنتهي بعد 5 أيام» = count of invited + the nearest expiry, `ceil` days.
- Two-step «للكل · إجباري لكل الأدوار»: `twoStep: true` on all; it is a policy, not a per-user toggle (no column).
- Table order (drawn 8): sarah, noura, khalid, faisal-h, mona, abdulaziz, hind, bandar, then the 16 others by role order then name. 8 per page (Q7).
- Role cell = `user.title` when set (gendered «مديرة النظام», «ممارسة ميدانية»), else `ROLE_LABELS[role]`. Badge Primary for admin, Secondary for others (drawn).
- Branches cell: `'all'` → «كل الفروع»; else the short names joined with « · » (drawn «العزيزية · النسيم» without «فرع»).
- New invite: `id u-<slug>`, `status 'invited'`, `twoStep: true` (pending activation), outbox `kind: 'invite'` channels sms + email.

### 6.5 `permissions` (exists, 16 rows in 5 groups) — add `flows: []` (Q4 override mapping) and keep `values`; add `defaults` (= the seed values) for «رجّع الافتراضي»
| Row key | flows (roles.js) |
|---|---|
| reply-requests | reply-request |
| book-change-cancel | new-booking, reschedule-cancel |
| check-in-no-show | check-in, no-show |
| case-plan | case-plan (receptionist «يشوف بس» = `open-case-only`) |
| working-days-rules | working-days, slot-rules, staff-schedules |
| request-leave / approve-leave | leave-holidays (request = the partial `request-only`; approve = full) |
| services-prices | edit-service, hide-service (coordinator can = `home-services` partial kept) |
| dispatch | dispatch, substitute, practitioners |
| visit-status | visit-status, track-visit (coordinator can = full track; field can = `own` kept) |
| settlements | settlement, reports |
| refunds | refund |
| invoices | invoices, pay-at-clinic |
| reply-reviews | reply-review (doctor «يشوف بس» = `own`, D14), report-review (admin) |
| users-permissions | users-permissions, facility, booking-channels |
| contract-bank | contract-bank |

**Check before enforcing:** the drawn matrix and `roles.js` disagree in two places.
1. Doctor «حجز وتعديل وإلغاء» = view, while `roles.js` gives the doctor no new-booking flow (none).
2. Receptionist «تسجيل الحضور…» = can ✓.

The plumbing agent must unit-test that "seed matrix → access()" equals today's `roles.js` for every role × flow. Where they differ, `roles.js` wins and the seed cell is corrected (log it).

### 6.6 Notification preferences (new): `users[].notificationPrefs` (own) on top of `org.notificationDefaults`
- Events (10): `newNabdiBooking*`, `bookingChanged`, `noShow`, `visitLate`, `substituteAnswered`, `settlementPaid`, `refundRequest`, `newReview`, `reportOutcome`, `newDevice*` (* = portal + sms locked on).
- Channels: `portal`, `sms`, `whatsapp`, `email`.
- Seed = the drawn matrix (Pass B table: 22 on incl. 4 locked, 18 off).
- Quiet hours `{ on: true, from: '23:00', to: '07:00' }`.
- «وين نوصلك»: mobile masked «05•• ••• 2290» (from `users.mobile`), WhatsApp «نفس الجوال», email `sarah@taiba.sa`. The note says to edit them from the profile in the user menu (no screen; the user menu → `/settings/users` today).

### 6.7 `notifications` (new collection) — `{ id NT-####, kind, ref, flow, branchId|null, userId|null (security rows), at, readBy[], data{} }`
| # | kind | ref → item (seed) | at (Riyadh) | Group | Unread for Sarah | Action → route (Q38) |
|---|---|---|---|---|---|---|
| 1 | booking-request | `NB-B-4821` (Hind Al-Ghamdi · internal medicine visit; meta built from the request: «{patient} · {service} · {slot} · باقي {n} دقيقة») | 10:37:40 | Today | yes | «رد على الطلب» Primary → `/bookings?request=NB-B-4821` |
| 2 | visit-late | `NB-HV-4821` (Nawaf → Noura Al-Khalidi; «متأخر {n} دقيقة» from the visit) | 10:20 | Today | yes | «تابع الزيارة» → `/home-care/visits/NB-HV-4821` |
| 3 | review-new | `RV-1047` (Fahd S. · teeth cleaning · «باقي {h} ساعة للرد» = 28) | 3 Rajab 14:40 (Q15) | Yesterday | yes | «رد» → `/reviews?tab=awaiting&review=RV-1047` |
| 4 | settlement-sent | week `2026-12-06` (18,660.00 per Wave 5 D3, drawn 18,545.00; bank from `transfers.bank`) | 08:05 | Today | yes | «شوف التسوية» → `/finance/settlements/2026-12-06` |
| 5 | refund-request | `RQ-0001` (Munira Al-Ghamdi · 150.00 · «وافق أو ارفض خلال يومين») | 08:40 (drawn 7:40) | Today | yes | «راجع الطلب» → `/finance/payments?request=RQ-0001` |
| 6 | schedule-conflict | Dr. Khalid, Tue 6 Rajab, Aziziyah + **Al Naseem** (Wave 3 D2) | 3 Rajab 21:15 | Yesterday | no | «حل التعارض» → `/schedule/staff?week=2026-12-13` |
| 7 | service-decision | Q15: `SL-2` knee MRI approved (5 Dec → Earlier) **or** SR-1 re-seeded approved | 3 Rajab 16:30 if re-seeded | Yesterday / Earlier | no | row click → `/services/log` (no button, as drawn) |
| 8 | sign-in-new-device | `userId u-sarah`, device «Chrome على Windows · الرياض» | 3 Rajab 11:02 | Yesterday | no | «مو أنا» → Alert Not me |
| 9 | invite-pending | `u-hind` («الدعوة تنتهي بعد {n} أيام» computed = 5) | 1 Rajab 09:00 | Earlier | no | «أرسلها مرة ثانية» → `settings/resend-invite` + toast resent; row click → `/settings/users` |
| 10 | news | `whats-new-modules` | 29 Jumada II 10:00 | Earlier | no | none (static text) |

- With Q15's times, Unread = 5 (rows 1–5: 4 Today + 1 Yesterday), so the Unread tab groups them Today / Yesterday.
- The drawn Unread frame shows 5 under Today only. **Lead: accept the computed grouping (recommended), or keep the drawn `at` for row 3 (09:40 today).**
- The settlement amount follows Wave 5 (18,660.00). The notification title is ICU «انصرفت تسوية {amount}».

### 6.8 `tickets` (new) — `{ id NB-T-#####, subject{ar,en}|text, topic, branchId, by, openedAt, status 'in-review'|'solved', attachment{name,size}|null }`
- Seed:
  - NB-T-30418 «جلسة ناقصة من تسوية 26 جمادى الآخرة», `in-review`, finance, opened 2026-12-13 08:30 (it links to `settlementIssues`? → no, separate)
  - NB-T-30377 «تغيير شعار المستشفى في الفواتير», `solved`, settings, opened 2026-12-02
- The next id is NB-T-30455 (drawn toast): `nextSeqNo` would give 30419, so **seed the counter** (`settings.ticketSeq = 30454`) or accept 30419 (log it). Recommend the counter.
- Badges: «قيد المراجعة» warning / «انحلّت» success.

### 6.9 `helpArticles` (new, seed; Q18) — `{ id, topic, title{ar,en}, readMin, lead{ar,en}, steps[{ar,en}]×3, note{ar,en}, related[] }` + `helpFeedback` `{ articleId, userId, helpful, at }`
- Topics (6, counts drawn): bookings 14 · schedule 9 · services 7 · home-care 11 · finance 10 · settings 8.
  - The counts are **stored** (`helpTopics[].count`): only ~6 articles are seeded, so the drawn totals are a catalogue figure.
  - Recommend: show the drawn counts; a topic list shows the seeded titles only.
- Chips → articles: accept-booking, check-in, refunds, add-user.
- FAQ → settlement (drawn), no-reply, check-in, price-review, negative-review.
- Search: `foldSearch` over title + lead (the AR/EN fold from the specialty file); results appear in the Article sheet's list view. «كيف أغيّر سعر خدمة» → price-review.

### 6.10 Other collections
- `securityEvents` (new): `{ id, userId, kind 'new-device'|'session-ended', device, place, at, by }`.
- `outbox` (exists, mock): new kinds `invite`, `invite-resent`, `bank-otp`, `bank-change`, `security-alert`, `ticket`.
- `settings` (exists): add `ticketSeq`.
- `counts.js`: the notifications count = per user (Q40, Q41). `demoCounts.notifications` is removed once the collection is seeded.
- `repo.js` COLLECTIONS: + `'notifications', 'tickets', 'helpArticles', 'helpTopics', 'helpFeedback', 'securityEvents'`. SECRET: `users: ['mobile']`, org `bankOtp` and `bankChange.iban` (scrub on the raw API).

### 6.11 Existing data the screens must tie to (and must not fork)
- **Commission rates:** `org.commission` via `contractRates()`. These still use the defaults and must read the contract (Wave 5 carry-over):
  - (a) `domain/homecare.js` `visitBreakdown` / `moneyHeld` / `moneyDue` / `moneyClosed` and the visit payment row (`homecare.js:395`) → take `rates` from the caller (`readCtx` loads `contractRates()`).
  - (b) `domain/bookings.js:178` case totals (`caseTotals` in `booking-actions.js:185`) → pass `rates`.
  - (c) `server/services.js:227` service detail breakdown → pass `rates`.
  - (d) `components/portal/services/overlays.jsx:445` edit-price «يوصلك» preview (client, default) → the server passes `rates` in the sheet's props.
  - (e) `server/finance.js:422` `NABDI_CLINIC_RATE` constant → `nabdiClinicRate()` (exists).

  There is no Contract edit UI (changes go through the account manager), so the rates only change in data. The rule still holds: one source.
- **Bank:** `org.bank` is read by Finance (`settlementsTab.bank`, `transfers[].bank` snapshot per week). The Finance bank card note «تغيّره من بيانات المنشأة › الحساب البنكي والتحصيل…» becomes a **link** to `/settings/bank` (connect step), and its badge reads «قيد التحقق» while `org.bankChange.status === 'pending'` (key exists).
- **Channels:** `branches[].channelsOff` = one source with Schedule › Rules (`schedule/save-rules`). `bookings/create` refuses `channelOff`.
- **Pause:** `branches[].bookingsStatus` + `pausedUntil` (shell `bookings-status` action).
- **Modules:** `branches[].modulesOff` → `roles.hiddenModulesFor` → `session.hiddenModules` → sidebar / rail / tabs / `ModuleGate` / `actionRoute` / `canRead*` (§7.1).
- **Reviews:** the Facility profile rating «4.6 · 1,284 تقييم» = `reviewSummary` (Wave 5 D11: computed 4.6 from 1,284), not `org.rating`.
- **Users:** «مدير حسابكم» = `org.contract.accountManager` (exists); the Dashboard (Wave 7) links to Settings › Branches / Bank / Users.

---

## 7. Behaviour and business rules

### 7.1 Module per branch (§8 "hide the module without breaking flows")
Who reads module visibility today:
1. `roles.js` `hiddenModulesFor({ branch, role })`. SWITCHABLE = `home-care`, `services`; Bookings & cases is core and can't be switched off. It is unit-tested in `domain.test.js`.
2. `session.js` `hiddenModules`. With «كل الفروع», a module hides only if it is off in every branch. It also feeds `counts` and `homeCare.branchIds`.
3. Shell: `app-shell.jsx`, `portal-sidebar.jsx`, `portal-rail.jsx` via `nav-config.visibleGroups`.
4. `pages/module-gate.jsx`: a direct URL goes to `/`.
5. `route-top.jsx`, `page-context.jsx`, `states.jsx`: tabs and actions.
6. `actionRoute` (`server/actions.js`): 403 `forbidden` when the module is hidden.
7. `canReadBookings / Finance / HomeCare / Reviews / Schedule / Services` (server reads).
8. `homecare-actions.js` `homeCareBranchIds()`: scope for assign / auto-assign / new-plan / edit-plan / findVisit / findPlan / findPractitioner.
9. `homecare.js:452` (branch list without Home care).
10. `counts.js` (Home care badge).
11. `(dashboard)/layout.jsx`.

Switching (Branch sheet checkboxes / edit mode → `settings/branch-save { modules: { homeCare, services } }`):
- The write is `branches[].modulesOff`. Bookings stays checked + disabled («أساسية · ما تنقفل»).
- The effect is immediate: the next render of the sidebar and tabs for sessions on that branch.

**Carry-on rule (Q3, recommended)**
- Open visits / care plans / settlements / invoices of the branch keep their data and money.
- The finishing actions are not module-gated: field visit-status, code confirm, cancel visit, record payment.
- Only *create* paths use `homeCareBranchIds()`.
- Finance never reads `modulesOff`.
- Services off = the Services module leaves the nav; bookings keep using the catalogue; prices are copied from another branch (sheet hint).

**Tests (plumbing):**
- Switch Home care off for Aziziyah → the sidebar loses it; NB-HV-4821 can still be confirmed by the field user; `assign` on a new visit → 403; the settlement week still counts the visit.

### 7.2 Bank change (flow `contract-bank` full = admin with all branches)
1. Bank card «غيّر الحساب» → Dialog. On open: `settings/bank-change { step: 'send-code' }` → OTP to the owner (`org.ownerUserId` mobile ••2290), outbox `bank-otp`, valid 10 min. The hint «أرسلناه لجوال المالك اللي آخره 2290».
2. The user fills: new IBAN (Input `dir="ltr"`, live bank name «البنك: {bank}» once it validates), holder (prefilled `org.bank.holder`, hint «لازم يطابق السجل التجاري»), the bank letter (PDF / JPG / PNG ≤ 5 MB, Q32), the 6-digit code (`OtpField`).
3. «أرسل للتحقق» → `settings/bank-change { iban, holder, letter, otp }`.
   - Errors (builder copy):
     - `ibanInvalid` «الآيبان غلط، تأكد منه» / "Check the IBAN"
     - `notSaudi`
     - `sameAccount`
     - `holderRequired`
     - `letterRequired` «ارفع خطاب البنك»
     - `letterType`
     - `otpWrong` «الرمز غلط»
     - `otpExpired` «انتهى الرمز، اطلب رمز جديد»
     - `tooManyTries`
     - `pendingExists` «عندكم طلب تغيير قيد التحقق»
   - The result: `org.bankChange` pending, `dueAt` = +1 working day (Sun–Thu; Sun 4 Rajab 10:40 → Mon 5 Rajab 10:40), and `appliesFromWeek` = the first week that opens after verification (Q29). Toast bank. Outbox to the owner + account manager.
4. While pending:
   - The Bank card shows the current account (verified) plus a Warning Alert «فيه طلب تغيير للحساب اللي آخره {last4} · نتحقق منه خلال يوم عمل» (builder copy).
   - «غيّر الحساب» is disabled with that reason.
   - Finance: the badge «قيد التحقق» next to the current bank? **No.** The current account stays «موثّق»; Finance shows the pending note only (builder copy). Settlements keep going to `org.bank` (transfers copy `bank` at send time).
5. Dev only: `settings/bank-verify { outcome: 'verified'|'rejected', note? }`.
   - On verified, `org.bank` = the new account from `appliesFromWeek`. **Recommend** swapping `org.bank` at verification and keeping `transfers.bank` per week for history. The open week's transfer uses the snapshot taken when the week opened (Q29).
   - Rejected → «ما قدرنا نتحقق من الحساب الجديد» (builder copy) on the card + a notification `bank-change` (kind).

### 7.3 Users
- **Two-step sign-in:** required for all (policy text, no toggle; nothing to code beyond the stat).
- **Invite:** valid **7 days**.
  - An invited user can't act (no login in this build).
  - The «الدعوة معلّقة» badge shows until accepted (dev action `settings/invite-accept` → active).
  - An expired invite is shown as «الدعوة انتهت» / "Invite expired" (Secondary, builder copy), with Resend.
  - Resend → +7 days from now, toast resent.
  - The Resend menu item shows for invited / expired users only.
- **Invite form validation (builder copy):**
  - name required
  - mobile = Saudi `05xxxxxxxx` (`PhoneInput`, +966)
  - email valid and unique (`emailTaken`)
  - role required
  - ≥ 1 branch
  - A branch admin can only pick their branches (Q28).
- **Edit role / branches:**
  - It can't remove the last all-branch admin (`lastAdmin`).
  - It can't change your own role (`self`).
- **Pause access (alert):**
  - `status: 'paused'`; the user can't sign in.
  - Upcoming bookings stay («تظل لين تنقلها لطبيب ثاني»); nothing auto-moves.
  - Not self, not the last admin. Toast paused.
  - Resume (Q9).
- **«مو أنا»** (Not me): Q17.

### 7.4 Permissions — Q4 / Q5. Save → toast «تنطبق من الدخول الجاي». In the demo, apply at once on the next request (there is no sign-in): note it in the report.

### 7.5 Notification preferences
- **Scope:**
  - «إشعاراتي» = the user's own prefs: everyone (`notification-prefs` own).
  - «للمنشأة كلها» = `org.notificationDefaults`: admin only (Q24, Q28).
- **Locked cells** (new Nabdi booking: portal + sms; new-device sign-in: portal + sms) are always on and disabled (Switch `disabled`). Their aria / tooltip text = the lock note.
- **Each switch saves at once** (`settings/notification-prefs { scope, event, channel, on }`); 409 `locked`.
- **Quiet hours:** a switch + From / To Selects.
  - In that window, SMS and WhatsApp are not sent except the locked events (Q43).
  - From = To → 422 `sameTime` (builder copy).
  - Crossing midnight is allowed (23:00 → 07:00).
- **Delivery in the mock:** when an action writes a `notifications` row, it also writes an outbox row per recipient for each channel on and not quiet. This is the only place prefs are read; unit-test it.

### 7.6 Notifications page
- **Rows:** `notifications` visible to the user (Q40), newest first, grouped by Riyadh day relative to the demo clock (Q42).
- **Unread rows:** accent tint + Medium title + primary dot.
- **Read rows:** Regular title, no dot.
- **Row action:**
  - The action opens its target (§6.7 / Q38) and marks the row read.
  - Row click = same as the action; for rows without an action it opens `/services/log` (service), and does nothing for news.
- **Tabs:** All / Unread (`?tab=unread`). The unread count is in the tab and the sidebar badge (`counts.notifications`).
- **«علّم الكل مقروء»:** `notifications/read { all: true }` → toast with the count; the page refreshes.
  - At 768 only this round icon button (as drawn).
  - Hidden in the Empty state.
- **The header bell dot** = unread > 0 (`session.unread`, exists).
- **Roles:** the "invite pending" row needs `users-permissions`; security rows only for their user.

### 7.7 Help
- **Search:** `SearchInput` (placeholder «كيف أغيّر سعر خدمة» as drawn), Enter → the Article sheet in list mode with the results; no results → «ما لقينا شي، جرّب كلمة ثانية أو كلّم الدعم» (builder copy).
- **Popular chips** (4; 3 at 768 as drawn) → their article.
- **Topic cards** (6) → the Sheet with the topic's article list (Q18).
- **FAQ rows** (5) → the article.
- **Article sheet:**
  - «أفادك المقال؟» «إيه» / «لا» → `help/feedback`, toast feedback.
  - Then the row shows «شكرًا» (no second vote; builder copy).
  - Footer «سكّر» / «كلّم الدعم» → the Support dialog.
- **Guided tours card:** 4 rows filtered by role (Q20), «ابدأ» → toast tour + `help/tour-start { tour }` (stores per user). Wave 7 runs the steps. «جولة سريعة» (Q19).
- **Contact:**
  - Live chat (Q23)
  - Call `tel:920000123`
  - Ticket → the Support dialog.
- **Support dialog:**
  - Fields: topic Select (6 topics, default from context), branch Select (the user's branches, default = working branch), «وش المشكلة؟» Textarea (required, 10–1000 chars), optional image (Q32, PNG / JPG ≤ 5 MB).
  - The note «لا ترسل بيانات المرضى الطبية…» is enforced softly: reuse `reviews.personalDataIn` → 422 `personalData` «شلّنا رقم الجوال أو الهوية من الرسالة؟» (builder copy, list it).
  - Submit → `help/ticket` → a new ticket at the top of «تذاكركم», toast ticket {id}.
- **«تذاكركم»:** the user's tickets (an admin sees all of the org's tickets?) → **recommend** the org's tickets for the admin, own tickets for others.

### 7.8 Branches / Clinics
- **Add branch:**
  - Fields: name AR required, name EN required, city Select (Saudi cities list: builder copy, 10 cities), district, phone (landline `0[1-7]x xxx xxxx`, plain Input `dir=ltr`, as drawn), licence `\d{4}-[A-Z]{3}-\d{5}`, modules.
  - Result: branch `pending-licence` (toast «بانتظار تحقق نبضي من الترخيص»).
  - Duplicate name → 409 `duplicate`.
- **Edit:** the same fields; switching a module off follows §7.1.
- **Add clinic:**
  - The branch = the clinics filter branch (shown as the sheet description).
  - The specialty Select (`ResponsiveSelect`, grouped as `nabdiGroups`, searchable) is required.
  - Name required (prefilled from the specialty, «عيادة {specialty}»).
  - Doctors = `MultiSelect` of the branch's doctors (Q: drawn as a single Select) — optional.
  - «تطلع للمرضى في نبضي» checked by default.
  - Toast clinic.
- **«تطلع في نبضي» switch:**
  - It is effectively on only when the clinic has ≥ 1 live service and a Nabdi code (Q12); otherwise it is disabled with the reason.
  - A hidden clinic still takes front-desk and referral bookings: bookings never read `onNabdi`. Only the Nabdi search / app would.

### 7.9 Facility info
- **Save** (`settings/facility-save`, flow `facility`):
  - name AR / EN required
  - CR = 10 digits
  - VAT = 15 digits starting and ending with 3
  - unified = 9 digits starting 92
  - email
  - website
  - about ≤ 600 chars per language
- The MOH licence is disabled («يتغير عن طريق دعم نبضي»).
- Logo / photos: Q32.
- The save writes `org.lastEdit` → «آخر تعديل: {name} · {hijri}», toast saved.
- VAT / CR also feed invoices (`sellerOf` in `finance.js` reads `org`): one source.

### 7.10 Contract & channels
- **Contract:** read-only. The rates are rendered from `org.commission` (% with LRM / `<bdi>`). The worked example is computed with `breakdown(25000, nabdi online, rates)` (= 218.75). Downloads and messages: Q36.
- **Booking channels:** Q27. The note «لو قفلتوا قناة، الحجوزات اللي فيها تظل…» is the rule: channel off = no new slots (`availability.gridFor` `channelOff`), existing bookings untouched. Copy link: Q26.

---

## 8. Work split

### 8.1 Step 1: lead plumbing (main chat only)
1. **Seed:**
   - `scripts/seed/core.mjs`: org fields §6.1, branches §6.2 (+ Q2), clinics `specialtyCode` (Q12), users §6.4 (mobile, invite dates, `notificationPrefs`), permissions `flows` + `defaults` (§6.5).
   - New `scripts/seed/settings.mjs` (runs after `reviews.mjs`): notifications (§6.7), tickets (§6.8), helpTopics / helpArticles (§6.9, with the builder copy listed for the user), securityEvents, `settings.ticketSeq`.
   - Add it to `npm run seed`.
2. **Domain (pure, unit-tested):**
   - `src/lib/domain/specialties.js` (copy of the catalogue, Q12)
   - `src/lib/domain/iban.js` (validate, bank from code, mask)
   - `src/lib/domain/settings.js` (branch module label, clinic doctor line ICU data, invite days left, working-day add, quiet hours, `prefsFor(user, org)`, locked events)
   - `src/lib/domain/notifications.js` (visibility by flow, day group, time line, target route per kind)
   - `src/lib/domain/help.js` (`foldSearch` + search)
   - `roles.js` override reader (Q4) with tests "seed matrix ≡ FLOWS".
3. **Reads:**
   - `src/lib/server/settings.js`: `facilityPage`, `branchesPage`, `clinicsPage({ branch, status, all })`, `usersPage({ page })`, `permissionsPage`, `contractPage`, `bankPage`, `prefsPage({ scope })`, `channelsPage`, `settingsRights(s)` → `{ facility, users, contractBank, channels, prefsFacility, branchScoped }`
   - `src/lib/server/notifications.js`: `notificationsPage(s, { tab })`, the count for `counts.js`
   - `src/lib/server/help.js`: `helpPage(s)`, `articleById`, `searchArticles`, `ticketsFor`
4. **Actions** (`actionRoute`, `useModuleAction('settings' | 'notifications' | 'help')`):
   - Settings: `settings/facility-save`, `branch-save`, `branch-verify` (dev), `clinic-save`, `clinic-visibility`, `invite`, `invite-accept` (dev), `resend-invite`, `user-update`, `user-pause`, `user-resume`, `permissions-save`, `payment-method`, `bank-change` (send-code / submit), `bank-verify` (dev), `notification-prefs`, `quiet-hours`, `channel`, `logo` / `photo` (mock)
   - Notifications: `notifications/read`, `notifications/not-me`
   - Help: `help/ticket`, `help/feedback`, `help/tour-start`
   - Errors as §7.
5. **Module gating changes (Q3):** `homecare-actions.js` scopes + the `actionRoute` module flags on the finishing routes; tests §7.1.
6. **Contract rates carry-over (§6.11)** in `homecare.js` / `bookings.js` / `services.js` / `finance.js`.
7. **i18n:**
   - `PARTS.settings = ['org', 'team', 'money', 'prefs']`, `PARTS.notifications = ['list']`, `PARTS.help = ['center']` in `src/i18n/request.js` (empty `{}` files in both locales).
   - Base additions §2 key table (`settings.heads.notifications.description`, `readOnlyTip`, `errors.*`, `notifications.kinds/errors`, `help.actions.quickTour`, `help.topics.*`).
8. **Routes / sections:**
   - `sections.js` icon `shield-tick`; contract action → Outline (secondary)
   - `routes.js`: notifications secondary icon `setting-2`; help secondary «جولة سريعة»
   - `states.jsx`: support link `?support=1` (Q39)
   - The Permissions head icons
9. **Shared compositions** (portal, from DS parts, §9):
   - `portal/icon-tile.jsx`
   - `portal/settings/shared` (`InfoRow` label / value, `SettingsCard` head with a badge, `ReadOnlyTip`)
   - `portal/step-list.jsx` (numbered chips; used by Bank + Article)
   - `portal/file-pick-button.jsx` (Q32)
   - The page-level provider for the Support dialog (`help/support-provider` mounted in the app layout, so Settings / Contract / Article / states can open it): owned by builder C, mounted by the lead.

### 8.2 Step 2: parallel builders (disjoint folders)
- **A · Settings: organisation and team**
  - Pages: `(app)/settings/page.jsx` (Facility), `branches`, `clinics`, `users`, `users/permissions`
  - Components: `components/portal/settings/{facility,branches,clinics,users,permissions}/**`
  - Messages: `messages/<l>/settings/{org,team}.json`
  - Covers: Sheets Branch / Clinic / Invite (+ edit modes), Menus User / Branch / Clinic, Alert Pause user, toasts saved / branch / clinic / invite / resent / perms / paused, Settings Loading / Error per section, the read-only tooltips.
  - It replaces `SettingsSectionPage` usage for its sections; the shared Section head moves to `portal/settings/shared` (lead).
- **B · Settings: money, preferences and channels**
  - Pages: `settings/contract`, `settings/bank`, `settings/notifications`, `settings/channels`
  - Components: `components/portal/settings/{contract,bank,prefs,channels}/**`
  - Print view `/[locale]/print/settings/contract` (Q36)
  - Messages: `messages/<l>/settings/{money,prefs}.json`
  - Covers: Dialog Change bank (send code, OTP, file, errors), payment-method switches, the scope toggle, the notification matrix (mirrored by `dir`), quiet hours, channel cards + branch table, copy link, toasts bank / copied.
- **C · Notifications + Help**
  - Pages: `(app)/notifications/page.jsx`, `(app)/help/page.jsx`
  - Components: `components/portal/notifications/**`, `components/portal/help/**` (incl. the Support provider + dialog, the Article sheet, the topic list)
  - Messages: `messages/<l>/notifications/list.json`, `messages/<l>/help/center.json`
  - Covers: Alert Not me, the mark-all-read client action for the page-top primary, toasts allread / session / ticket / tour / feedback, Empty / Loading / Error.
- **Connect (lead, after the builders):**
  - The deep-link params in Bookings / Reviews / Finance payments / Schedule staff / Services (Q38, Q11)
  - The Finance bank note → `/settings/bank` + the pending note
  - Reviews empty → `/settings` (exists) and «كلّم الدعم» → `/help?support=1`
  - The branch switcher «إدارة الفروع» → `/settings/branches` (exists)
  - The user menu «تفضيلات الإشعارات» → `/settings/notifications` (exists)
  - `design-sync.json` frame → route for the 53 pairs

---

## 9. Missing from the DS (listed, not invented)

None of these exist in `src/components/{ui,nabdi,portal}`.
- **Plain compositions of DS parts** — the lead can add them as portal compositions, as in Waves 2–5:
  - **Icon tile 40** (accent / tone-soft square, radius-lg, icon 20): Bank methods, Channels, Notifications rows, Help topics. Wave 4 / 5 used inline markup.
  - **Notification row** (icon tile + title / meta / time + unread dot + action button).
  - **Help topic card**, **tour row** (icon + title + meta + «ابدأ»), **link row with chevron** (FAQ, topic article list), **support channel card** (button pinned bottom), **ticket row** (`portal/list-row.jsx` may cover rows).
  - **Label / value row** ("money row" on Contract / Bank).
  - **Numbered step list** (round 22 number chip + caption; Bank card, Article sheet). `nabdi/stepper.jsx` is a progress stepper.
  - **Permissions legend** (icon + caption ×3): add it to `permissions-matrix.jsx` (`PermissionKey` already exists there ✓).
  - **Logo letter tile 64 / 72**: the shell brand tile exists in `portal/app-shell` (reuse).
- **Real DS gaps (ask the design chat; code uses the stated fallback meanwhile):**
  1. **File upload / uploaded-file row** (bank letter with remove; logo; photos tile + dashed «أضف صورة» tile; support attachment). Fallback: Q32.
  2. **Two-option toggle** (Mine / Whole facility, drawn as Secondary + Outline buttons). Fallback: two Buttons with `aria-pressed` (Q35).
  3. **Copy field** (muted box + URL + Copy button). Fallback: `Input readOnly dir=ltr` + Outline sm Button.
  4. **Photo tile** (muted 80 tile with a `gallery` placeholder).
- **Not gaps (exist):**
  - `SectionNav` (+ the 768 Select)
  - `PermissionsMatrix`
  - `OtpField`, `PhoneInput`, `SearchInput`, `ResponsiveSelect`, `ResponsiveDialog`
  - `Sheet`, `AlertDialog`, `DropdownMenu`, `Switch`, `Checkbox`, `ChoiceRow`, `MultiSelect`
  - `StatCard` (text values like «للكل» must render: check), `Pager`, `Empty`, `Skeleton`, `Alert` (default / info / warning), `Badge`, `Avatar`, `Rating`

