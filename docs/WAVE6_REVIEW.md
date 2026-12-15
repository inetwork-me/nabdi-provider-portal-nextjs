# Wave 6 review: Settings + Notifications + Help (independent, read-only)

Repo `D:\INetwork\Nabdi\Provider Portal\provider-portal-web` at `74334c7` (scope `9d63501..HEAD`, 22 commits). Dev server :3400, demo clock Sun 4 Rajab 1448 / 13 Dec 2026 10:40.
How I checked:
- I read every new route under `src/app/api/actions/{settings,notifications,help}`, `server/settings-actions.js`, `server/settings.js`, `server/notifications.js`, `server/help.js`, `domain/{settings,notifications,help,roles}.js`, the `session.js` / `actions.js` / `repo.js` changes, and the main Wave 6 views.
- I ran flows through the API with `pp_as=<role>` (scripts in `scratchpad\w6review\t1–t8.cjs`). For the branch admin (Turki, `u-turki`, Naseem) I set `data/db/settings.json › currentUserId` after a fresh read, then reset.
- I grepped the RSC payload of all 12 new pages for 4 roles (admin, accountant, receptionist, doctor): no full IBAN, no OTP, no staff mobile, no `bankOtp`. The `"mobile"` / `checkInCode` hits are message keys only.
- Module switch test: Home care off for Aziziyah via `settings/branch-save`, then the pages for coordinator / field / admin, then the finishing actions.
- Playwright shots AR/EN at 1440 and 768 + a 390 sweep (`scratchpad\w6review\shots\`). No horizontal overflow, no console or hydration errors on any page.
- `vitest run`: 311/311 pass.
- I reset the store after every write test and at the end.

Counts: **1 blocker · 5 major · 9 minor · 8 nits**.

The SERVER list and the UI list touch different files, so two fixers can work in parallel. The one shared file is noted (M4 touches `pages/module-gate.jsx`; it is on the SERVER side).

---

# SERVER (lib/server, lib/domain, app/api, module gate)

## Blocker

### B1: A non-admin role with «المستخدمون والصلاحيات» can mint an org admin, then pause and demote the owner
- **Flow I ran (t7.cjs):**
  1. Admin: `settings/permissions-save { values: { 'users-permissions': { accountant: 'can' } } }` → 200. This is a normal matrix edit (D4).
  2. Accountant (Abdulaziz, `branchIds: 'all'`): `settings/user-update { id: 'u-turki', role: 'admin', branchIds: 'all' }` → **200**. Turki is now an org admin.
  3. Accountant: `settings/user-pause { id: 'u-sarah' }` → **200**. Then `settings/user-update { id: 'u-sarah', role: 'field', branchIds: ['aziziyah'] }` → **200**.
- **What goes wrong:**
  - Sarah is `org.ownerUserId`, the person the bank OTP goes to (D14). She is paused and demoted by an accountant.
  - The accountant also could `settings/invite { role: 'admin', branchIds: 'all' }` with their own second email. D11 says org-wide writes need an org admin, but handing out the admin role / all branches is not treated as org-wide.
  - `isLastAdmin` only protects the last one. Once step 2 made a second org admin, step 3 passes.
- **Cause:**
  - `src/lib/server/settings-actions.js:245-255` (`branchIdsFrom`): `'all'` is allowed when `s.user.branchIds === 'all'`, not when the caller is an org admin.
  - `:281` (invite) and `:323-326` (user-update) accept any role, `admin` included, from any role that holds `users-permissions`.
  - `:264` (`requireManage`) lets a caller on all branches manage org admins.
- **Fix:**
  - Only `isOrgAdmin` may set `role: 'admin'` together with `branchIds: 'all'`, or touch a user who is an org admin.
  - A branch admin may give `admin` on their own branches only, which is what Q28 allows today.
  - A non-admin caller may not assign or remove the `admin` role at all (403 `orgOnly`).
  - Refuse pausing or demoting `org.ownerUserId` (409 `owner`), or at least require an org admin to do it.
  - Add route tests for the three calls above.

## Major

### M1: The OTP lock can be reset without limit: «إرسال الرمز» gives 5 fresh tries every time
- **Flow I ran (t1.cjs):**
  1. `bank-change { step: 'send-code' }`.
  2. 5 wrong `submit` → `tooManyTries` 429.
  3. `{ step: 'resend' }` → 429 `resendTooSoon` (good).
  4. But `{ step: 'send-code' }` again → **200**, a new code with `triesLeft: 5`.
- **What goes wrong:**
  - There is no limit on guesses: 5 per call, any number of calls.
  - Each call also sends an SMS to the owner (outbox `bank-otp`), so the owner can be flooded.
  - The dialog itself calls `send-code` on every opening (`change-bank-dialog.jsx:105-108`). Close and reopen = a new code and fresh tries.
- **Cause:** `settings-actions.js:420-426`. Only `step === 'resend'` checks the 60 s window. `send-code` never looks at an existing live or locked code.
- **Fix:**
  - Apply the 60 s window to both steps.
  - Keep a live code if one exists: `send-code` returns the current state with no new SMS.
  - Keep a locked state until the 10-min window ends, and cap the number of codes per hour (for example 5 → 429 `tooManyCodes`).

### M2: New clinics in two new branches get the same id; then one edit changes both clinics
- **Flow I ran (t8.cjs):**
  1. `branch-save` new «Branch A» → `br-1`, then «Branch B» → `br-2`.
  2. `clinic-save { branchId: 'br-1', specialtyCode: 'DERM' }` → `cl-br-derm-1`.
  3. The same for `br-2` → `cl-br-derm-1` **again**.
  4. `clinic-visibility { id: 'cl-br-derm-1', on: false }` → both rows flipped (`br-1:false`, `br-2:false`).
- **What goes wrong:** `insertRow` does not check for duplicates, and `patchRow` maps every row with that id. Edits, doctor moves (`users.clinicId`) and service links hit both clinics.
- **Cause:** `settings-actions.js:203-204`. The id is `cl-${branchId.slice(0, 2)}-…-${count in branch + 1}`. Every new branch id starts `br-`.
- **Fix:** Build the id from the whole branch id (or a global sequence), and check the new id is unused before `insertRow`.

### M3: Turning Home care off for a branch leaves its open visits with no portal page
The §8 Wave 6 row says «hide the module without breaking flows».
- **Flow I ran (t2.cjs):**
  1. `branch-save { id: 'aziziyah', modules: { homeCare: false } }`. 45 open Aziziyah visits.
  2. Coordinator / field / admin: `/ar/home-care`, `/ar/home-care/visits`, `/ar/home-care/visits/NB-HV-4821` all **redirect to `/`** (`NEXT_REDIRECT`).
  3. The API carries on, as D3 says: field `arrived` / `confirm` / `done` 200, coordinator `cancel-visit` 200, `assign` 403, `send-tracking-link` 200.
- **What goes wrong:**
  - D3 kept the finishing *routes* open, but no screen reaches them. The coordinator can't cancel, track, call, substitute or send a tracking link for the 45 open visits from the portal.
  - The «زيارة منزلية متأخرة» notification for NB-HV-4821 also disappears. `visibleTo` hides rows whose module is hidden for that branch (`domain/notifications.js:57-62`).
  - Only the dev field simulator still works.
  - The Branch sheet alert promises «فيه # زيارة مفتوحة بهالفرع، تكمل لين تخلص».
- **Cause:**
  - `src/components/portal/pages/module-gate.jsx:26` redirects whenever the module is in `hiddenModules`.
  - `hiddenModulesFor` treats "off for new items" the same as "no access".
- **Fix (lead to choose):**
  - (a) Keep the module visible (nav + pages, create buttons disabled with a reason) while the branch still has open visits or active plans; hide it once they reach 0.
  - Or (b) let `module-gate` pass the visit/plan detail routes and a filtered «مفتوحة» list when open items exist.
  - Either way, don't hide `visit-late` rows of open visits in `visibleTo`.

### M4: Notifications show rows outside the user's scope (field: other practitioners' patients; branch admin: org-wide money)
- **Flow I ran (t6.cjs, t4.cjs):**
  - `pp_as=field` (Mona, `pr-mona`) sees NT-0002 «زيارة منزلية متأخرة» for **Nawaf's** visit NB-HV-4821, with the patient's name «نورة الخالدي».
    - Its «تابع الزيارة» link goes to a visit that `findVisit` refuses (own scope) → not found.
  - Turki (Naseem branch admin) sees NT-0004 «انصرفت تسوية 18,660.00 ر.س · مصرف الراجحي ••4417».
    - Yet `/settings/bank` gives him `bank: null` and Finance shows his branch only (Wave 5 S6).
    - The org-wide `bank-change` rows (new last 4, `fromWeek`) reach him too.
    - Map §1.4: a one-branch admin sees «rows for their branch».
- **Cause:** `src/lib/domain/notifications.js:47-66`.
  - `visibleTo` applies the `own` check only to `review-new`. `track-visit: own` for field users is ignored.
  - `branchId: null` rows only need the flow, and `access()` is role-based (admin = full) without the org-wide check the reads use.
- **Fix:**
  - `visit-late` with `a === 'own'` → visible only when the visit's practitioner is the user's.
  - Org-wide finance rows (`settlement-sent`, `bank-change`) → only for `isOrgAdmin` or the all-branch accountant, the same rule as `bankPage.orgView` / `settlementsTab`.
  - Also apply this in `addNotification`, so the outbox doesn't SMS them.

## Minor

### m1: Paused and invited users can still act
`src/lib/server/session.js:35-39`
- Pausing `u-noura` and then running `help/ticket` as receptionist → 200. The whole portal renders for her.
- §7.3 says a paused user «can't sign in» and an invited user «can't act». In the demo `?as=` picks the first user of a role even when that user is paused.
- **Fix:** If `user.status` is `paused`, or the user is still invited, `getSession` returns no role (fail closed), and `?as=` skips non-active users.

### m2: The invite takes any `clinicId`
`settings-actions.js:288`
- Turki invited a doctor on Naseem with `clinicId: 'cl-az-int'` (Aziziyah) → 200. `clinicId: 'nope'` → 200 too. After accept, the doctor counts under an Aziziyah clinic (Q14 lines) that Turki can't manage.
- **Fix:** The clinic must exist and be in one of the invitee's branches, else 422 `invalidBody`.

### m3: `branch-save` without `modules` switches every module back on
`settings-actions.js:143-145`
- `m.homeCare ?? true`: an edit that leaves `modules` out turns Home care and Services on again. Example: Naseem and Sharaie are seeded off.
- The sheet always sends `modules`, but the API is documented as the contract for builders and tests.
- **Fix:** When `modules` is missing, keep `old.modulesOff`.

### m4: A second bank change in the same week overwrites `bankPrevious`
`settings-actions.js:475-476` + `domain/settings.js:157-161`
- Change 1 verified (A→B, `fromWeek` 20 Dec), then change 2 requested and verified the same week (B→C, `fromWeek` 20 Dec).
- Now `bankPrevious` = B, so the 13–19 Dec week pays to **B**. B was never the account fixed when that week opened. It should be A (Q29).
- **Fix:** When the current `bank.fromWeek` is still in the future, keep the existing `bankPrevious`. Or refuse a new change until `fromWeek` has started (409 `changeStarting`).

### m5: The owner can be paused or demoted by any org admin
`settings-actions.js:336-345`, `:318-334`
- `org.ownerUserId` gets the bank OTP (D14). With 2+ org admins, the owner can be paused, and then no OTP can reach a live user.
- Covered by the B1 fix if the owner guard is added there.

---

# UI (components, messages)

## Minor

### m6: FAQ and article-list chevrons point the wrong way in Arabic (double flip)
`src/components/portal/help/link-row.jsx:27`
- It picks `arrow-left-2` for `ar`. But `Icon` already mirrors directional icons in RTL (`icons.jsx:459-460`), so the AR chevron renders as «›» pointing right. Figma 2027:6668 draws «‹». See `shots\help-ar-1440.png` and `crop-faq.png`.
- **Fix:** Always use `arrow-right-2` and let the auto-flip do it. Or pass `flip={false}`.

### m7: Opening a notification doesn't update the badge or the list
`notifications-view.jsx:43-46, 84, 109`
- `markRead` is fire-and-forget, with no `router.refresh()`. The app layout persists across client navigation, so the sidebar «الإشعارات 5» badge and the bell dot stay stale.
- Going back to `/notifications` can show the row still unread (Router Cache) until a hard reload.
- **Fix:** After the POST resolves, call `router.refresh()`. Or mark the row read on the server read of the target page.

### m8: Fast toggles in Notification settings can lose a change
`src/components/portal/settings/prefs/prefs-view.jsx:85-90` (matrix) and `:148-154` (quiet)
- `toggle` / `save` build the next state from the render-time `events` / `quiet`.
- Change «من» then «إلى» quickly: the second call sends the old `from` → the server stores the old from with the new to, and the first change is lost.
- Two quick matrix switches: the second optimistic set overwrites the first on screen.
- **Fix:** Use functional `setState` and send only the changed field. Or queue the saves.

### m9: A second native `<input type="file">` outside the agreed fallback
`src/components/portal/settings/facility/facility-view.jsx:320` (photos). The agreed fallback is the one inside `file-pick-button.jsx`. **Fix:** Use `FilePickButton` (or its hook) for photos too.

## Nits
- **N1:** Switches `size="sm"`: the hit area is about 36×40 below md (`ui/switch.jsx` adds −inset-x-1 / −inset-y-3). It is under 44×44 on Clinics «تطلع في نبضي», Bank methods, Channels, the Prefs matrix (390 sweep). DS-level: widen the inset to `-inset-x-2` for `sm`.
- **N2:** The notification row action «رد» is 37 px wide at 390 (`notifications-view.jsx:92`). Give it `min-w-11`.
- **N3:** The Help chips are in the reverse order of Figma. Figma (right → left after «الأكثر بحثًا»): إضافة مستخدم · استرداد · تسجيل حضور · قبول حجز نبضي. Code: قبول … first.
- **N4:** The Channels «الحجز أونلاين» copy box: Figma 2025:6212 has the URL at the start and «انسخ» at the end. Code has them swapped (`channels-view.jsx` `CopyLink`).
- **N5:** The Bank «لو تبي تغيّر الحساب» step list uses body text, foreground. Figma uses caption, muted. The two cards are equal width (416/415). Figma has 392 methods / 440 account.
- **N6:** The Unread tab shows the count as a badge. Figma has «غير المقروءة · 5» as text. Consistent with earlier waves' `TabsRow`; listed only.
- **N7:** The Branch sheet submit for read-only users is `aria-hidden` + `tabIndex -1` while still visible (`branch-sheet.jsx:217`). Use `disabled` plus the read-only tip, as the other sheets do.
- **N8:** Untracked `1440-*.png` / `768-*.png` shots sit in the repo root (not from this review). Delete them, or add them to `.gitignore`, before the commit.

---

## Checked and fine
- **CSRF:** every new action goes through `actionRoute` → `readJson` (origin = host, JSON content type). `help/search` is GET and needs a session.
- **Org-only (D11):** Turki gets 403 `orgOnly` on facility-save, a new branch, the channel master, permissions-save, bank-change, payment-method and facility prefs. He gets 403 `forbidden` on another branch's edit / clinic / channel cell, `branchNotYours` on inviting to Aziziyah, and `forbidden` on pausing Sarah or Khalid (multi-branch). Receptionist / doctor / accountant get 403 on the admin writes.
- **Self and admin column:** `user-update` on self → 409 `self`. permissions-save with `admin` → 400. The admin column is forced to `can`.
- **Bank OTP:** a wrong code counts a try (the store writes before the throw). 5 → 429. Resend within 60 s → 429. Success clears `bankOtp`, and replaying the same code → 409 `pendingExists`.
- **Secrets:** no full IBAN or code in any response. The `change` response drops `iban`. `/api/org` is scrubbed.
- **Business rules:**
  - Payment methods keep ≥ 1 online (422 `lastMethod`); bank transfer locked.
  - Channels keep ≥ 1 per branch (422 `lastChannel`).
  - The invite expiry is 7 days, and Hind shows «تنتهي بعد 5 أيام».
- **Dev-only routes:** `bank-verify`, `branch-verify`, `invite-accept` and `field-event` call `devOnly()`.
- **Tickets:** the personal-data guard catches 05…, +966…, Arabic-Indic digits and a 10-digit ID. A branch outside the user's → 422.
- **Read state and grouping:**
  - Read state is per user: the receptionist's mark-all marked 2 of her rows and left Sarah's 5 unread.
  - Day groups match the demo clock (Today 4 Rajab / Yesterday 3 Rajab / Earlier).
  - The badge is per user: admin 5, receptionist 2, accountant 4.
- **Module switch:** the create paths stop (`assign` 403) and the finishing routes run (see M3 for the UI gap). Finance never reads `modulesOff`.
- **UI rules:**
  - No physical `ml-/mr-/pl-/pr-/left-/right-/text-left/right` classes in the 62 new or changed UI files.
  - No ghost buttons added, no gold, no «تم» in the Wave 6 Arabic messages or help articles.
  - IBAN, phones, ticket ids and the demo code are LTR (`dir="ltr"` / `<bdi>`).
- **States:** Loading / Error exist for settings (`settings/loading|error.jsx` + `SectionDevState`), notifications and help. Empty exists for notifications (ModuleEmpty), clinics, tickets and pending invites.

## Follow-up (lead, 2026-12-15)

Fixed: B1, M1–M4, m1–m9, N1–N7 (server fixes fe17796 + 98922b8, UI fixes 3fef7fb).

Lead decision M3: a branch with a module switched off but still holding open items (Home care: open visits, active or paused plans) is in **closing-down** mode. The module stays listed, the pages and finishing actions keep working, and every create action is refused and shown disabled with «الرعاية المنزلية مقفلة بهالفرع، الزيارات المفتوحة بس تكمل». Once nothing is open, it hides.

Final checks: lint clean · vitest 327/327 · build 268 pages · sweep 104/104 (Bookings…Reviews + 9 Settings sections, Notifications, Help × AR/EN × 1440/768) · Bookings e2e 51/51 · role checks: the bank account (masked) is visible only to all-branch admins and accountants.

Still open:
- No visual "closing" marker in the sidebar (the module just stays listed).
- Other disabled controls (bank, channels, prefs, facility logo, clinics list, dispatch) still sit aria-hidden inside the tooltip wrapper; only the branch / clinic sheets were changed (N7).
- The root `*.png` screenshots are untracked leftovers, not committed.
