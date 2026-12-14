# Wave 5 review: Finance & settlements + Reviews (independent, read-only)

Repo `D:\INetwork\Nabdi\Provider Portal\provider-portal-web` at `f4532fc`. Dev server :3400, demo clock Sun 4 Rajab 1448 / 13 Dec 2026 10:40.
How I checked:
- I recomputed every settlement week on my own from `data/db` with the §6b rules (`review5/scripts/calc.cjs`). Seed weeks match: 6–12 Dec 21,560.00 − 2,041.00 − 539.00 − 320.00 = 18,660.00. 13–19 Dec: 4,180.00 − 346.00 − 104.50 − 1,265.00 = 2,464.50. Held = 35,490.00 (184 lines).
- I ran flows through the API (`flow1/2/3*.cjs`): refunds, check-ins, cancel, pay-simulate, send-invoice, report-issue, reviews.
- I tested each role (`roles.cjs`, `roleui.cjs`) and took Playwright shots at AR/EN 1440/768 plus the overlays (`review5/shots/`).
- `vitest run`: 229/229 pass.
- I reset the store at the end.

Counts: **1 blocker · 13 should-fix · 13 nits · 5 questions**.

---

## Blockers

### B1: Money refunded while HELD is paid out again when the session is confirmed (provider overpaid)
- **Flow I ran:**
  1. `finance/refund {invoiceId: INV-1448-02280, kind: partial, amountHalalas: 5000}`. This is NB-P-6356, 150.00, own-website online, held. The response effect was `heldPart 5000 · providerCost 0`, as D4 says.
  2. `bookings/check-in {id: NB-B-4564, code: 163203}`.
  3. `/en/finance/settlements/2026-12-13` then shows Ghada Al-Shammari **150.00 · −3.75 · 146.25 «Partly refunded»**. The week's sessions value is 4,450.00, which includes the full 150.
- **What goes wrong:**
  - The patient got 50.00 back from the gateway. Nabdi holds 100.00 but pays the provider 146.25.
  - The same happens on case-plan `lines[]`. I tested a 300.00 refund taken from the last two held lines of NB-C-2207. When those lines are confirmed, each still settles at its full value.
- **Cause:**
  - `src/lib/domain/finance.js:243-247` (`weekTotals`) sums `l.amountHalalas` and `l.breakdown` of the full line.
  - `paymentLines` (:127-138) builds the breakdown from the full amount.
  - The same values flow into `settlementDetail` rows (`src/lib/server/finance.js:160-165`) and `statementData` weekly lines (:409).
  - `refundPlan` puts held refunds into `l.refundedHalalas`, so they can't be told apart from refunds made after confirmation.
- **Fix:**
  - In `refundPlan` / `refundPayment`, record the held part per line, for example `heldRefundedHalalas`.
  - Settle a line on `amountHalalas − heldRefundedHalalas`, with commission and fee from `breakdown()` of that value.
  - Refuse to confirm a fully refunded line (check-in / visit done of a fully refunded row → no settlement line).
  - Add a unit test: held partial refund → confirm → week gross and earn reduced.

## Should-fix

### S1: Case-plan sessions never become due, so case money stays held forever
`pay-simulate` / `pay-cash` write `lines[]` with `confirmedAt: null` (`money.js:180-187`). Nothing confirms them. The plumbing notes say "confirming case sessions is not built in Wave 5".

After paying NB-C-2207 (2,590.00, Tamara), held went from 35,490.00 to 37,330.00 and stays there. The brief's §8 acceptance says "Settlement math ties to bookings…". Wave 7's Money card will show this held figure.

**Fix:** confirm the next line on check-in of a booking that belongs to a paid case (`confirmPayment(p, at, { no })` already supports it), or on the case session's done event. See Q2.

### S2: Invoice numbers are not in issue order (ZATCA sequential counter)
- **Seed:** 67 of 1,001 invoices are out of chronological order.
  - INV-1448-02343…02347 are dated 11 Dec 19:30 but come after INV-02342 (12 Dec 20:55).
  - INV-1448-02407 is dated 4 Rajab 9:28 and sits under 02408 (1 Rajab) in the Invoices list (`shots/invoices-ar-1440.png`, last row).
