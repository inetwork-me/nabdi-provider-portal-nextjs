# Wave 6 plumbing · Settings + Notifications + Help

This is the lead plumbing for Wave 6 (map: `docs/WAVE6_MAP.md`). Builders A, B and C build the pages on top of it. This doc gives them the read shapes, the action contracts, the message keys and the module split.

- Demo clock: Sun 4 Rajab 1448 = 2026-12-13 10:40 (Riyadh).
- Money is always in halalas.
- Every rate comes from the org contract (`contractRates()` / `org.commission`). Never hard-code one.

## 1. Decisions (final)

| # | Q | Decision |
|---|---|---|
| D1 | Q1, Q5–Q11, Q13, Q16, Q17, Q19–Q25, Q27, Q29–Q47 | The map's recommendation is taken as written. The specific calls are listed below. |
| D2 | Q2 | **The branch modules label is computed** (`branchModulesLabel`): `[]` → `all`, home care only → `noHomeCare`, both → `clinicsOnly`, services only → `noServices`.<br>Sharaie is seeded `modulesOff: ['home-care','services']`, so Amal and Maha lose the Services module but keep Bookings.<br>Booking reads (`servicesFor`, `doctorsFor`, `bookings/create`) are not gated on `services`. A test proves this.<br>Note: Sharaie had no live services or active doctors before this wave either (seed as before). |
| D3 | Q3 | **Switching a module off stops only NEW items.**<br>(a) `homeCareBranchIds()` is used only by the create paths: `assign`, `auto-assign`, `new-plan`, `add-session` (via `assertHomeCareOn`) and `add-practitioner`. `findVisit`, `findPlan` and `findPrac` use the plain branch scope.<br>(b) `module: 'home-care'` stays only on the create routes (assign, auto-assign, new-plan, add-session, add-practitioner). These finishing routes are not module-gated: call, cancel-visit, edit-plan, edit-practitioner, field-event, licence-decide, message, pause/resume-plan, pause/resume-practitioner, send-tracking-link, substitute-request/reply.<br>Finance never reads `modulesOff`.<br>(c) The Branch-sheet alert copy goes to **builder A**: `branchesPage` rows carry `openVisits`. |
| D4 | Q4, Q5 | **The permissions matrix is enforced as an override layer on `roles.js`.**<br>`access()` reads `OVERRIDES[role][flow]` first. `session.js` builds the overrides from the `permissions` collection on every request with `overridesFrom(rows)`, which is diff-based: only cells that differ from the `roles.js` default override anything. The client shell gets the same table through `shell.accessOverrides`.<br>Cell meaning: `can` → full; `view` → the flow's write-partial (own / request-only / home-services / open-case-only), else read; `none` → none. The admin column is locked.<br>The seed equals `roles.js`, and a unit test proves seeded matrix ≡ `roles.js` for every role × flow.<br>«احفظ» applies on the **next request**, because there is no sign-in in the demo (toast «تنطبق من الدخول الجاي»). |
| D5 | Q4 | `roles.js` wins where it disagrees with Figma. The derived doctor «الحجوزات: تعديل / إلغاء» cell is **none** (Figma draws «يشوف بس»). The doctor «الرد على التقييمات» cell = view = `own` (Wave 5 D14 kept). |
| D6 | Q12 | **Figma wins: a portal-local list of 33 specialties** (`src/lib/domain/specialties.js`): the Nabdi catalogue with the drawn short labels, MED-VASC folded in, plus MED-ORTHO «جراحة العظام» and MED-RAD «الأشعة».<br>`clinics[].specialtyCode` is nullable: null = «مو موجود في نبضي», and the Nabdi switch is disabled. |
| D7 | Q14 | **Doctor lines and service counts are computed** from `users.clinicId` and the live services of the clinic. `clinic-save` keeps `clinics[].doctors` (the calendar reads it) in step for the clinics it touches. Differences are logged in §1.1. |
| D8 | Q15 | **Seed items win.** Each notification row stores `ref`; its title and meta are built at read time (`notificationsPage`). The service row = **SL-2 knee MRI approved (5 Dec, Earlier)**; SR-1 is not re-seeded. |
| D9 | Q18 | `helpArticles` = the drawn settlement article + **7** new ones (the brief said 5), so every chip and FAQ row opens a real article: no-reply, accept-booking, check-in, price-review, negative-review, refunds, add-user.<br>Same anatomy for all: title, readMin, lead, 3 steps, note, related, keywords. Saudi conversational Arabic, no «تم». |
| D10 | Q26 | The copy toast reads «انتسخ الرابط» / "Link copied". |
| D11 | Q28 | **Org-wide writes need an admin with all branches** (`isOrgAdmin`): facility info, logo and photos, a new branch, permissions, bank change, payment methods, facility notification defaults, and the channel card switch (every branch). These return 403 `orgOnly`.<br>A branch admin edits their own branches and clinics, users whose branches are all theirs, invites to their own branches only (403 `branchNotYours`), and their branches' channel cells.<br>Read-only controls are disabled with `settings.readOnlyTip` «هذي لمدير النظام بس». `settingsRights(s)` tells the UI what is editable. |
| D12 | IBAN / Q31 | `validateIban`: SA + 22 digits + mod-97 = 1, bank from digits 5–6 (10 banks).<br>The stored IBAN is `SA4680000000608010164417` (Al Rajhi, passes mod-97, last 4 **4417**).<br>Tests and the dev prefill use `SA35 1000 0000 1234 5678 9012` (SNB).<br>The full IBAN never leaves the server: `repo.scrubOrg` and the page reads give the masked form and last 4 only. |
| D13 | Q29 | **The payout account is fixed when the week opens.** A change waits for Nabdi (`dueAt` = +1 working day). On verification, `org.bank` = the new account with `fromWeek` = the first week that opens after it, and `org.bankPrevious` = the old account. `payoutBankFor(org, week)` is used by `finance/transfer-step`.<br>Example: requested Sun 4 Rajab → verified Mon 5 Rajab → the 4–10 Rajab week (paid 11 Rajab) stays on ••4417; the new account pays from the week of 11 Rajab. `bankPage.currentPayday` = `2026-12-20`. |
| D14 | Q30 | **OTP:** sent to the owner (`org.ownerUserId` = u-sarah, ••2290) when the dialog opens (`step: 'send-code'`). It is valid 10 min, allows 5 tries, and can be resent after 60 s. These windows use real elapsed time, because the demo clock is fixed.<br>The code is random. Outside production it comes back as `demoCode` (Wave 2 pattern); the drawn `482916` is not hard-coded.<br>`org.bankChange` is seeded **null** (the drawn dialog is the empty start state). |
| D15 | Q32 | Uploads are mocked: only `{ name, size, type }` is stored, never the bytes. Logo and photos: PNG / JPG ≤ 5 MB, up to 8 photos. Bank letter: PDF / JPG / PNG ≤ 5 MB. Ticket image: PNG / JPG ≤ 5 MB. |
| D16 | Q33 | **Hind's invite moved to 2 Rajab** (`invitedAt 2026-12-11T09:00`, expires `2026-12-18T09:00`), so the drawn «تنتهي بعد 5 أيام» holds on 4 Rajab 10:40 (3.93 days → ceil 4 with the map's 1 Rajab).<br>The invite notification row (NT-0009) moved with it: «1 رجب» → **«2 رجب»**.<br>Resend = +7 days from now. |
| D17 | Q44 | Users have `mobile`. It is secret (`SECRET_BY_COLLECTION.users`) and only ever sent masked as «05•• ••• 2290». |
| D18 | Q16, Q40–Q43 | **Notifications are an event log** (`notifications` collection, NT-####).<br>Visibility: the role must hold the row's flow, the branch must be the user's, and the module must not be hidden. Security rows are for their user only.<br>Read state is per user (`readBy[]`).<br>`addNotification(row, { now })` writes the row plus one outbox row per visible active user on the channels their prefs allow, with quiet hours applied. This is the only place prefs are read for delivery.<br>Wired so far: `finance/transfer-step` send → `settlement-sent`; `settings/bank-verify` → `bank-change`. |
| D19 | Q17 | **«مو أنا»** ends the `securityEvents` row (`endedAt`), drops the device from the user's list, marks the row read, and sends an outbox `security-alert` (SMS + email) to every active org admin. The row action then reads disabled «انقفلت». |
| D20 | Q20, Q19 | **Tours by role** (`toursFor(role)`, full access to the tour's flow). `help/tour-start` stores `users[].prefs.tours.pending`; Wave 7 runs it. The Help page secondary «جولة سريعة» (`video`) is in `routes.js`, and builder C wires it to `firstDay`. |
| D21 | §6.11 | **Wave 5 rates carry-over:** home-care money, case totals, the service breakdown and the edit-price preview take `rates` from `contractRates()`. Numbers are unchanged: paying today **18,660.00**, this week net **2,464.50**, held **35,490.00**, rating **4.6 from 1,284**. |
| D22 | §7.8 | A landline is `01[1-7] xxx xxxx`. A 05 mobile is refused, because the map's `0[1-7]` would have let one through. A new branch is `pending-licence` until Nabdi checks it (dev `settings/branch-verify`). |
| D23 | §7.7 | Tickets: an org admin sees the org's tickets; everyone else sees their own. The next number is **NB-T-30455** (`settings.ticketSeq`). `personalData` = 422. |
| D24 | Q45, Q27 | Payment methods: bank transfer is locked (409 `methodLocked`), and at least one online method stays on (422 `lastMethod`).<br>Channels: the card switch writes every branch's `channelsOff`. Each branch keeps at least one channel on (422 `lastChannel`; Schedule › Rules keeps its Wave 3 `noChannel`). |

### 1.1 Differences from Figma (report to the user)
- **Clinics (Q14):**
  - Aziziyah internal medicine shows its real live services (2, not 14), and the other clinic counts are computed the same way.
  - Derm = «د. سلطان النفيعي».
  - Dental = «د. نوف الدوسري» + 1.
  - Undrawn clinics take their doctors and services from the seed.
- **Specialties (Q12):** MED-VASC is folded in to keep the count at 33.
- **Notification rows (Q15):**
  - Booking → NB-B-4821 «هند الغامدي · كشف باطنة» (3 min ago, 12 min left).
  - Late visit → NB-HV-4821 «نورة الخالدي».
  - Review → 3 Rajab 14:40 (Yesterday group).
  - Refund request → 8:40.
  - Conflict → «العزيزية والنسيم».
  - Settlement → **18,660.00** (Wave 5 D3).
  - Service → SL-2 knee MRI approved (5 Dec).
  - Invite → 2 Rajab (D16).
- **Permissions:** the doctor book-change-cancel cell is «ما يقدر» (D5).
- **Bank:** the seeded state has no pending change. The drawn pending note appears only after a real submit.

### 1.2 Copy for the user to check (none of it is drawn; it was written in Saudi conversational Arabic)
- **Help articles (D9)**, in `scripts/seed/settings.mjs` → `data/seed/helpArticles.json`. Lead, steps and note are AR + EN.
  - no-reply «وش يصير لو ما رديت على حجز نبضي خلال 15 دقيقة؟»
  - accept-booking «كيف أقبل حجز نبضي؟»
  - check-in «كيف أسجل حضور مريض برمزه؟»
  - price-review «ليش سعري الجديد بانتظار مراجعة نبضي؟»
  - negative-review «كيف أرد على تقييم سلبي؟»
  - refunds «كيف أرجّع المبلغ لمريض؟»
  - add-user «كيف أضيف مستخدم للبوابة؟»
- **settings/org:**
  - Facility types (Q47): مستشفى عام · مستشفى تخصصي · مجمع طبي · عيادة · مركز رعاية منزلية.
  - Row menus «إجراءات {branch}» / «إجراءات {clinic}».
  - Branch status «بانتظار تحقق نبضي».
  - Clinic filters: «الفرع», «الحالة», «{branch} · {n} عيادة», «تطلع في نبضي» / «مخفية».
  - Doctor-line plurals («وطبيبين», «وطبيبة», «و# أطباء»), «ما فيه أطباء للحين», «مو موجود في نبضي», «اعرض أقل».
  - Branch sheet: «عدّل الفرع», «اختر المدينة», the open-visits alert «فيه # زيارة مفتوحة بهالفرع، تكمل لين تخلص.» (plural forms), and 10 cities.
  - Clinic sheet: «عدّل العيادة», «اختر التخصص», «اختر الأطباء», name prefill «عيادة {specialty}».
  - Clinic menu «اعرضها في نبضي».
- **settings/team:**
  - «ما فيه دعوات معلّقة», «الدعوة انتهت», «إجراءات {name}», pager «{from}–{to} من {total} مستخدم».
  - Edit sheet: «عدّل المستخدم», «اختر الدور».
  - «رجّع الدخول», toast «رجع دخول المستخدم».
  - The female and neutral forms of the Pause alert.
- **settings/money:**
  - Pending note «فيه طلب تغيير للحساب اللي آخره {last4} · نتحقق منه خلال يوم عمل» and rejected «ما قدرنا نتحقق من الحساب الجديد».
  - File controls: «ارفع الخطاب», «شيل الملف».
  - Code: «أرسل الرمز مرة ثانية», «تقدر تطلب رمز جديد بعد # ثانية».
- **settings/prefs:** copy-failed toast «ما قدرنا ننسخ الرابط» · «انسخه بيدك من المربع».
- **notifications:**
  - Service rejected «نبضي ما وافق على خدمة».
  - «انقفلت» (session ended), «الدعوة انتهت».
  - Bank change, verified: «نبضي تحقق من الحساب الجديد» · «آخره {last4} · التسويات تنزل فيه من أسبوع {date}».
  - Bank change, rejected: «… تظل في الحساب الحالي».
  - Action «شوف الحساب».
  - Time «الحين».
  - Kind names (11).
  - Errors «هالجلسة انقفلت من قبل», «هذا الإشعار مو لك».
- **help/center:**
  - «ما عندكم تذاكر للحين», «اختر الموضوع», «شيل الصورة».
  - «ل{name} · مدير حسابكم», «شكرًا», «نتايج البحث».
  - «ما لقينا شي، جرّب كلمة ثانية أو كلّم الدعم», «رجوع للقائمة».
  - Help base: «جولة سريعة».
- **settings base:**
  - `readOnlyTip` «هذي لمدير النظام بس».
  - Gendered role names.
  - The 47 error strings (`settings.errors.*`) and the 9 help errors (`help.errors.*`).
- **Changed by the lead:** `help.errors.personalData` AR «شلّنا رقم الجوال أو الهوية من الرسالة؟» (read as a question) → «شيل رقم الجوال أو الهوية من الرسالة».
- **Open choice:** EN "Undo" is used for «تراجع» on the Facility save bar only. The Pause-user and Not-me alert cancels stay "Back".

## 2. Data (`npm run seed` → … → `reviews.mjs` → `settings.mjs`)
- **`org`** (§6.1):
  - `typeKey`, `profileUrl`, `ownerUserId`, `logo`, `photos[4]`, `lastEdit`
  - contract `status`, `startHijri`, `renewsHijri`
  - bank: full `iban` (secret), `bankCode`, `verifiedAt`, `fromWeek`
  - `bankChange`, `bankOtp` (secret), `bankPrevious`, `bankChangeSeq`
  - `paymentStats.madaPct` 61
  - `notificationDefaults { events, quiet }`
- **`branches`:** `cityKey`, `district`, `licence`, `status`, `createdAt`, `modulesOff`, `channelsOff`.
- **`clinics`:** `specialtyCode`, `createdAt`. The stored `doctors` count is kept for the calendar.
- **`users`:** `mobile` (secret), `invitedAt` / `inviteExpiresAt` / `invitedBy`, `pausedAt` / `pausedBy`, `lastSignInAt`, `devices[]`, `notificationPrefs`, `prefs.tours`.
- **`permissions`:** 16 rows `{ key, group, label, flows, values, defaults }`.
- **`settings.ticketSeq`:** 30454.
- **New collections:**
  - `notifications` (NT-0001…0010; 5 unread for Sarah)
  - `tickets` (NB-T-30418 in review, NB-T-30377 solved)
  - `helpTopics` (counts 14/9/7/11/10/8)
  - `helpArticles` (8)
  - `helpFeedback` (empty)
  - `securityEvents` (SE-0001, Chrome on Windows, 3 Rajab 11:02)

## 3. Domain + reads
- **Domain (pure, unit-tested in `tests/unit/settings.test.js`):**
  - `domain/iban.js`
  - `domain/specialties.js`
  - `domain/prefs.js` (import-free: seeds use it)
  - `domain/settings.js`
  - `domain/notifications.js`
  - `domain/help.js`
  - `domain/roles.js` (Q4 layer: `PERMISSION_ROWS`, `defaultCell`, `overridesFrom`, `setAccessOverrides`, `baseAccess`)
- **`server/settings.js`** — pass `await getSession()`. The shapes are in the JSDoc.
  - `settingsRights(s)` → `{ orgAdmin, facility, branches, clinics, users, permissions, contractBank: full|read|none, bankChange, methods, channelsMaster, channelsBranch, prefsFacility, branchIds }`
  - `facilityPage(s)`
  - `branchesPage(s)`: rows with `status`, `modules`, `modulesLabel`, `openVisits`, `canEdit`
  - `clinicsPage(s, { branch, status, all })`: first 8 rows unless `all`; `doctors` = `doctorLine`; `nabdi: { allowed, reason }`
  - `usersPage(s, { page })`: 8 per page; rows via `userRow` with `can: { edit, pause, resume, resend }`
  - `permissionsPage(s)`
  - `contractPage(s)`: `rates`, plus `example` = breakdown 250.00 Nabdi online
  - `bankPage(s)`: `bank`, `last`, `next`, `change`, `currentPayday`, `owner.last4`, `otp`, `methods`, `gateway`. `bank` is null for branch-scoped users.
  - `prefsPage(s, { scope })`
  - `channelsPage(s)`
- **`server/notifications.js`:**
  - `notificationsPage(s, { tab })`: groups today / yesterday / earlier; each row has `data`, `href`, `action { key, href, run, disabled }`, `time`, `source`
  - `markRead`
  - `addNotification`
  - `notMe`
  - `unreadFilter` (the shell badge `counts.notifications` is per user)
- **`server/help.js`:**
  - `helpPage(s)`: topics with article titles, chips, faq, tours by role, tickets, supportPhone, branches, branchId, and this user's `feedback` votes
  - `articleById`
  - `searchArticles(query)`
  - `ticketsFor(s)`

## 4. Actions
POST `/api/actions/<module>/<name>` (`useModuleAction('settings' | 'notifications' | 'help')`).
- Errors look up `settings.errors.<key>`, `notifications.errors.<key>` or `help.errors.<key>`, then fall back to `common.errors`. The status codes are in `booking-actions.STATUS`.
- "Dev" marks a `devOnly()` route (403 in production).

| Route | Flow / need | Body → result |
|---|---|---|
| settings/facility-save | facility, org admin | partial `{ name, typeKey, cr, vat, unifiedNumber, email, website, address, about }` → `{ org, lastEdit }` |
| settings/logo · settings/photo | facility, org admin | `{ file \| null }` · `{ file }` or `{ remove: index }` → `{ logo }` · `{ photos }` |
| settings/branch-save | facility | `{ id?, name, cityKey, district, phone, licence, modules: { homeCare, services } }` → `{ branch, created }` (new = org admin, `pending-licence`) |
| settings/branch-verify (dev) | facility | `{ id }` → `{ branch }` |
| settings/clinic-save | facility | `{ id?, branchId, specialtyCode, name?, doctorIds?, onNabdi?, location? }` → `{ clinic, created }` |
| settings/clinic-visibility | facility | `{ id, on }` → `{ clinic }` (422 `notOnNabdi` / `noLiveService`) |
| settings/invite | users-permissions | `{ name, sex, mobile, email, role, branchIds, clinicId? }` → `{ user }` |
| settings/invite-accept (dev) · resend-invite | users-permissions | `{ id }` → `{ user }` |
| settings/user-update · user-pause · user-resume | users-permissions | `{ id, role?, branchIds?, title? }` · `{ id }` → `{ user }` (409 `self` / `lastAdmin` / `alreadyPaused` / `notPaused`) |
| settings/permissions-save | users-permissions, org admin | `{ values: { [rowKey]: { [role]: can\|view\|none } } }` → `{ changed, rows }` |
| settings/payment-method | contract-bank, org admin | `{ method, on }` → `{ methods }` |
| settings/bank-change | contract-bank, org admin | `{ step: 'send-code'\|'resend' }` → `{ otp, ownerLast4, demoCode? }` · `{ step: 'submit', iban, holder, letter, otp }` → `{ change }` |
| settings/bank-verify (dev) | contract-bank, org admin | `{ outcome: 'verified'\|'rejected', note? }` → `{ outcome, fromWeek }` |
| settings/notification-prefs | notification-prefs (write) | `{ scope: 'mine'\|'facility', event, channel, on }` (409 `locked`) |
| settings/quiet-hours | notification-prefs (write) | `{ scope, on, from, to }` → `{ scope, quiet }` |
| settings/channel | booking-channels | `{ channel, on, branchId? }` → `{ branches: [{ id, channelsOff }] }` |
| notifications/read | any role | `{ ids }` or `{ all: true }` → `{ marked, unread }` |
| notifications/not-me | any role | `{ id }` → `{ event, notified }` |
| help/ticket | any role | `{ topic, branchId, text, image? }` → `{ ticket }` |
| help/feedback | any role | `{ articleId, helpful }` → `{ articleId, helpful }` (409 `alreadyVoted`) |
| help/tour-start | any role | `{ tour }` → `{ tour, href }` |

`actionRoute(null, …)` means any signed-in role (new in Wave 6).

## 5. i18n, routing, counts
- **`PARTS`:** `settings: ['org','team','money','prefs']`, `notifications: ['list']`, `help: ['center']`. Builders own those part files; the base keys are in §1.2.
- **`sections.js`:** Permissions icon `shield-tick`; «حمّل العقد» is secondary (Outline, `document-download`).
- **`routes.js`:** the Notifications secondary icon is `setting-2`; Help gains the secondary «جولة سريعة» (`video`).
- **`states.jsx`:** the Error «كلّم الدعم» opens `/help?support=1` (Q39).
- **Badge:** `counts.notifications` is computed per user (visible and unread).

## 6. Builder split (map §8.2)
- **A · organisation and team:**
  - Pages `settings` (Facility), `settings/branches`, `settings/clinics`, `settings/users`, `settings/users/permissions`
  - Components `components/portal/settings/{facility,branches,clinics,users,permissions}/**`
  - Messages `settings/{org,team}.json`
  - Reads `facilityPage`, `branchesPage`, `clinicsPage`, `usersPage`, `permissionsPage`, `settingsRights`
  - Actions facility-save, logo, photo, branch-save, clinic-save, clinic-visibility, invite, resend-invite, user-update, user-pause, user-resume, permissions-save
  - Owns the Q3 open-visits alert in the Branch sheet
- **B · money, preferences and channels:**
  - Pages `settings/contract` (+ print view `/[locale]/print/settings/contract`), `settings/bank`, `settings/notifications`, `settings/channels`
  - Components `components/portal/settings/{contract,bank,prefs,channels}/**`
  - Messages `settings/{money,prefs}.json`
  - Reads `contractPage`, `bankPage`, `prefsPage`, `channelsPage`
  - Actions payment-method, bank-change, notification-prefs, quiet-hours, channel
- **C · Notifications and Help:**
  - Pages `notifications`, `help`
  - Components `components/portal/notifications/**`, `components/portal/help/**` (the Support provider + dialog, the Article sheet)
  - Messages `notifications/list.json`, `help/center.json`
  - Reads `notificationsPage`, `helpPage`, `articleById`, `searchArticles`, `ticketsFor`
  - Actions notifications/read, not-me, settings/resend-invite (the row action), help/ticket, feedback, tour-start
- **Not built by the lead (left for the builders or the connect step):** the §8.1-9 shared compositions (icon tile, `portal/settings/shared`, step list, file-pick button, the Support provider mount), the deep-link params (Q38, Q11), the Finance bank pending note, and `design-sync.json`.
