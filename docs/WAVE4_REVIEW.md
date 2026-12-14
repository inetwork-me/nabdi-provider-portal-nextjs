# Wave 4 · Home care · independent review (2026-12-14)

Repo `D:\INetwork\Nabdi\Provider Portal\provider-portal-web` @ 55da4bd (clean tree). Dev server :3400. Store reset after testing (`/api/dev/reset`).
Checks run: `vitest` 166/166 pass · eslint on home-care + lib + actions clean · curl role/branch/CSRF/privacy matrix · API end-to-end flow · Playwright AR/EN × 1440/768 pages + every overlay (logs `flows-*.log`, shots in `shots/`, side-by-side `cmp-*.png`) · Figma File B toasts via MCP.

Counts: **Blockers 1 · Should-fix 11 · Nits 14 · Design questions 6**

---

## Blockers

### B1 · An accepted substitute rewrites a visit that has already moved on (even a done, paid visit)
`src/app/api/actions/home-care/substitute-reply/route.js:13-27` only checks `substitution.status === 'pending'`; nothing checks the visit status. `fieldEvent` (`src/lib/server/homecare-actions.js:144-205`) also never withdraws or blocks a pending substitution. So the original practitioner can carry on (arrive → code → done), then the patient's late "yes" turns the visit back to `assigned`, switches the practitioner and resets the money from **due** to **held**.
Evidence (API, admin):
```
substitute-request 4821 → Turki (pending)
field-event arrived / confirm 169728 / done      → status done, pr-nawaf, money due
substitute-reply accept                           → status assigned, pr-turki, money held (confirmedAt/doneAt still set)
```
This breaks the Wave 4 acceptance chain ("code confirm → amount held/due → weekly settlement") and would double-assign Turki. The real patient-reply webhook will use the same code.
**Fix:** in substitute-reply require `['assigned','on-the-way'].includes(v.status)` (else mark the substitution `expired`, 409 `notPending`). Re-run `assertEligible(sub.to, v, ctx)` at accept time (the substitute may have been booked since). In `fieldEvent` `arrived`/`not-home`, set a pending substitution to `withdrawn` (the original reached the patient), as cancel-visit already does. Add a unit/route test.

---

## Should-fix

### S1 · Pausing a plan cancels its visits but leaves their money `held` and tells nobody about the visit
`src/app/api/actions/home-care/pause-plan/route.js:17-21`: cancelled visits get `status: 'cancelled', refund: null` but keep `money` as it was (`held`) — compare cancel-visit, which sets `moneyClosed(x)`. Wave 5 will see held money on a cancelled visit. Also, a session whose visit is already `on-the-way`/`in-session` is flipped to `on-hold` (line 26 maps every `scheduled` session) while the visit carries on.
**Fix:** set `money: moneyClosed(x)` (and the plan-level refund rule you choose) on each cancelled visit; only put sessions on hold whose visit was actually cancelled or that have no visit.

### S2 · `arrived` never marks the plan session `in-session`
`homecare-actions.js:166-172` patches the visit only. A plan visit that goes assigned → on the way → arrived keeps its session `scheduled`, so plan progress ("الجلسة {n} من {N}", n = done + in-session), the "current" row highlight and the edit lock (`lockedSessions` includes in-session) are wrong until check-out. The seeded CP-0112 session 5 only looks right because it was seeded as in-session.
**Fix:** `await patchPlanSession(row, (sx) => ({ ...sx, status: 'in-session', visitId: row.id }))` in `arrived`.

### S3 · Patient notifications can still go app-only
`notifyPatient(..., profileChannels(patient), …)` is used for visit-assigned, visit-cancelled, plan-created/updated/paused/resumed, session-added and payment-request (assign route via `assignVisit` `homecare-actions.js:95`, cancel-visit, all plan routes). `profileChannels` returns whatever the profile has; a patient with only `app` gets an app-only message, which §6f/§7.10 forbid. Only tracking link and substitute go through `pickChannels` (which refuses app-only).
**Fix:** route every patient send through one helper that drops to `print`/SMS fallback or records a `needsPrint` flag when only `app` is available (and say so in the toast), never sending app-only silently.

### S4 · Branch column ignores D2 (Turki and Hind should read «النسيم»)
Figma Practitioners (2026:3712) shows Turki and Hind under «النسيم» / Al Naseem; D2 says `homeBranchId: 'naseem'` is "shown, never used for scope". The table shows «العزيزية» for all six (`shots/home-care_practitioners__ar__1440.png`). `pracCard` exposes `homeBranchId` but the view renders `branchId`.
**Fix:** render `homeBranchId ?? branchId` in the Branch column (and the sheet subtitle «فرع …»).

### S5 · All-branches scope reads visits of branches where Home care is off
`scopedVisits` / `scopedPracs` / `scopedPlans` (`src/lib/server/homecare.js:118-131, 309-312`) filter by `scopeIds(s)` only. With «كل الفروع», a Naseem/Sharaie visit would show in lists, KPIs and the Wave 7 Dashboard (`homeCareToday`), while every action on it returns 403 (`homeCareBranchIds`). No seed rows sit there today, so it's latent — but D3 says the Dashboard will reuse `homeCareToday`.
**Fix:** filter reads with the same `homeCareBranchIds(s, scopeIds(s))` the actions use.