- **Runtime:** `issueInvoice` (`money.js:90`) sets `issuedAt: payment.paidAt ?? now` but takes the next number now. `recordVisitPayment` inserts home-care rows at *done* with `paidAt = visit.createdAt` (`domain/homecare.js:394`). The result is a new, highest number back-dated to days earlier.
- **Fix:**
  - Issue the invoice when the money is taken (see S3), with `issuedAt = now`.
  - Re-number the seed sorted by `issuedAt`. Keep the drawn numbers (02408–02417) by shifting the history numbers instead.

### S3: Prepaid home-care visits and plan visits have no payment row or invoice until done
`recordVisitPayment` (`homecare-actions.js:151-169`) inserts the row only at done. The plumbing confirms this ("Plan visits created after a plan was paid get their payment row when done…").

Effects:
- That money is missing from **Held**.
- No invoice exists when the patient pays (§6b/ZATCA).
- A cancel before done writes only `visit.refund`: no RF, no credit note, nothing in Payments & refunds or the refunds report.

**Fix:** write the D1 row and the invoice when the visit or plan is paid (as for bookings), and only `confirmPayment` at done. For plans paid once, use a `lines[]` row like cases.

### S4: CSV exports turn negative amounts into text (`'-500.00`)
`statement/route.js` passes money as strings (`sar(-c.amountHalalas)`). `csvCell` sees the leading `-` and prefixes `'`. Actual VAT CSV output:

```
CN-1448-00001,INV-1448-01416,18 Nov 2026,"'-500.00","'-65.22"
```

Excel reads these as text, so VAT credit totals can't be summed. The same applies to any negative weekly `net`.

**Fix:** pass numbers (`Number((h/100).toFixed(2))`; `csvCell` already keeps numbers raw), or let `csvCell` skip strings matching `^-?\d+(\.\d+)?$`.

### S5: Reviews actions return the raw review row (patient id, payment id) to the browser
`reviews/reply`, `edit-reply`, `delete-reply`, `report`, `withdraw-report` and `nabdi-decide` all `return { review }` straight from `patchRow`. The response keys include:

```
id, branchId, patientId, verified, source{kind,id:'NB-P-6436'}, doctorId, …
```

This also reaches a doctor (flow3: `docOwnReplied`). `src/lib/server/reviews.js` header: "no patient id, file no or contact leaves the server". Reviewers are meant to show as «سلمى ش.» only.

**Fix:** return `clientReview(…)` (export a helper, or call `reviewById(s, id)` after the write).

### S6: The settlement detail's refunds list ignores the branch scope
At `src/lib/server/finance.js:168-170`, refunds are not filtered by `want`, while lines are (:151). A branch admin (u-turki, Naseem; u-amal, Sharaie: both have the `settlement` flow) sees patient names and invoice numbers of other branches' refunds. The print view built on the same read has the same issue.

**Fix:** filter `refunds` by `want.includes(r.branchId)`. Keep the week totals org-wide as decided, and add a small note that the totals cover the whole hospital.

### S7: The collecting week row in the Settlements table doesn't add up
`shots/settlements-ar-1440.png`, row 4–10 Rajab: 4,180.00 − 346.00 − 104.50 − «—» shows net **2,464.50**. The 1,265.00 Nabdi invoice appears in no column. The KPI card explains it, but the table doesn't.

**Fix:** show the invoice in the refunds cell (e.g. «فاتورة نبضي −1,265.00» on a second line) or add a footnote marker on that net. The CSV already has a "Nabdi invoice" column.

### S8: Commission rates live in two places
- `src/lib/domain/commission.js:16` hard-codes `RATES`.
- `org.commission` (seed `{nabdi, nabdiPayAtClinic, online, walkin, paymentFee}`) feeds the table headers (`settlements-view.jsx:162`) and will feed Wave 6 Settings › Contract.
- A contract change would update the labels but not the money.

**Fix (before Wave 6):** read the rates from `org.commission` into `breakdown()` (pass them in, or wrap it server-side) and keep `RATES` only as the test fallback.

### S9: Wave 7 reuse: `financeSummary` / `reviewSummary` are missing what the Dashboard cards draw
- **Money card** (DESIGN_LOG Wave 9) shows refunds in the last 30 days (1,230.00) and the open request count. `financeSummary` (`finance.js:354-371`) has no `refunds30`.
- `financeSummary`'s `nabdiInvoice` picks `status === 'open'`. Nothing ever closes it, so it will show after its 20 Dec payday. Derive it from `payday > today`.
- It returns org-wide money to branch-scoped admins (see Q4).
- **Reviews card** shows reply rate 92%. `reviewSummary` (`reviews.js:126-135`) has no `replyRatePct` / `avgReplyHours`.
- **Fix:** add these fields now so Wave 7 doesn't duplicate the logic.

