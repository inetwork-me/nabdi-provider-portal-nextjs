# Wave 5 plumbing · Finance & settlements + Reviews

Lead plumbing for Wave 5 (map: `docs/WAVE5_MAP.md`). Builders A / B / C build the pages on top of it: read shapes, action
contracts, message keys and shared components below. Demo clock: Sun 4 Rajab 1448 = 2026-12-13 10:40 (Riyadh).
Money is always halalas; every total is computed from the store (`src/lib/domain/finance.js`), never stored.

## 1. Decisions (final)

| # | Decision |
|---|---|
| D1 | A `payments` row is written when the money is TAKEN (prepaid online booking / visit / plan, cash or card at the clinic, the case plan paid by QR). Each settlement line carries `confirmedAt` + `settleWeek` (the Riyadh Sunday of the confirmation). Single-session rows are their own line; a case plan paid once has `lines[]` (one per session, qty expanded). Wave 4 `recordVisitPayment` now **confirms** the prepaid row on done (or inserts a row + invoice when none exists). Wave 2 check-in / no-show confirm the booking's prepaid row; a provider cancel refunds it (auto). `pay-simulate` / `pay-cash` give gateway + ref + `lines[]` and issue the invoice. Wave 2 e2e numbers kept (cash: fee 0, billedMonthly, earn 233,100). |
| D2 | `scripts/seed/finance.mjs` seeds the history so every drawn paid week holds exactly (sessions + value); `transfers` = one per closed week: closed Sat 23:59, checked Sun 06:00, **sent Sun 08:05** (single source; the detail's drawn 9:00 is replaced), reached Mon 10:00; the week paid today (6–12 Dec) is not reached yet (`TRF-1448-0704-7731`). |
| D3 | Commission / fee per line from the channel (`commission.breakdown`), never hard-coded: Nabdi 10 %, own website 0 %, walk-in 0 %, fee 2.5 % online only. Week 6–12 Dec commission = **2,041.00** (Figma 2,156.00: 1,150.00 of own-website lines pay 0 %). |
| D4 | Refund cost to the provider: held money is taken first and costs **0** (it was never paid out); confirmed money costs `settled part − commission returned pro rata` (fee kept) and comes off the settlement of the week the refund is **sent**. 6–12 Dec refunds = 90.00 (Fahd) + 230.00 (own website) = **320.00 (2)** as drawn. Reem's and Saud's refunds were held → cost 0. |
| D5 | The monthly Nabdi invoice (10 % of Nabdi bookings paid at the clinic; Jumada II = **1,265.00**, `NB-INV-1448-06`) is issued Sun 4 Rajab and deducted from the **first weekly settlement after it** (week 13–19 Dec, paid Sun 11 Rajab). Other weeks show the "cash commission comes on the monthly invoice" note only where cashCommission > 0. |
| D6 / D7 | Revenue charts, held and collecting are computed. Held = 35,490.00 (184 lines) and collecting = 2,464.50 net (4,180.00 gross, after the 1,265.00 invoice) — not the drawn 6,840 / 5,250 (future online bookings are prepaid). |
| D8 | Seller = `org` (VAT 300458821700003, CR 1010458821, Riyadh address); holder = the Settings bank holder «شركة طيبة للخدمات الطبية». |
| D9 | The case flow is kept; INV-1448-02415 is a gap in the seed; the case gets the **next** number when paid (INV-1448-02418). |
| D11 | `reviewStats.dist` {5:960, 4:210, 3:52, 2:32, 1:30} → computed 4.587 → **4.6** from **1,284**. |
| D12 / D21 / D23 | Seed names and prices win (Khalid 350.00 mada → Tamara as drawn for INV-02409 is kept on the row; Haya 300.00; Salma 150.00; «فهد السلمي»). New patients p-215016…p-215020 (Layla, Reem, Sarah Al-Dosari, Abdullah Al-Malki, Noura Al-Balawi). |
| D14 | roles.js kept: doctor replies (and edits / deletes) on own reviews only. |
| D16 | No new library: «PDF» = A4 print view `/<locale>/print/finance/...` opened in a new tab; «Excel» = formula-safe CSV with a UTF-8 BOM. |
| D19 | Review-reply notice: Nabdi app only. Invoices use the shared Send block (SMS · WhatsApp · Email · Printed + Nabdi app); a channel without a contact is disabled with its reason; never app-only. |
| Other | No VAT on commission (user question). A refund request unanswered after 48 h goes to Nabdi (`with-nabdi`, read-time), never auto-approved. Settlements are org-wide; the lines have a branch filter (the user's branches). |

### Inferences / differences from Figma (report to the user)
- Paying today net = **18,660.00** (Figma 18,545.00) because of D3.
- Refunds last 30 days = Σ provider cost of refunds sent in the last 30 days = **1,230.00** (500 + 410 + 230 + 90), 1 request awaiting.
- Reem (2 Rajab) shows «مستردة» but is not a 6–12 Dec line: her refund was held (never confirmed).
- `nabdiInvoices.deductWeek` = the settlement week start (`2026-12-13`), `payday` = `2026-12-20` (the map called the payday `deductWeek`).
- Invoice `issuedAt` = the payment time: INV-02416 9:31 (drawn 9:30), INV-02417 10:02 (drawn 10:00). INV-02410 at 12:30 (D10).
- Fahd's review moved to 3 Rajab 14:40 (28 h left, drawn 20 h): it follows his refund request. Reem's review + reply moved to 3 Rajab (after her refund). Mohammed's review sits on the draft case NB-C-2207 (label as drawn).
- Online booking no-shows: the provider keeps the money (due at noShowAt). Unaccepted requests have no payment row.
- Plan visits created after a plan was paid get their payment row when done (no row → a cancel before done writes `visit.refund` only).
- Case plan lines (`lines[]`) stay held: confirming case sessions is not built in Wave 5.
- Only the Jumada II Nabdi invoice is seeded (a Jumada I one would change the drawn paid weeks).
- Awaiting reply = no reply, not hidden, no live report (a withdrawn report counts as none). RV-1041 (report declined) is in Reported, not Awaiting.
- Copy fixes: «يأكد» → «يؤكّد» (finance empty body); «مأكدة» → «مؤكدة» (`lineStatus.confirmed`). Builders: keep the other §12.2 fixes.

## 2. Data (store collections; `npm run seed` → … → `finance.mjs` → `reviews.mjs`)
`repo.js` COLLECTIONS + `invoices, creditNotes, refunds, refundRequests, transfers, nabdiInvoices, settlementIssues, reviews, reviewStats` (admin-only raw API as before).
- `payments` (1,003 rows, 717 `filled`): `{ id NB-P-####, branchId, source clinic|case|home-care, bookingId, caseId, visitId, planId, sessionNo, patientId, doctorId, practitionerId, serviceId, label, channel nabdi|online|walkin, payment online|clinic, method mada|card|applePay|tamara|cash, instalments, gateway myfatoorah|tamara|clinic, gatewayRef, amountHalalas, status paid|pending|failed, paidAt, failedAt, receivedBy, lines[]|null, confirmedAt, settleWeek, refundedHalalas, refunds[ids], breakdown, invoiceId, createdAt, filled, weekStart, via, prepaidByPlan }`.
- `invoices` (1,001): `{ id INV-1448-#####, type 'simplified', branchId, paymentId, patientId, caseId, bookingId, visitId, issuedAt, lines[{ serviceId, label{ar,en}, qty, unitHalalas, totalHalalas }], totalHalalas, vatHalalas, refundedHalalas, status paid|partly-refunded|refunded, sends[{ at, channels, by }], creditNoteIds, qrPlaceholder }`.
- `creditNotes` `{ id CN-1448-#####, invoiceId, refundId, paymentId, amountHalalas, vatHalalas, issuedAt }` · `refunds` `{ id RF-####, paymentId, invoiceId, creditNoteId, branchId, patientId, amountHalalas, kind full|partial, reason, note, by, requestId, auto, causedBy, effect{ amount, heldPart, settledPart, commissionReturned, feeKept, providerCost, settles }, status refunding|done, createdAt, sentAt, doneAt, method, gateway, gatewayRef, etaKey }`.
- `refundRequests` `{ id RQ-####, paymentId, invoiceId, patientId, branchId, amountHalalas, reasonText{ar,en}, requestedAt, dueAt (+48 h), status awaiting|approved|auto|declined|disputed|nabdi-declined, decidedAt, decidedBy, declineReason, declineMessage, refundId, dispute }`.
- `transfers` `{ id = weekStart, weekStart, closedAt, checkedAt, sentAt, ref, reachedAt, bank{ name, last4 }, issues }` · `nabdiInvoices` `{ id, month{y,m}, from, to, amountHalalas, paymentsCount, issuedAt, deductWeek, payday, status }` · `settlementIssues` `{ id SI-####, week, type, details, by, at, replyDueBy, status, answer }`.
- `reviews` (8, RV-1041…1048) and `reviewStats` (object) as map §5.7.

Seed numbers: weeks 8 Nov 109 / 16,480.00 · 15 Nov 118 / 17,320.00 (refunds 500) · 22 Nov 124 / 18,200.00 (410) · 29 Nov 131 / 19,840.00 · 6 Dec 146 / 21,560.00 (paying today, net 18,660.00) · 13 Dec collecting 18 / 4,180.00 (net 2,464.50 after the 1,265.00 invoice). Requests: Munira awaiting (due 6 Rajab 08:40), Fahd approved (refunding 100.00), Reem auto (refunded). Reviews: 2 awaiting (Salma 43 h, Fahd 28 h), 1 under review, 1 removed (hidden), 1 report declined.

## 3. Domain + reads
Domain (pure, unit-tested `tests/unit/finance.test.js`, `tests/unit/reviews.test.js`):
- `src/lib/domain/finance.js`: vocabularies + badge maps (`WEEK_BADGE, TRANSFER_BADGE, LINE_BADGE, INVOICE_BADGE, TXN_BADGE, REQUEST_BADGE`), `REFUND_REASONS, DECLINE_REASONS, ISSUE_TYPES, STATEMENT_TYPES/STATEMENT_TYPE, REVENUE_GROUPS, REVENUE_CHANNELS, LIST_RANGES`, page sizes; `paymentLines, lineState, settlementLines, weekLines, heldTotal, refundable, refundPlan, refundWeek, invoiceStatus, requestDisplay, requestOverdue, weekTotals, weekStatus, transferSteps, transferRef, weeksBack, hijriMonthRange, previousHijriMonth, nabdiInvoiceAmount, nabdiInvoiceSchedule, statementRange, rangeError, revenueGroup, revenueFor, normalizeMethod, gatewayOf, etaKeyOf`.
- `src/lib/domain/reviews.js`: `REPORT_REASONS, REPORT_BADGE, REVIEW_TABS, RATING_FILTERS, SORTS, REPLY_MAX 1000, REPLY_COUNTER_FROM 900, REPLY_URGENT_HOURS 6, REVIEWS_PAGE_SIZE 10, reviewLink, awaitingReply, hasReport, openReport, statusOf, replyHoursLeft, replyOverdue, replyWindowTone, reviewerName, reviewerInitials, isOwnReview, canReply, inTab, matchesQuery, sortReviews, ratingAverage, ratingShares, personalDataIn, replyError, reviewCounts`.
- `ids.js`: `'CN'` prefix, `nextSeqNo(rows, 'RF'|'RQ'|'SI')`.

Reads `src/lib/server/finance.js` (pass `await getSession()`; each page read redirects: module hidden → Dashboard, tab refused → first allowed tab):
- `financeTabsFor(s)`, `requireFinanceTab(s, tab)`, `financeRights(s)` → `{ settlement, invoices, refund, reports }`.
- `settlementsTab(s, { page })` → `{ now, today, kpis: { payingToday: WeekRow|null, collecting: WeekRow, held: { amount, count }, refunds30: { amount, count, awaitingRequests } }, bank, commission, weeks: WeekRow[6], allWeeks: { rows, page, pages, total }, orgWide, scopedUser }`.
  WeekRow = `{ week, end, payday, closesAt, sessions, gross, commission, paymentFee, refunds, refundCount, nabdiInvoice, nabdiInvoiceIds, cashCommission, netBeforeInvoice, net, status, transfer: { ref, closedAt, checkedAt, sentAt, reachedAt, bank }|null }`.
- `settlementDetail(s, week, { page, branch })` → null | `{ week: WeekRow, steps: [{ key closed|checked|sent|reached, at, ref, state done|current|upcoming }], lines: { rows: [{ paymentId, no, patient, service, worker, confirmedAt, amountHalalas, refundedHalalas, commission, paymentFee, earn, state, method, channel, invoiceId, branchId, sessionNo, sessions }], page, pages, total, perPage 8 }, refunds: [{ id, patient, amountHalalas, providerCost, commissionReturned, sentAt, invoiceId }], nabdiInvoice, cashCommission, issues, bank, branches, branch }`.
- `invoicesPage(s, { q, range 7d|30d|90d|all, status, method, page })` → `{ rows: InvoiceRow[10], page, pages, total, perPage, filters, range, status, method, q }`; InvoiceRow = `{ id, issuedAt, patient, service, lineCount, totalHalalas, vatHalalas, refundedHalalas, status, method, channel, payment, sends, sent, branchId }`.
- `invoiceDetail(s, id)` → null | `{ invoice: InvoiceRow + { lines, netHalalas, qrPlaceholder, creditNotes }, payment: { id, method, instalments, gateway, gatewayRef, paidAt, channel, payment, breakdown, refundable, etaKey, caseId, bookingId, visitId, receivedBy }, refunds, seller, patient, sends, sentChannels { sms: at, … }, rights { refund, send }, canRefund }`.
- `paymentsTab(s, { range = '7d', page })` → `{ requests: [{ id, patient, service, invoiceId, amountHalalas, reasonText, requestedAt, dueAt, hoursLeft, display, auto, decidedAt, decidedBy, refund, declineReason, declineMessage, dispute }], transactions: { rows: [{ kind payment|refund, id, ref, patient, invoiceId, amountHalalas (refunds negative), method, gateway, status success|recorded|refund|failed, at }], page, pages, total, perPage }, range, ranges }`.
- `statementsTab(s, { from, to })` → `{ types: [{ key, icon, formats, range: { from, to, period }, nabdiInvoice? }], revenue: { byService, byChannel: [{ key, amount, ratio, share }], total, from, to }, branches, today }`.
- `statementData(s, { type, from, to, branch })` (CSV + print views; content per type in the JSDoc), `financeSummary(s)` (Dashboard; null without the settlement flow), `patientPub`, `bankOf`, `sellerOf`.
- Patients = `{ id, name, initials, fileNo, channels: { sms, whatsapp, email, app, print } }` (availability only, never contacts).

Reads `src/lib/server/reviews.js`: `reviewTabsFor(s)` (admin all / awaiting / reported; doctor all / awaiting), `requireReviewsTab(s, tab)`, `reviewsPage(s, { tab, q, rating, practitioner, sort, limit })` → `{ tab, tabs, rows: ClientReview[], total, limit, hasMore, counts { total, awaiting, underReview, reported }, summary { avg, count, shares, aspects, replyRatePct, avgReplyHours, asOf }, byPractitioner, practitioners, filters }`, `reviewById(s, id)`, `reviewSummary(s)`.
ClientReview = `{ id, branchId, verified, source{kind}, reviewer { name{ar,en}|null, initials, anonymous }, worker { kind, id, name, initials }, service, unit, rating, aspects, text{ar,en}, createdAt, replyDueAt, status, hidden, partialMask, linkedRefundId, reply { text, at, editedAt, notify, by }, report { reason, details, at, dueAt, status, decidedAt, note }, awaiting, hoursLeft, overdue, windowTone normal|urgent|overdue, can { reply, editReply, report, withdraw }, link }`.

Money writes `src/lib/server/money.js`: `paymentRow, insertPayment, nextGatewayRef, issueInvoice, confirmPayment, confirmBookingPayment, refundPayment, refundBookingPayment, refundVisitPayment, caseLines, caseInvoiceLines`.

## 4. Actions (`useModuleAction('finance' | 'reviews')`; errors `finance.errors.<key>` / `reviews.errors.<key>` then `common.errors`)
All POST JSON (415 non-JSON, 403 foreign Origin, 403 forbidden role / module, 404 notFound out of scope, 400 invalidBody).

| Action | Flow | Input → output | Errors |
|---|---|---|---|
| finance/report-issue | settlement | `{ week, type, details }` → `{ issue }` | 409 weekOpen · 422 detailsRequired |
| finance/send-invoice | invoices | `{ id, channels[] (sms·whatsapp·email·app·print) }` → `{ invoice{ id, sends }, sent{ at, channels } }` | 422 nothingSelected · noChannel{channel} · appOnly |
| finance/refund | refund | `{ invoiceId, check: true }` → `{ refundable, gross, commission, feeRate, gateway, etaKey, method, preview }`; `{ invoiceId, kind full|partial, amountHalalas, reason, note? }` → `{ refund, creditNote, invoice, effect, channels }` | 409 paymentFailed · fullyRefunded · 422 amountRange{max} · reasonRequired · noteRequired |
| finance/approve-refund | refund | `{ requestId }` → `{ request, refund, effect, channels }` | 409 wrongStatus |
| finance/decline-refund | refund | `{ requestId, reason, message }` → `{ request, channels }` | 422 reasonRequired · messageRequired · 409 wrongStatus |
| finance/nabdi-refund-decide (dev) | refund | `{ requestId, outcome approve|decline, dispute? }` → `{ request, refund|null }` | 403 devOnly · 409 notDisputed |
| finance/transfer-step (dev) | settlement | `{ week, step close|check|send|reach }` → `{ transfer }` | 403 devOnly · 409 wrongStatus |
| GET finance/statement | reports | `?locale&type&from&to&branch&format=csv|pdf` → CSV / 302 print view | 400 invalidBody · formatNotOffered · rangeRequired · invalidRange · futureRange · tooLong |
| GET finance/settlement-export | settlement | `?week&locale&format=pdf|csv` → 302 print view / weekly CSV | 400 invalidBody |
| reviews/reply | reply-review (write; doctor own) | `{ id, text, notify = true }` → `{ review, notified }` | 409 alreadyReplied · hidden · 422 textRequired · tooLong · personalData · 403 notOwn |
| reviews/edit-reply | reply-review | `{ id, text, notify? }` → `{ review, notified }` | 409 noReply · 422 … · 403 notOwn |
| reviews/delete-reply | reply-review | `{ id }` → `{ review }` (awaiting again; window not restarted) | 409 noReply |
| reviews/report | report-review | `{ id, reason, details? }` → `{ review }` | 409 alreadyReported · hidden · 422 reasonRequired · detailsRequired |
| reviews/withdraw-report | report-review | `{ id }` → `{ review }` | 409 notUnderReview |
| reviews/nabdi-decide (dev) | report-review | `{ id, outcome removed|declined, note? }` → `{ review }` | 403 devOnly · 409 notUnderReview |

Changed Wave 2 / 4 behaviour: bookings `check-in` / `no-show` confirm the prepaid row; `cancel` returns `{ booking, refund }` and refunds a paid online row; `pay-simulate` accepts `applePay` / `tamara`, returns `{ case, payment, invoice }`; `pay-cash` returns `{ case, payment, invoice }`; Wave 3 leave cancel writes refund rows; Wave 4 `cancel-visit`, not-home, plan sync cancels write refund rows; `recordVisitPayment` confirms instead of inserting. Test updated: `homecare.test.js` S6 (home-care rows = done + prepaid visits).

## 5. i18n, routing, counts
- `PARTS.finance = ['settlements', 'invoices', 'payments']`, `PARTS.reviews = ['list']` (empty `{}` files in both locales; builders own them).
- `finance.json` base: `weekStatus, transferStatus, lineStatus, invoiceStatus, txnStatus, requestStatus, methods, gateways, channels, refundReasons, declineReasons, issueTypes, statementTypes, formats, revenueGroups, toasts.{statement, pdf {format,label}, issue, sent {channels}, refunded {amount,name,gateway}, approved {name,amount}, declined {name}}, errors.*`.
- `reviews.json` base: `reportStatus, reportReasons, anonymous, window.{hoursLeft {hours}, overdue}, toasts.{reply (+bodyNoNotify), report, deleted, link, withdrawn}, errors.*`.
- `routes.js`: Finance tabs flows settlement / invoices / refund / reports (receptionist → Invoices only); Reviews tabs all + awaiting `reply-review need:any` (awaiting shows the `reviews` count), reported `report-review`; settlement detail primary icon `document-download`.
- `counts.js`: Reviews badge = `awaitingReply` in the branch (hidden and reported excluded); a doctor counts own reviews only (`reviewsOwnUserId` from session.js).

## 6. Shared components
- `@/components/portal/finance/shared`: `WeekStatusBadge, TransferBadge, LineStatusBadge, InvoiceStatusBadge, TxnStatusBadge, RequestStatusBadge` (`{ status, className }`), `MoneyCell { halalas, currency = true, sign, tone default|muted|negative }`, `MethodBadge { method }` (Outline), `MethodLabel`, `GatewayLabel { gateway }`.
- `@/components/portal/reviews/shared`: `RatingStars { value, size = 16 }` (outline `star-1`, `warning`), `ReportBadge { status }`, `ReviewerAvatar { reviewer, size }` (initials; anonymous → `profile-circle`).
- `@/components/portal/bar-list`: `BarList { rows: [{ key, label, amount, ratio, color? }], color = 'chart-1' }`.
- Print views (skeletons, D16): `/[locale]/print/finance/settlement/[week]`, `/invoice/[id]`, `/statement?type&from&to&branch` under a shell-less `print/layout.jsx`.

## 7. Builder split (map §11.2)
- **A · Settlements + Statements**: `(app)/finance/page.jsx`, `settlements/[id]`, `statements`, finance `loading` / `error`; `components/portal/finance/{settlements,statements}/**`; print settlement + statement; `messages/<l>/finance/settlements.json`. Statement dialog (page-top primary on every tab) via a provider in A's folder that the lead mounts in the finance layout; Issue dialog.
- **B · Invoices + Payments & refunds**: `finance/invoices`, `invoices/[id]`, `finance/payments`; `components/portal/finance/{invoices,payments}/**`; print invoice; `messages/<l>/finance/{invoices,payments}.json`. Send invoice, Refund, Approve, Decline, row menu.
- **C · Reviews**: `(app)/reviews/page.jsx` (+ loading / error); `components/portal/reviews/**`; `messages/<l>/reviews/list.json`. Reply, Report, Delete reply, menu, composer.

## 8. Wave 5 review: server fixes (supersedes the lines above where they differ)
| # | Fix |
|---|---|
| B1 | Money refunded while a line is HELD is kept per line (`heldRefundedHalalas` on single rows and on `lines[]`). A line settles on `paidHalalas − heldRefundedHalalas`; commission / fee / earn are recomputed on that remainder (`paymentLines(p, rates)`). A line refunded in full is never confirmed (`confirmPayment`, `nextConfirmableLine`, `rowConfirmable`). `refundPlan` → `feeKept` counts the settled part only. |
| S1 / Q2 | Check-in of a case session booking (`booking.caseId`, or the patient's paid case for that service when the booking has no paid row) confirms that held case line (`money.confirmCaseSession`). No-show confirms nothing. `bookings/create` takes an optional `caseId` (the patient's paid case). New `POST bookings/case-cancel-rest { caseId, reason?, note? }` (flow case-plan) refunds every unconfirmed session (held → cost 0, RF + CN, patient told) → `{ case (restCancelledAt), refund, creditNote, invoice, effect, channels }`; 409 wrongStatus / nothingLeft. |
| S2 | One invoice counter in issue order; `issueInvoice` issues NOW. Seed re-numbered chronologically INV-1448-01417 … 02417 (no gap); the case still gets INV-1448-02418. Moved: Haya 02408→**02283**, Khalid 02409→**02286**, Saud 02410→**02321**, Layla 02411→**02323**, Reem 02412→**02339**, Fahd 02413→**02367**, Sarah 02414→**02369**, Munira 02402→**02348**; 02416 / 02417 kept. |
| S3 | A prepaid visit gets its held row + invoice when the money is taken (`money.takeVisitPayment`, called when `syncPlanVisits` creates a paid plan visit); done confirms it; a cancel before refunds it (RF + CN). Sessions ADDED to a paid plan by edit-plan are `paid: false` (their money is only requested). `visitPayment` never back-dates `paidAt`. |
| S4 | `csvCell`: a text that is a plain number (`-500.00`) stays a number; anything else starting with = + - @ tab CR is escaped. Statement CSV money cells are numbers (`-500`, `-65.22`). |
| S5 | Every Reviews action returns `review` = `reviewById(s, id)` (the page's ClientReview; no patient / payment id). |
| S6 / Q4 | `orgView(s)` = admin or accountant on every branch. Others: week rows, KPIs, held, refunds (30 days + detail) and statements count their branches only; `bank: null`; `transfer.bank: null`; `orgWide: false, scopedUser: true`; `WeekRow.scope 'org'|'branches'`. |
| S7 | WeekRow `deductions: { commission, paymentFee, refunds, nabdiInvoice }`; `nabdiInvoice` is its own column: gross − commission − paymentFee − refunds − nabdiInvoice = net. |
| S8 | Rates = `org.commission` (`ratesOf`, server `contractRates()` / `readFinance().rates`); `DEFAULT_RATES` only as the pure fallback (`RATES` kept as a deprecated alias for client previews). `invoiceDetail.payment.rates { commission, paymentFee }` for the labels; `nabdiClinicRate()`. |
| S9 | `financeSummary` + `scope`, `refunds30 { amount, count }`, `nabdiInvoice { id, amountHalalas, deductWeek, payday, status 'due'|'paid' }` (by date). `reviewSummary` + `replyRatePct`, `avgReplyHours` (reviewStats) and `live { replied, awaiting, late, replyRatePct, avgReplyHours }`. |
| S10 / S11 | VAT: credit notes by their own issue date. Monthly: week rows clipped to the period (`clipped: true`) + `totals`; annual: money dated in each month (`periodTotals`). |
| S12 | `personalDataIn`: Arabic-Indic + Persian digits, mobiles with / without 0 / 966 / +966 / 00966, landlines, «at / dot» «ات / دوت» [at] (dot) emails, national ids (10 digits from 1 / 2, spaces allowed). |
| Q3 | Late replies allowed; `reply.late: true` (counted as replied in the reply rate). |
| Q5 | `nabdiInvoicesFor` (on read): every completed Hijri month with Nabdi pay-at-clinic money gets its invoice (issued first Sunday after, 06:00; deducted that week, D5); stored rows keep their amount; cash refunds after the issue don't change it; `byBranch` shares. Today only Jumada II (NB-INV-1448-06, 1,265.00). |
| Nits | N8 the closing credit note takes the rest of the invoice VAT · N10 no reply edits on a hidden review · N11 approve / Nabdi approve use `request.reason` (seeded: RQ-0001 not-done, RQ-0002 partly-delivered, RQ-0003 cancelled-by-us) · N12 dev `POST finance/refund-done { refundId }` → done · N13 CSV locale falls back to the Referer's locale; settlement «Excel» works for the collecting week (`via=settlement`, to = today). |

Settlement detail line rows add `paidHalalas`, `heldRefundedHalalas` (`amountHalalas` = what settles). Tests: `tests/unit/wave5-review.test.js`.