### S6 · Home-care money lives only on `visit.money`; no payment row / invoice
Wave 2 money goes to the `payments` collection with a `breakdown` (`bookings/pay-simulate`, `pay-cash`), and §6e says a ZATCA simplified invoice is issued for each payment. Wave 4 keeps the breakdown inside `visits[].money` (math is right: 300.00 → commission 30.00, fee 7.50, earn 262.50, weekStart 2026-12-13, see API run) and creates no payment/invoice rows; plan prepayments are `carePlans[].payment.paidHalalas` and extra-session `payment-request`s have no record at all. Wave 5 settlement would need three sources with different shapes.
**Fix (before Wave 5):** write a `payments` row (channel, payment, breakdown, ref visit/plan) when a visit/plan is paid and when an extra session is billed; keep `visit.money` as the hold/due state only.

### S7 · Substitute eligibility uses the scheduled slot, not the real time
For NB-HV-4821 (10:00, now 10:40) the dialog proposes Turki with "arrival 10:46" (Figma 10:35) while Turki is at NB-HV-4822 (10:30 slot, on the way / in session). `eligibility` checks only `visitsOverlap` of the drawn time windows (`homecare.js:213`), so a substitute can be "free" on paper while driving to or treating another patient. (Inference 2 accepts no travel buffer; this is about live state.)
**Fix:** for substitute (and assign when `now` > visit time) treat a practitioner with an `on-the-way`/`in-session` visit whose window covers `etaAt` as `busy`.

