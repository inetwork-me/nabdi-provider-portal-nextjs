# Wave 1 (Foundation) review: Nabdi Provider Portal

Reviewed: repo `D:\INetwork\Nabdi\Provider Portal\provider-portal-web` at e333dc7, the dev server on :3400, and Figma files A, B and C (read-only).

What I ran:
- Vitest: 33 tests, all pass.
- Playwright screenshots of 29 routes × AR/EN × 1440/768. Every route loaded, with 0 console errors and 0 hydration warnings. The only errors are the intentional `?state=error` throws.
- Click-through: pause → paused banner → resume, sidebar collapse persisted, rail tooltip, branch switcher (Naseem / Sharaie / All / Manage), user menu, language switch, tablet overlay, and `?as=` for all six roles. Demo data was reset afterwards.

Screenshots: `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\review1\shots\`. Raw logs: `run1.log` and the console output of `flows.js` in the same folder.

## Blocker
None found.

## Should-fix

1. **The Export button never shows its icon, on any page.**
   - Figma draws `export` before «تصدير» / Export (Bookings 17:5726, Empty 31:11986, EN 13:7524).
   - Code: `src/components/portal/pages/route-top.jsx:76` does `export: route.actions.export && { icon: 'export', ...resolve(route.actions.export, params) }`. `resolve()` returns `icon: spec.icon`, which is `undefined`, and that overrides `'export'`.
   - `page-top.jsx:107` (`{ icon: 'export', ...exp }`) has the same override.
   - Evidence: `shots/1440-ar_bookings.png` («تصدير» has no icon).
   - Fix: drop undefined keys in `resolve`, or spread first and set the icon last (`icon: x.icon ?? 'export'`).

2. **Buttons that only have `compactIcon` lose their icon at 1440. Figma draws the icon there.**
   - «احفظ التغييرات» has `tick-circle` in Figma (B 2005:55). The code shows none: `shots/1440-ar_schedule.png`.
   - «حمّل PDF» has `document-download` in Figma (C 2007:2914). The code shows none.
   - The same pattern is used for «احفظ القواعد» and «عدّل الخطة» (`routes.js` lines for `/schedule/rules` and `/home-care/plans/:id`).
   - Settings section heads are missing icons too (`sections.js`): «ادعُ مستخدم» has `user-add` in Figma C 2023:2978 but none in code; «أضف فرع» / «أضف عيادة» need checking.
   - Fix: use `icon:` where Figma shows the icon at 1440.

3. **Action routes accept cross-site "simple" POSTs (CSRF).**
   - `readJson` (`src/lib/server/http.js:9`) parses any body whatever its Content-Type. There is no auth cookie, so every visitor is the seeded admin.
   - Verified: `curl -X POST -H "content-type: text/plain" -H "Origin: http://evil.example" -d '{"collapsed":true}' /api/actions/shell/sidebar` → `{"ok":true}`.
   - A page on any site can therefore pause bookings or switch the branch with a plain `<form enctype="text/plain">`.
   - Fix: require `content-type: application/json` (this forces a preflight) and/or check `Origin`, the way `/api/dev/reset` checks its header.

4. **`bookings-status` stores a `resumeAt` sent by the client without checking it.**
   - `src/app/api/actions/shell/bookings-status/route.js:16-20`.
   - Verified: posting `"resumeAt":{"x":"<script>"}` was accepted and written to `branches.json`.
   - The server should work out `resumeAt` from `until` and `settings.now`: now + 1 h, or tomorrow's opening time.
   - Nothing ever resumes a timed pause either. `getSession` never compares `resumeAt` with now, so a «لمدة ساعة» pause stays paused forever. The dialog promises «يرجع الاستقبال الساعة 11:40 ص».
   - Al Sharaie (`until:"date"`, back 10 Rajab) has the same problem.

5. **The branch choice is saved globally, not per user.**
   - `src/app/api/actions/shell/branch/route.js:13` writes `settings.currentBranchId`.
   - When one user switches branch, the branch changes for every user and every `?as=` role.
   - During my run, «كل الفروع» chosen as admin stayed on for later sessions (`shots/flow-en-1440-bookings.png` shows "All branches").
   - Store it in `user.prefs`, like `sidebarCollapsed`.

6. **The generic read API has no role or branch checks.**
   - `GET /api/[collection]` and `/api/[collection]/[id]` (`src/lib/server/repo.js:8`) serve `users` (every staff email), `settings`, `permissions` and `branches` to any caller and any role. For example, `curl /api/users` returns the whole list unauthenticated.
   - Brief §6g / §7 limit Users and permissions to admin. Wave 2+ will add more collections here, so add a session/role filter now, before collections with patient data arrive.

7. **Settings sections are not filtered by role.**
   - `SettingsNav` (`src/components/portal/pages/settings/settings-nav.jsx`) lists all 8 sections to every role.
   - The flow table says: facility, branches, clinics, users, permissions and channels are admin only; contract and bank are admin, with read access for the accountant.
   - With `?as=field` or `?as=doctor`, `/settings/bank` and `/settings/contract` (IBAN, commission) are reachable from the nav. Only the actions are disabled.
   - Hide sections the role has no access to (keep the notification preferences, flow 32 "own"). Alternatively, ask design whether a disabled section is wanted.

8. **Route slugs differ from brief §5c, and two of the brief's URLs land on the wrong page.**
   - The brief lists `/bookings/requests`, `/schedule/working-days`, `/schedule/doctors/[id]`, `/home-care/dispatch`, `/finance/settlements`, `/pay/[id]` and `/settings/[section]` with `facility`.
   - The code uses `/bookings`, `/schedule`, `/schedule/staff/[id]`, `/home-care`, `/finance`, `/bookings/cases/[id]/pay` and `/settings`. WAVE1_MAP marks these as UNSURE.
   - `/ar/bookings/requests` returns 200 as a **booking detail with id "requests"** (crumb «… › requests»).
   - `/home-care/dispatch`, `/schedule/working-days`, `/schedule/doctors/u-rim`, `/settings/facility` and `/pay/NB-P-5531` all return 404.
   - Either follow the brief, or add redirects and record the change in the report and in `design-sync.json`.

9. **The «كل الفروع» (all branches) state hides a paused branch.**
   - In all-branches mode the pill and the banner follow only the main branch (`session.js` `branch = main`; `app-shell.jsx` `status`). Al Sharaie is paused, yet no banner shows, and the switch pauses Al Aziziyah only, while the sidebar says «كل الفروع».
   - Figma doesn't draw this case (see the questions below). At minimum, disable the switch in all-branches mode, or scope it per branch.

## Nit

1. Placeholder copy shown to users: «هالخطوة تجهز في موجة جاية.» / "This step arrives in a later wave." (`messages/*/common.json` `comingSoon`). It appears in every placeholder body and in every `notify.info` from page actions and Log out. "Wave" is dev jargon. Use something like «قريبًا» / "Coming soon".

2. Detail-page crumbs show the raw URL id, and unknown ids don't 404.
   - Examples: `/services/svc-1` gives «… › svc-1»; `/finance/settlements/S1` gives «… › S1»; `/home-care/plans/p1` gives «… › p1».
   - Figma shows record names: «كشف جلدية» (B 2020:2285) and «تسوية 26 جمادى الآخرة» (C 2007:2914).
   - Only `/schedule/staff/[id]` resolves a name and calls `notFound()`. It also accepts any user, not only doctors (`/schedule/staff/u-sarah` works), and it doesn't check the branch.

3. The Collapsed breadcrumb variant at 768 is not implemented: `src/components/nabdi/dashboard-header.jsx:88` always renders the full trail. Figma uses Collapsed for EN tablet detail pages (log: "tablet detail breadcrumb = Collapsed variant") and for the 768 Pay at clinic crumb (WAVE1_MAP §2.2). The comment at line 109 says "below md the breadcrumb is hidden", but nothing hides it.

4. Loading fallbacks run outside `PageContextProvider`, so `role` is `undefined` and every action renders **enabled** until the gate resolves, then flips to disabled for restricted roles. Source: `module-page.jsx` `ModuleLoadingView` (a `ModuleGate` fallback and `loading.jsx`). Render the actions as disabled or skeleton while the role is unknown.

5. The dev Empty state for Notifications (`/notifications?state=empty`) still shows the «غير المقروءة 5» count and an active «علّم الكل مقروء». WAVE1_MAP §1.2 / Figma 2029:10414 hide the count when it is empty. Figma writes the tab as «غير المقروءة · 5»; the code puts a count badge on the tab.

6. The Dashboard has no `?state=empty`. The drawn Empty state (set-up checklist, A 59:6342) can't be previewed (`dashboard-states.jsx` handles only loading and error). This may be deferred to Wave 7. If so, say so.

7. Empty-state description wraps to 2 lines (`max-w-[360px]` in the DS Empty). Figma 31:11986 shows one line at 1440: «أي حجز يجيك من نبضي يطلع هنا وتقدر تقبله خلال 15 دقيقة.» (`shots/1440-ar_bookings_state_empty.png`).

8. Price rule edge (`src/lib/domain/pricing.js:13`): `allowedRange` rounds `min`/`max` to the halala before comparing. A change of a few hundredths of a percent over 15% can still be "apply" on non-round prices. Example: 199.99 → max 229.99 (+15.0008%). Compare exactly instead: `abs(to−from) * 100 <= 15 * from`.

9. `settlement.js` `weekday()` / `parseISO` slices the first 10 characters. A UTC datetime such as `2026-12-19T21:30:00Z` (Sunday 00:30 in Riyadh) is put in the previous week. The functions are documented as taking dates only. Either guard against datetimes or convert to Riyadh first.

10. Tests cover the three worked examples, the timers and the Hijri payday well. Missing:
    - a boundary test for the week close (Sat 23:59 vs Sun 00:00 Riyadh);
    - an end-to-end tie between `refundEffect` and `settlementNet` (refunds are passed in as a raw 320.00, so the pro-rata commission return never reaches the settlement net);
    - a test that a Nabdi booking paid at the clinic stays out of the settlement but appears in the monthly invoice.

11. `ROLE_LABELS` (`src/lib/domain/roles.js:10`) gives «موظف الاستقبال», «الطبيب», «الممارس الميداني» on the user card for `?as=` roles. The Figma users table (C 2023:2978) uses «استقبال», «طبيب», «منسق رعاية منزلية», «ممارسة ميدانية», «محاسب». Only Sarah has a `title`.

12. `PauseDialog` hard-codes "tomorrow 08:00" (`app-shell.jsx` `pauseTimes`) instead of tomorrow's opening time from the branch schedule. For example, Al Aziziyah opens Saturday at 4 PM (log Wave 3).

13. `Blocked` (`page-top.jsx:23`) is a focusable `span role="button"` wrapping a disabled `<Button>`, so screen readers read nested button semantics. The tooltip pattern is fine; use `aria-hidden` on the inner button, or `aria-disabled` on the real button instead of a wrapper.

Checked with no problems found:
- The RTL grep found no physical classes in new code. The only `left:` is the map-placeholder pin position, from Wave 0.
- No gold, no native inputs, and no formal «تم» in `messages/ar`.
- Button order is correct: the AR pause dialog footer has «أوقف الاستقبال» to the right of «إلغاء», the EN footer has Cancel then Pause, and page actions put the primary at the far end in both languages.
- Sidebar, rail, header, paused banner, pause dialog, branch menu and user menu copy match A 9:54 / 11:2092 / 11:2781 / 12:2528 / 12:2529 / 13:7524 word for word.
- Naseem hides Home care, and `/home-care` redirects to `/`.
- The language switch keeps `?tab=`.
- Links in the tablet overlay close it.

## Figma ambiguity / questions for design

1. **«كل الفروع» and Bookings status:** with several branches, what do the pill and banner show (one of them paused: Al Sharaie)? Should the switch be per branch only (the Branches row menu «وقّف الحجوزات مؤقتًا»)?
2. **Tablet overlay sidebar (A 9:4225)** has no user card. The code shows it (`shots/flow-tablet-overlay-ar.png`). Which one is intended?
3. **Role labels:** use the short labels from the Users table (C 2023:2978) or the longer DESIGN_LOG ones on the user card and in the user menu?
4. **Settings for non-admin roles:** should sections a role can't open be hidden or shown disabled? There is no frame for this.
5. **Timed pause:** when a «لمدة ساعة» / «لين نهاية اليوم» pause ends, is there a toast or notification? None is drawn.
6. **Route slugs:** confirm the brief's §5c slugs (`/bookings/requests`, `/home-care/dispatch`, `/finance/settlements`, `/schedule/doctors/[id]`, `/pay/[id]`) or the shorter ones the code uses.

---

## Lead follow-up (2026-12-14)

Fixed:
- S1/S2 icons: export icon kept; `compactIcon` also shows on the full button; «ادعُ مستخدم» gets `user-add`.
- S3 CSRF: actions need `application/json` and a same-host Origin (text/plain → 415, foreign Origin → 403).
- S4 pause: the server computes `resumeAt` from `settings.now` (`src/lib/domain/pause.js`), client value ignored; a timed pause past its resume time reads as accepting (auto-resume, no job).
- S5 branch choice is per user (`user.prefs.currentBranchId`).
- S6 raw read API (`/api/<collection>`) is admin only.
- S7 Settings sections have a `view` flow: users / contract / bank / channels leave the nav and their URL goes to /settings for roles without access (accountant keeps contract + bank read).
- S8 brief §5c names redirect to the built routes (next.config `ALIASES`).
- S9 «كل الفروع»: pause/resume applies to every branch in scope; the pill shows paused only when all are paused (`combinedStatus`).
- Nits: placeholder copy «هالجزء يجهز قريب.» / "This part is coming soon."; collapsed crumb (first › … › last) below 1024; 15% bounds round inward; weekday is Riyadh-aware; tests for the week boundary, clinic-paid → monthly invoice (`splitForSettlement`), refund into settlement, pause; role labels = Users table wording (user `title` wins); disabled-action wrapper is the only control screen readers meet.
- Also: pages reading params/store each have their own Suspense (Next 16 instant navigation).

Left for later waves / design: notifications Empty preview hides count + mark-all (Wave 6 data), Dashboard Empty checklist (Wave 7), raw ids in detail crumbs until module seeds, role flash while loading, branch opening time for «لبكرة» (Schedule wave), design questions above.