### S10: The VAT report counts credit notes outside the period
At `finance.js:417`, `ids.has(c.invoiceId) || …` pulls in a credit note issued after `to` when its invoice is in range. VAT returns go by the credit note's date.

**Fix:** keep only `inDates(c.issuedAt, from, to)` plus the branch.

### S11: Monthly and annual statements double-count boundary weeks
`weeksIn()` (`finance.js:398-402`) starts at `weekStart(from)`. Two consecutive Hijri-month statements therefore both include the week that straddles the month boundary. The annual report groups weeks by the Gregorian month of the week start.

**Fix:** for monthly and annual, sum lines confirmed in [from, to] (plus refunds sent in range and invoices deducted in range) rather than whole weeks. Keep whole weeks for the weekly type only.

### S12: The reply text check lets personal data through
The API accepted:
- `۰۵۰۱۲۳۴۵۶۷` (Extended Arabic-Indic digits U+06F0–06F9; only U+0660–0669 are normalised in `domain/reviews.js personalDataIn`);
- `501234567` (mobile without the leading 0);
- `a [at] gmail dot com`.

**Fix:** normalise both digit sets, allow `(?:\+?966|0)?5\d{8}`, and catch the at/dot spellings. The same helper should guard the decline-refund message and the issue details.

### S13: The Statement dialog shows Hijri dates as numbers
`shots/ov-ar-statement.png` shows `01/06/1448 هـ` / `29/06/1448 هـ`. Figma (`map5/figma/overlay-dialog-statement-ar.png`) shows «1 جمادى الآخرة 1448» / «29 جمادى الآخرة 1448». Hijri dates in words everywhere else.

**Fix:** use the DS date field's display format with the month name, as the Bookings / Schedule pickers do.

## Nits
- **N1: Send block defaults.** It re-checks channels already used (SMS/WhatsApp «انرسلت 4 رجب · 10:02 ص» checked in `shots/invoice-detail-ar-1440.png`). In Figma the sent channel starts unchecked. `send.jsx:53` + `defaultKeys` only fall back to re-checking when the app would be alone. Here the app is also pre-checked, so the fallback isn't needed and SMS/WhatsApp should start unchecked.
- **N2: Statements format badges.** Order is «Excel · PDF»; Figma draws «PDF · Excel».
- **N3: Revenue cards.** Each adds its own period Select (not drawn; Figma shows the plain caption «جمادى الآخرة 1448»). If you keep it, use one period for both cards.
- **N4: Reply composer, quick replies (AR).** Order is reversed vs Figma 2015:2529: Figma has «بنتواصل معك · اعتذار · شكر» from the right and the label «ردود جاهزة:» at the end. The app puts the label first.
- **N5: Reply textarea.** It shows the native resize grip (bottom-left). Use `resize-none` like the other DS textareas.
- **N6: Invoice ids not drawn as links.** In the Invoices and Payments tables, Figma draws them in primary. The app shows them in foreground colour.
- **N7: Refunds KPI subtitle on settlement detail.** «ر.س · 1 طلب» / "1 request" also counts refunds the provider started (e.g. the Layan refund in my flow). Use «استرداد» / "refund".
- **N8: Credit-note VAT drifts on partial refunds.** 100.00 + 50.00 of a 150.00 invoice gives VAT 13.04 + 6.52 = 19.56 vs the invoice's 19.57. Let the last credit note take the remainder (`money.js:143`).
- **N9: Small checkboxes at 768.** On invoice detail, the Send block checkboxes measure 16×16 (`t768.cjs`). Make the whole row the hit target (≥44 px).
- **N10: Edit on removed reviews.** `reviews/edit-reply` lets an admin edit the reply on a hidden (removed) review. `findReview` skips the `hidden` check for full access.
- **N11: Approve-refund reason is hard-coded.** It is always `reason 'not-done'` (`approve-refund/route.js`). Use the request's reason so the refunds report says why.
- **N12: Refunds never reach «رجعت».** Refunds approved through the gateway stay `refunding` forever, and no dev step moves them to `done`. Add one to `transfer-step` or a dev route so the badge can be tested.
- **N13: CSV export locale.** `settlement-export?format=csv` without `locale` falls back to Arabic whatever page it came from. Make sure the client always passes it.