### S8 · Unknown / out-of-scope visit or plan shows the bare Next.js English 404
`/ar/home-care/visits/NB-HV-9999` and `/ar/home-care/plans/CP-9999` (and a field user opening another practitioner's visit) render "404 This page could not be found." with no shell, in English (`shots/state-nf-visit.png`). There is no `not-found.jsx` anywhere in `src/app` (same in Bookings, so project-wide).
**Fix:** add `src/app/[locale]/(app)/not-found.jsx` (or per module) with the DS Empty state + back link, localised.

### S9 · Tabs are 29 px tall at 768
Playwright at 768: «التوزيع اليومي 100×29», «الزيارات 66×29», … on all four Home care pages, AR and EN (`a768` output). Rule 7.9 asks for 44 px targets below `md` (768 is the tablet frame; Figma draws the same tabs, so this is a DS question if earlier waves accepted it).
**Fix:** give the portal tabs-row triggers `min-h-11` at tablet, or confirm with the design chat that 768 counts as ≥ md.

### S10 · Practitioner raw mobile is sent to the browser
`practitionerSheet(...).form.mobile` (`homecare.js:398`) rides in the sheet API (`/ar/home-care/practitioners/sheet?id=pr-mona` → `"mobile":"+966 50 238 6614"`) for every open of the profile, not only for Edit. The masked bridge call («نوصلك بنواف بدون ما تنكشف الأرقام») promises the coordinator never sees numbers, so the full number in the profile payload undercuts it. Patient contacts are clean (grep of every RSC page for all visit codes, patient `nabdiCode`s and mobiles: 0 hits).
**Fix:** return `mobileMasked` in the sheet and fetch the raw mobile only when the Edit sheet opens (or keep the field write-only: blank = unchanged).

### S11 · Assigned visits card drops done visits that Figma draws
`dispatch-view.jsx:275` filters `CLOSED_VISIT` out, so «زيارات اليوم الموزّعة» starts at 9:30; Figma 2025:54 starts with «8:00 ص سلمى الشهري · خلصت». The card also grows to 8 rows, which leaves white space under the side column (rule 7.8). Commit 3605af8 made this choice; it isn't in the D-list.
**Fix:** show today's rows as drawn (done included) capped to ~4–5 with «كل الزيارات», or log it as a decision (see Q1).

---

## Nits

- **N1** Plan detail session rows differ from Figma 2028:3478: done rows add «· 9:30 ص» to the title (Figma: «18 جمادى الآخرة»); session 5 drops «4 رجب» («اليوم · 9:30 ص» vs «4 رجب · اليوم 9:30 ص»); upcoming caption order reversed («9:30 ص · ماجد السبيعي» vs «ماجد السبيعي · 9:30 ص»). `shared/session-row.jsx`.
- **N2** Referrer copy: «د. خالد المطيري · جراحة العظام» vs Figma «· عظام».
- **N3** Dispatch «الممارسون اليوم» professions: Figma «علاج طبيعي» (short) vs code «أخصائي علاج طبيعي / أخصائية…»; EN assigned row «Physiotherapy session · session 5 of 12» vs Figma «Physio · session 5 of 12».
- **N4** EN Practitioners-today names truncate («Mona Al-Qaht…», «Turki Al-Do…»); Figma wraps to two lines. Visible in `cmp-dispatch-en-1440.png`.
- **N5** Table rows are shorter than drawn: Visits 60 px vs 71, Practitioners 60 vs 73; at 768 the Visits stacked rows are ~62 px with three text lines touching (`cmp-visits-ar-768.png`), and the 768 list keeps a table header Figma doesn't draw.
- **N6** Rating star is filled; Figma draws an outline star (colour `warning` is right, no gold).
- **N7** CSV in Arabic writes Gregorian as «13 ديسمبر 2026»; §6a says Gregorian inside Arabic is Latin-only («13 Dec 2026»). `export/route.js:51` (`formatGregorian(r.date, locale)`).
- **N8** add-session accepts today with a time already past (`add-session/route.js:18` checks the date only).
- **N9** Cancelling a plan visit drops the plan's live count (12 → 11) while `sessionsTotal` stays 12; progress / total / «Plan value» change silently. Decide whether a cancelled session is replaced.
- **N10** Sidebar Home care badge (awaiting today) shows 3 to field and doctor users who can't dispatch (`counts.js:26`).
- **N11** `homeCareToday` finds the branch pin with `data.districts.find(d => d.id === s.branch.id)` (`homecare.js:186`) — branch id used as district id; works only because a district is named `aziziyah`. Give branches a `districtId`.
- **N12** Auto-assign confirm re-plans on the server; if loads changed since the preview, the result can differ from what the dialog showed (pass the previewed `{id, practitionerId}` pairs and re-validate).
- **N13** Add-session default date 29 Rajab (18 Jan 2027) for CP-0112 is far out; consider the day after the next scheduled session or today.
- **N14** EN substitute ETA 10:46 vs Figma 10:35; KPI/ETA values differ from Figma by D3/D4 (expected — listed so the report mentions them).

---

## Design questions for the user

- **Q1** Daily dispatch «زيارات اليوم الموزّعة»: keep done visits as drawn (cap the list) or open visits only (current code)?
- **Q2** Extra plan session: billed by `payment-request`, but nothing turns future plan sessions into visits, so the extra session can't reach "done → settlement" in this build. Is a session-to-visit job expected in Wave 5, or should the session carry its own money state?
- **Q3** Should a patient's late "yes" to a substitute after the original practitioner has arrived be answered with "the visit already started" to the patient (B1 fix decides behaviour)?
- **Q4** Should coordinators see a practitioner's full mobile anywhere (S10), given the masked bridge call?
- **Q5** Tabs-row height at 768 (S9): accept 29 px (as drawn) or enlarge for 44 px targets?
- **Q6** Notifications for patients whose only channel is the Nabdi app (S3): print a slip, ask the coordinator to call, or block the action?

---

## What checked out (no action)
- CSRF: cross-origin → 403, `text/plain` → 415 on every POST action (all use `actionRoute`; export is GET read-only). Dev-only routes (`field-event`, `substitute-reply`, `licence-decide`) call `devOnly()`; `?as=` is ignored in production (`session.js:31`).
- Roles: field → Visits tab only, own visits only (Mona sees 4803/4809/4818/4819; 4821 → 404 page / 404 notFound on actions); doctor → Care plans only; accountant/receptionist → Dashboard; export 403 for all but admin/coordinator; role-only buttons disabled with tooltip («ما عندك صلاحية لهالإجراء.»).
- Module off: switching to Al Naseem → pages redirect to `/ar`, every action 403, export 403, sheet 403.
- Privacy: no patient phone / address / e-mail / Nabdi code / visit code in any RSC page or action response (`clientVisit` strips `code`).
- Code confirm: missing code → 409 codeRequired, wrong → 422 invalidCode, right → done with money `due` in the confirmation week; commission/fee/VAT via `commission.breakdown` match Wave 2 (10 % / 2.5 % on gross).
- Substitute: app-only → 422 appOnly; visit stays with Nawaf while pending; cancel withdraws a pending request.
- Counts: sidebar badge = awaiting today = Dispatch KPI; badge drops 3 → 2 after an assign.
- Button order: AR primary rightmost / EN primary last in every dialog, alert and sheet; no ghost buttons; no native select/date/time; no gold; Hijri date fields.
- Toasts (AR, checked against Figma 2033:5538/5560/5588/5610/5632, 2035:5911): assigned, auto, substitute, link, cancelled, call — word for word.

---
## Follow-up (lead, 2026-12-14)
B1 and S1–S11 fixed: server ca1d86c, UI f56db3c. Lead decisions:
- Q1: Figma wins; done visits appear in the assigned card as drawn.
- Q2: every plan session becomes a visit, then a payment row in the Wave 2 shape, then the settlement.
- Q3: a late "yes" expires; the request is withdrawn when the practitioner arrives.
- Q4: masked mobile only.
- Q5: 44 px tabs at 768.
- Q6: SMS is always available, never app-only.
- N9: cancelling a single plan session doesn't shrink the plan; add a replacement session instead.

Checks: lint clean, vitest 180/180, build 213 pages, sweep 48/48 (home care + earlier modules, AR/EN, 1440/768), Wave 2 e2e 51/51.

Open for the user:
- NB-HV-4821 substitute: Figma draws Turki, but live data has him busy on NB-HV-4822 until 11:25.
- Not-found pages return HTTP 200, a streaming limit.