## Design questions for the user
- **Q1: Where does «ر.س» go in Arabic?**
  - Figma draws the number first, then ر.س (visually `2,252.17 ر.س`; crops in `shots/crop-fig-money.png`).
  - The shared formatter (`lib/money.js:65-72`, since Wave 1) renders `ر.س 130.43` (`shots/crop-app-money.png`).
  - Which one is right? It affects every money value in the app.
- **Q2: When does a case-plan session count as done for the settlement?** On check-in of each session booking, on the doctor's "finish", or something else? This decides S1.
- **Q3: After the 48 h reply window, can the provider still reply (late), or is the reply locked?** Today the window is only displayed; the server accepts late replies.
- **Q4: Should branch admins (Naseem / Sharaie) see the whole hospital's settlement money?** Today they see org-wide KPIs and weeks; only the lines are branch-filtered.
- **Q5: The monthly Nabdi invoice is seeded only for Jumada II.**
  - Nothing generates Rajab's, so new cash payments for Nabdi bookings today never reach an invoice.
  - A cash refund after an invoice is issued doesn't adjust it.
  - Is the mock allowed to stop here, or should a dev step issue the month's invoice?

## Checked and fine
- **Week numbers:**
  - 8 Nov → 13 Dec match my independent recompute.
  - Per-channel commission (Nabdi 10%, own website 0%, walk-in 0%) and the online-only 2.5% fee are right.
  - Clinic cash stays out of the settlement; the cash commission note shows 200.00 for 6–12 Dec.
- **Confirmed refund:** NB-B-4566, 120.00, checked in then fully refunded. Provider cost 108.00 (commission returned 12.00, fee 3.00 kept). It comes off the same week, and the line shows «مستردة».
- **Provider cancel of a held prepaid booking** (NB-B-4570): automatic refund, cost 0, credit note issued.
- **Numbering:** CN, RF and INV numbers are sequential with no duplicates after the flows. pay-simulate gave INV-1448-02418 (D9), with Tamara VAT 337.83 and earn 2,266.25.
- **Transfer and statuses:**
  - Held → due in the check-in week → 6–12 Dec «تنصرف اليوم».
  - transfer-step reach works.
  - Report-issue is refused on the collecting week (409 weekOpen) and works for the accountant on a closed week.
- **CSRF and dev routes:**
  - A foreign Origin gets 403; non-JSON gets 415.
  - Dev routes are guarded by `devOnly()` or a production check, and `?as=` is dev-only.
- **Roles:**
  - Doctor, coordinator and field users are sent to Dashboard from Finance.
  - The receptionist lands on Invoices only, with Refund and «حمّل كشف» disabled with the tooltip «ما عندك صلاحية لهالإجراء.».
  - The accountant has no Reviews.
  - The doctor sees own reviews only. Report is disabled with a tooltip; reply on someone else's review gives 403 notOwn.
  - Print routes return 404 for roles without the flow; the statement CSV returns 403.
- **Privacy:**
  - No phones, emails or full IBAN in any Finance/Reviews RSC payload (grep over 9 routes); patients carry channel availability only.
  - Bank shows `SA•• … 4417`.
- **Never app-only:** sending to the app alone gives 422 appOnly; a channel with no contact gives 422 noChannel.
- **Reviews:** 409 alreadyReplied / hidden / alreadyReported; 422 detailsRequired for «سبب ثاني»; withdraw then re-report works; a declined report can't be re-reported.
- **Responsive and states:** no horizontal overflow at 768 on any page; the compact page top is there; there are no console errors.

---
## Follow-up (lead, 2026-12-14)
B1 and S1–S13 are fixed: server 67eba5e, UI b99ba1e, lead connect f853b44 (Send dialog adds SMS when the default would leave the app alone).

Decisions:
- Q1: currency position follows Figma; Arabic amounts show the number then «ر.س», with an inline option for sentences.
- Q2: a case session becomes due at check-in.
- Q3: late replies are allowed and marked.
- Q4: branch admins see only their branches' figures, with no bank or transfer details.
- Q5: a monthly Nabdi invoice is generated for every completed month.

Checks: lint clean, vitest 263/263, build 239 pages, sweep 56/56, Wave 2 e2e 51/51.

Open:
- Default commission rates are still used in homecare `visitBreakdown`, the case totals and the services earn preview. Switch these to the contract in Wave 6.
- Edit-plan doesn't re-price an already-prepaid open visit.
