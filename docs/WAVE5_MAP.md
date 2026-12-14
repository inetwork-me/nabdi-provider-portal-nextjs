# Wave 5 map · Finance & settlements + Reviews (Figma file C `WgW8TmYfbGcn6XhGnMy2Ux`, pages Finance `2002:2` and Reviews `2002:3`)

Read-only map for coding Wave 5. Builders code from this. **Figma wins** over every doc. Where this map says **UNSURE** or **INCONSISTENT**, follow the lead decision list in §0.3 (the lead settles them in `WAVE5_PLUMBING.md`, as in Waves 2–4).

Sources read:
- Brief `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md`: §5b, §5c (routes), §6a/§6b (data, money), §6e (finance, reviews, settings bank), §6f (send to patient), §6g (roles, modules, tours), §6h (states), §7 (rules) and the §8 Wave 5 row («Settlement math ties to bookings, visits and refunds; reply / report flows»).
- `docs/DESIGN_LOG.md`: Wave 6 Finance choices (line 117), Wave 7 Reviews choices (119), Wave 8 Settings contract / commission / bank / collection (120), Wave 9 Dashboard Money + Reviews cards (121), node-id lines 180–183, the "Flow → roles" table (flows 22–27, 30).
- Figma file C page `2002:2` (Finance): 6 screens × AR/EN × 1440/768 = 24 frames, 3 states × AR/EN, 7 overlays × AR/EN, 7 toasts × AR/EN. Page `2002:3` (Reviews): 3 screens × 4 = 12 frames, 3 states × AR/EN, 4 overlays × AR/EN, 5 toasts × AR/EN. Every Content frame / overlay / toast was read with `get_design_context` (four read passes, merged in §2–§4 without edits), **except**: Finance EN Loading (metadata only, same layout as AR) and Reviews Loading AR/EN (metadata + AR screenshot), and Reviews Reported 768 (screenshot only; copy identical to 1440, checked). The Figma MCP call cap was hit once mid-read; the missing toasts were re-read afterwards.
- Code at `5529f7e`: `routes.js`, `tab-access.js`, `roles.js`, `counts.js`, `session.js`, `actions.js`, `repo.js`, `store.js`, `http.js`, `settlement.js`, `commission.js`, `money.js`, `dates.js`, `ids.js`, `csv.js`, the finance / reviews stub pages, `messages/<l>/{finance,reviews}.json`, `src/i18n/request.js` (PARTS), `data/seed/{org,branches,settings,users,patients,bookings,cases,payments,visits,permissions}.json`, `scripts/seed/bookings.mjs` (payments), the compositions `send-to-patient.jsx`, `rating.jsx`, `rating-breakdown.jsx`, `channel-bar-chart.jsx`, `nabdi/chart-card.jsx`, `nabdi/pager.jsx`, `nabdi/date-field.jsx`, `nabdi/date-picker.jsx`, and `WAVE2_PLUMBING.md` / `WAVE4_PLUMBING.md` / `WAVE4_MAP.md` for format.

**Screenshots** (for builders and reviewers): `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map5\figma\`, 63 PNGs:
- Finance screens: `settlements-*`, `invoices-*`, `payments-*`, `statements-*`, `settlement-detail-*`, `invoice-detail-*`, each `{ar,en}-{1440,768}`.
- Finance states: `states-{loading,empty,error}-ar`, `states-empty-en`. Overlays: `overlay-{dialog-statement,dialog-issue,refund,approve-refund,decline-refund,send-invoice,invoice-menu}-ar` (+ `-en` for refund, approve, decline, send, menu), toasts `overlay-toast-{statement,invoice-sent}-{ar,en}`.
- Reviews screens: `reviews-{all,awaiting,reported}-{ar,en}-{1440,768}`; states `reviews-states-{loading,empty,error}-ar`; overlays `overlay-review-{reply,report,delete-reply,menu}-ar`.
- Not saved (call cap): Finance EN loading/error, EN statement/issue dialogs, pdf/issue toasts; Reviews EN states/overlays, other toasts. Their copy is in §2–§4.

The scratchpad can be cleared. **Copy the folder to `docs/figma/wave5/` if it must last.**

Conventions:
- AR «…» / EN "…". Times and money are written as drawn.
- Icons are Iconsax names.
- "Default" = primary purple Button; "Outline" = secondary. Ghost text buttons are never used.
- Demo today = **Sun 4 Rajab 1448 / 13 Dec 2026**, clock **10:40** (`settings.now`). Umm al-Qura check (`Intl islamic-umalqura`): **Jumada II 1448 has 29 days** (1 Jumada II = Wed 11 Nov, 1 Rajab = Thu 10 Dec). So 26 Jumada II = Sun 6 Dec, 3 Rajab = Sat 12 Dec, 11 Rajab = Sun 20 Dec, 28 Jumada I = Sun 8 Nov: every drawn week is a real Sun→Sat week.
- Money: halalas in code, `formatMoney` from `@/lib/money` (`‎1,234.50 ر.س` / `SAR 1,234.50`), negatives with U+2212.

---

## 0. Summary and the lead's decisions

### 0.1 Counts
| | Screens (AR+EN × 1440+768) | States (AR+EN, 1440) | Overlays (AR+EN) | Toasts (AR+EN) |
|---|---|---|---|---|
| Finance | 6 × 4 = 24 | 3 × 2 (all on the Settlements tab) | 7 × 2 (5 dialogs, 1 alert, 1 menu) | 7 × 2 |
| Reviews | 3 × 4 = 12 | 3 × 2 | 4 × 2 (2 dialogs, 1 alert, 1 menu) | 5 × 2 |

### 0.2 Biggest problems (details in §2–§7)

1. **The money shape.** Wave 4 (S6) writes a `payments` row only when a visit is **done** (paidAt = confirmation). Figma issues the invoice **at payment time** (INV-1448-02417 Noura 4 Rajab 10:00 and 02416 Abdulrahman 9:30 are today's home visits that are still on the way / in session), and the Settlements tab has a **"Held for upcoming sessions"** total = paid but not yet code-confirmed. Finance cannot show held money, or invoices for prepaid sessions, from the current shape. Recommendation: D1.
2. **The drawn weekly numbers can't come from the current seed.** The `payments` collection holds 1 pending case payment + 52 home-care rows (week 6–12 Dec: 18 rows, gross 3,740.00; week 13–19 Dec: 5 rows, 1,450.00). Figma's w0 is 146 sessions / 21,560.00 and w1 is 38 / 6,000.00. The 212 bookings only start on 10 Dec and have **no payment rows**. Settlements must be computed from `payments`, so Wave 5 must seed the missing payment rows (historic "filled" rows plus rows for the done bookings). Recommendation: D2.
3. **Figma's commission is exactly 10% and the fee exactly 2.5% of the whole "Sessions value" on every week row** (21,560 → 2,156 / 539). That is only true if every settled line is a Nabdi-channel online payment. The seed has own-website online bookings (0% commission) inside those weeks (10–12 Dec: 6 done, 1,150.00), and `commission.js` (Wave 1, unit-tested) computes per channel. Recommendation: D3.
4. **Refunds don't reconcile.**
   - Brief and Figma w0 deduct **320.00** of refunds.
   - The refunds paid out in that week are Reem 200.00 (auto, doctor cancelled, 3 Rajab), Saud 150.00 (INV-1448-02410 = Wave 4 not-home visit NB-HV-4806, 2 Rajab) and Wave 4 NB-HV-4809 300.00 (patient cancelled, 3 Rajab), which add up to 650.00 gross. Fahd's 100.00 was approved on 3 Rajab but is still «قيد الإرجاع», so it falls in a later week.
   - The rule is undecided. The settlement deducts the full refund, while the Refund dialog / Approve alert say "taken from your net" = amount − returned commission (180 − 18 = 162; 150 − 15 = 135).

   Recommendation: D4.
5. **The monthly Nabdi invoice (1,265.00) contradicts itself.**
   - Statements says «تنخصم من تسوية 11 رجب» (deducted from the 11 Rajab settlement).
   - The Settlement-detail note says cash commission «ما تنخصم هنا، تجيك بفاتورة نبضي الشهرية».
   - The 11 Rajab row (w1, Collecting) nets 5,250.00 with no deduction, and the Dashboard repeats 5,250.00.
   - 1,265.00 = 10% of 12,650.00 of Nabdi-booking pay-at-clinic money in Jumada II. The seed has one such booking (NB-B-4818 Omar, 250.00, today).

   Recommendation: D5, **needs the user**.
6. **Statements "Revenue by service / by channel" (Jumada II) total 52,610.00**, while the settlement session values of the same month's weeks add up to more than 80,000. Both cannot be computed from one set of payments. Recommendation: D6.
7. **Held 6,840.00 / Collecting 5,250.00 (38 sessions) can't be reproduced.**
   - Held: the seed already holds **8,030.00** of prepaid, unconfirmed home-care visits (38 assigned plan visits 6,780 + 3 awaiting 800 + 2 on the way 270 + 1 in session 180). Future Nabdi online bookings add 18,680.00 if they count as prepaid.
   - Collecting: at 10:40 on Sunday, 38 confirmed sessions is a lot. The data gives home care 5 rows 1,450.00 + today's done bookings.

   Recommendation: D7 (compute, log differences, keep the Dashboard consistent by reading the same helpers).
8. **Seller identity on the invoice disagrees with Settings (Wave 8) / `org.json`.**
   - Invoice: VAT **300123456700003**, CR **4030123456**, **Jeddah**.
   - Settings: VAT 300458821700003, CR 1010458821, Riyadh.
   - The bank holder is «شركة طيبة الطبية» / "Taiba Medical Co." on Finance but «شركة طيبة للخدمات الطبية» / "Taiba Medical Services Co." in `org.bank.holder`.

   Recommendation: D8 (org wins).
9. **Case NB-C-2207 / invoice 02415.**
   - Figma: paid by Tamara on 3 Rajab 4:12 PM (TM-5530172, sent to the Nabdi app).
   - Seed: the case is `draft` with pending payment NB-P-5531 created today 10:39, so that the Wave 2 e2e flow (case → plan sent → paid) can run.

   Recommendation: D9.
10. **Reviews numbers.**
    - The distribution 892/241/78/41/32 sums to 1,284 ✓, but its mean is **4.495 → 4.5, not 4.6**.
    - The by-doctor card covers 929 of 1,284.
    - Two of its six names don't exist in the seed: «د. ريم الزهراني · جلدية» (seed derm = Dr. Sultan Al-Nufaie; Dr. Reem is **Al-Shehri**, internal medicine) and «د. نوف الشهري · أسنان» (seed = Dr. Nouf **Al-Dosari**, dental).
    - Reported Noura's reason «معلومات غير صحيحة» is not one of the 5 report reasons.

    Recommendation: D11–D13.
11. **Roles disagree.** `roles.js` gives doctors `reply-review` = `own`, but Settings › Permissions (`permissions.json`, drawn) gives doctors «يشوف بس» (view) on reply-reviews. Recommendation: D14.
12. **768 drops actions:**
    - Settlement detail loses «عندي ملاحظة».
    - Invoice detail loses «استرداد».
    - Invoices loses the method filter, the date / payment / sent columns.
    - Settlements loses the commission / fee / refund columns.
    - Reviews loses the sort Select.

    Recommendation: D15 (⋯ overflow, as D10 in Wave 4).
13. **Figma copy / layout defects** (all listed with fixes in §12.2):
    - «مأكدة» ×8 and «يأكد/يأكدها» → «مؤكدة / يأكّد / يؤكدها».
    - EN "Khalid Al-Baqami" → **Al-Buqami** (seed + Wave 4).
    - "Fahd Al-Salmi" «فهد السالمي» vs seed `p-215013` «فهد السلمي».
    - Pagers drawn on page 2 with wrong last pages (10 instead of 19 / 49).
    - EN error states put the primary first.
    - Finance loading stat skeletons are aligned to the wrong side.
    - AR quick-reply label renders after the chips.
    - Menu «احذف الرد» is not destructive.
    - The invoice-list and payment-list rows on 2–3 Rajab are out of time order.
    - Refund cards are fixed at 367 px high.
    - The 768 Apple Pay meta line breaks bidi.
    - The Nabdi-app channel default differs between the Send card (unchecked, "Sent 3 Rajab") and the Send dialog (checked).
    - The reply draft says «رجّعنا لك 100 ريال» while the refund is still «قيد الإرجاع».

### 0.3 Lead decisions needed (put them in `WAVE5_PLUMBING.md`)
"User" in the last column = ask the user through the lead; otherwise the lead may settle it.

| # | Decision | Recommendation | Ask |
|---|---|---|---|
| D1 | One money shape that has prepaid + held | **A `payments` row is written when the money is taken (prepaid online at booking / plan purchase / pay-simulate / pay-cash), not when the session is done.** Fields added: `confirmedAt` (code confirmation / check-in-finish), `settleWeek` (Sunday ISO of the confirmation week, null while held), `settlement: 'held' \| 'due' \| 'paid'` (derived, not stored, see §7.1), `invoiceId`, `gatewayRef` (`MF-…`, `TM-…`, `CASH-…`), `method` (`mada \| card \| applePay \| tamara \| cash`), `instalments` (Tamara 4), `refunds[]`. Wave 4's `recordVisitPayment()` changes from "insert on done" to "insert on prepay (seed) and set `confirmedAt` / `settleWeek` on done". Wave 4 `weekStart` / `via` stay (as aliases). A multi-session prepaid plan (case NB-C-2207, care plans) is **one payment with `lines[]`** (one per session, each with its own `confirmedAt`): a session is due when it is confirmed, so one Tamara payment of 2,590.00 settles session by session (Figma note «ينصرف لك مع كل جلسة يأكدها المريض برمزه»). | lead |
| D2 | Where the settled history comes from | Seed (`scripts/seed/finance.mjs`, after homecare) **filled payment rows** (`filled: true`, `source: 'clinic' \| 'home-care'`, a real `patientId`, `serviceId`, `doctorId`, no booking row needed, `bookingId: null`). For weeks 8 Nov → 12 Dec they top up the existing home-care rows and the 10–12 Dec done bookings' new payment rows (D1) so each drawn week row reproduces exactly: sessions 109 / 118 / 124 / 131 / 146, value 16,480 / 17,320 / 18,200 / 19,840 / 21,560. The 8 drawn settlement-detail lines (§6.2) and the 10 drawn invoices (§6.3) are seeded as named rows. Settlement statuses for past weeks come from a small `transfers` collection (§5.3), not stored totals. | lead |
| D3 | The 10 % / 2.5 % columns | **Compute per line with `commission.breakdown()` (never 10% of the week total).** To keep the drawn week rows exact, every **settled** filled row of weeks wm4…w0 is `channel: 'nabdi', payment: 'online'`. The 6 own-website online bookings done 10–12 Dec (1,150.00) are the problem: with payment rows in the settlement (0% commission + 2.5% fee), the w0 commission becomes 2,156.00 − 115.00 = **2,041.00** and the net **18,660.00**, a logged difference. *Alternative (keeps Figma exact)*: re-seed those 6 bookings as paid at the clinic (`payment: 'clinic'`), so they never touch the settlement. Recommend **computed + logged** unless the user wants every drawn figure exact. The column headers keep «عمولة نبضي 10%» / «رسوم الدفع 2.5%» as drawn (the rate, not a check). | **user** (exact vs computed) |
| D4 | Refund deduction and the 320.00 | One rule everywhere, the one the overlays draw: **a refund costs the provider `refundEffect().providerCost` = amount − Nabdi commission returned pro rata; the payment fee is not returned** (Refund dialog 180 − 18 = 162; Approve alert 150 − 15 = 135). Settlement «المرتجعات» = Σ providerCost of refunds **paid out** in that week (refund `doneAt`, Riyadh). Provider-caused auto refunds (Reem, doctor cancelled) follow the same rule. **INCONSISTENT**: the refunds already in w0 are Wave 4 NB-HV-4809 300.00 (patient cancelled, 3 Rajab) + NB-HV-4806 Saud 150.00 (not home = INV-1448-02410, 2 Rajab) + Reem 200.00 (3 Rajab) → gross 650.00 / providerCost 585.00, never 320.00. Fahd 100.00 is approved but «قيد الإرجاع» (paid out after w0 → w1). Recommend **computed** (w0 refunds 585.00) and logged; *alternative*: drop NB-HV-4809's refund into w1 and use gross refunds … still 350.00. No seed reproduces 320.00 without inventing rows. | **user** |
| D5 | Monthly Nabdi invoice 1,265.00 | A Nabdi **invoice** document (`nabdiInvoices`, `NB-INV-1448-06` for Jumada II) = 10% of every `channel 'nabdi', payment 'clinic'` payment in the Hijri month (cash or card at the clinic). It is **deducted from the first settlement paid after the month closes** (Statements badge «تنخصم من تسوية 11 رجب») as its own breakdown row «فاتورة نبضي الشهرية» (builder copy, list it) in that week's detail; the week row's Net shows the deduction once the week has closed. While w1 is **Collecting**, its Net = sessions net only (5,250.00 as drawn) and a caption under the stat says the invoice will come off (builder copy, list it). The settlement-detail note («ما تنخصم هنا») stays true for the week the cash was taken. Seed Jumada II Nabdi pay-at-clinic filled rows totalling 12,650.00. **Ask the user** whether the invoice is deducted (as drawn on Statements) or billed separately (as the detail note reads). | **user** |
| D6 | Revenue by service / channel (52,610.00, Jumada II) vs settlement weeks | Compute from `payments` (all channels and payment ways, refunds subtracted) for the chosen Hijri month. With D2 the totals will be ≈ 85,000, not 52,610.00, and the drawn bars can't be reproduced. *Alternative*: label the charts by Nabdi's "revenue" = online-settled Nabdi-channel only … still not 52,610. Recommend computed and logged; the period Select («جمادى الآخرة 1448») becomes a DS Select of the last 6 Hijri months (builder copy). Shares in the legend are share of total (not bar ratio). | lead |
| D7 | Held / Collecting / Dashboard Money | Compute, never hard-code: held = Σ unconfirmed lines of paid online payments (D1); collecting = current week (Sun 4 Rajab → Sat 10 Rajab) due lines net; refunds 30 days = Σ providerCost of refunds paid out in the last 30 days (D4); open requests = refund requests `status 'awaiting'`. Export `financeSummary(s)` for the Dashboard (Wave 7). Differences from 6,840.00 / 5,250.00 / 38 / 1,230.00 are logged, like Wave 4 D3. **Do not** reshape Wave 4's visits to hit 6,840.00. | lead |
| D8 | Seller identity on invoices | Read from `org` (Wave 8 Settings is the source): VAT 300458821700003, CR 1010458821, Riyadh; issuer = org name · branch name of the payment. Bank card on Settlements reads `org.bank` («شركة طيبة للخدمات الطبية» / "Taiba Medical Services Co."), not the drawn «شركة طيبة الطبية». Log both differences. | lead |
| D9 | INV-1448-02415 (case NB-C-2207) vs the Wave 2 flow | Keep the Wave 2 demo flow (case draft → plan sent → patient pays today). The invoice is **issued by the payment action** (`pay-simulate` gets `method: 'tamara'`; `pay-cash`), numbered `nextDocNo(invoices, 'INV', 1448)` → **INV-1448-02418** in the demo. Reserve nothing. The invoice-detail screen is then reproduced on the new invoice after running the flow; 02415 itself is not seeded. *Alternative*: seed a second, already-paid case for the drawn 02415 frame. Recommend the first. Log it. | lead |
| D10 | Invoice numbering and ZATCA | `INV-1448-#####` (5 digits, `nextDocNo` infers the width from the seed) in **issue-time order**; fix the drawn 02410 time (5:30 PM between 02411 1:15 PM and 02412 6:40 PM) by seeding 02410 at **12:30 PM**. Refunds issue a **credit note** `CN-1448-#####` (not drawn; listed on the invoice detail as a row «إشعار دائن» / "Credit note", builder copy) and the invoice status becomes `partly-refunded` / `refunded`. Add `CN` to `DOC_PREFIXES` (width 5). ZATCA QR = placeholder tile as drawn (no real TLV, brief §9). | lead |
| D11 | Rating 4.6 vs the distribution | Store `reviewStats` (Nabdi's aggregate snapshot: `avg 4.6, count 1284, dist{5:892,…}, aspects{…}, byPractitioner[]`) in `org.rating`-adjacent data; the summary shows the snapshot **as drawn** (4.6). New / changed reviews in the demo adjust count and dist; the displayed average is recomputed from the dist **only if the user agrees** to show 4.5 (or re-weights the dist, e.g. 960/210/52/32/30). | **user** |
| D12 | By-doctor names | The by-doctor rows are users (`userId`) or practitioners (`pr-*`), named from the seed: Khalid Al-Mutairi (u-khalid) 4.9·214 · Mona (pr-mona) 4.8·126 · **Dr. Sultan Al-Nufaie** (u-sultan, derm) 4.7·188 · Majed Al-Subaie (pr-majed) 4.6·97 · Dr. Faisal Al-Omari (u-faisal-o) 4.4·161 · **Dr. Nouf Al-Dosari** (u-nouf) 4.1·143. Mona 4.8·126 must equal Wave 4 `practitioners.rating` (D17 there chose **4.9 · 126**): use **4.9** here too and log it. Title stays «حسب الطبيب والممارس»; it lists the top 6 by count (rule, not drawn). Review cards use the same names (Fahd's dentist = Dr. Nouf Al-Dosari). | lead |
| D13 | Report reasons | 5 reasons as the dialog draws (offensive · not-real · personal · spam · other) + Details. Noura's declined report keeps the stored reason key `other` with `details: «معلومات غير صحيحة»`, rendered «السبب: معلومات غير صحيحة» (the details text replaces the label for `other`). Details **required** for `other` (builder copy for the error, listed). | lead |
| D14 | Doctor on Reviews | `roles.js` partial `own` (reply to reviews of their own visits) vs Settings matrix «يشوف بس». Recommend **keep `own`** (DESIGN_LOG flow 26 «admin (doctor: own)» is the newer, flow-level source); the matrix row is display only. Doctor sees the All + Awaiting tabs filtered to his reviews, no Reported tab, no Report button. | lead |
| D15 | 768 drops | Icon primary + ⋯ DS DropdownMenu with the dropped secondary (settlement «عندي ملاحظة», invoice «استرداد»), aria-labelled, as Wave 2–4. Invoices 768 keeps the method filter inside a ⋯ / filter popover? Recommend: keep the drawn 3 filters and drop method at 768 as drawn (log it). Reviews 768: sort stays reachable through the same ⋯? Recommend: drawn as is (sort hidden, default Newest) and log. | lead |
| D16 | PDF and Excel | No PDF library in the repo. Recommend: a **print view route** (`/[locale]/print/finance/{settlement,invoice,statement}/…`, A4 `@media print`, Hijri + Gregorian, LTR ids) opened in a new tab + `window.print()` = «حمّل PDF». Excel = CSV via `@/lib/csv` (`csvDocument`, BOM, formula-injection-safe, localized headers, Hijri + Gregorian columns, «13 Dec 2026» Latin Gregorian), filename `.csv`. Ask the user before adding a PDF or XLSX library (brief §7.1 spirit). The toast «نزل الملف» fires after the download / print opens. | **user** (library or print view) |
| D17 | One Download button, two formats on statement cards | The card's «حمّل» opens the **Statement dialog** preset to that type and period (format radio inside). Single-format cards (PDF only / Excel only) download straight away. | lead |
| D18 | Reply composer vs Reply dialog | Awaiting tab = inline composer (as drawn); All tab «رد» / «عدّل الرد», ⋯ menu and Reported «رد» = Reply dialog. One `reply-review` action behind both. | lead |
| D19 | Notify patient of a reply = Nabdi app only | Drawn as «إشعار بتطبيق نبضي» only. The "never app-only" rule (§6f) is for results / invoices / receipts / tracking links; a review reply notice is an app notification about the app's own content. Keep app-only and **list it for the user**. | **user** |
| D20 | Sidebar Finance badge | Not drawn (Finance has no counter). Keep none. The 48 h refund request shows on the Dashboard "Needs your attention" and in notifications (Wave 6/7). | lead |
| D21 | Patient names | Figma Finance / Reviews patients map onto seed patients where one exists, using the **seed spelling**: Fahd Al-Salmi → `p-215013` «فهد السلمي» (Figma «فهد السالمي»), Khalid → «خالد البقمي» / **Al-Buqami**, Munira Al-Ghamdi `p-215003`, Haya Al-Mutairi `p-215001`, Noura Al-Khalidi `p-215005`, Abdulrahman Al-Otaibi `p-215006`, Salma Al-Shehri `p-215007`, Saud Al-Shammari `p-215010`, Mohammed Al-Qahtani `p-211507`. **New patients** (add via `P()` in bookings seed): ليلى الحربي / Layla Al-Harbi (f, sms+whatsapp+**email**+app), ريم العنزي / Reem Al-Anazi (f), سارة الدوسري / Sarah Al-Dosari (f, sms+whatsapp only → «ما انرسلت» row), عبدالله م. (Abdullah, m), نورة ب. (Noura, f). Reviews show «الاسم + أول حرف من العائلة.» (Salma S. / «سلمى ش.») from the patient record: a rule (`reviewerName(patient)`), not stored text. The anonymous «مستخدم نبضي» / "Nabdi user" gets an **icon avatar** (`profile-circle`), not the drawn «مج»/"NU". | lead |
| D22 | Settlement id / route | Settlement id = the week's Sunday ISO (`2026-12-06`), as the stub page already assumes; crumb «تسوية 26 جمادى الآخرة». Rows link to `/finance/settlements/<sunday>`. «كل التسويات» shows all weeks (pager 6 per page) on the same tab (`?all=1`). | lead |
| D23 | Drawn home-care finance rows vs Wave 4 visits | Seed wins (dates, prices); drawn methods applied to the matching rows; see §6.2 reconciliation. | lead |

---

## 1. Frame index

Routes follow `routes.js` (Wave 1). Settlement id = week Sunday ISO (D22). Invoice id = `INV-1448-#####`. Reviews tabs are `?tab=` (query module). **No refund route, no review route**: refunds and replies are overlays.

### 1.1 Finance (page 2002:2)
| Screen | Route | AR 1440 / AR 768 | EN 1440 / EN 768 | Content AR / EN (1440) |
|---|---|---|---|---|
| Settlements | `/finance` (alias `/finance/settlements` → `/finance`, exists) | 2003:54 / 2003:2775 | 2011:5212 / 2011:6476 | 2003:507 / 2011:5215 |
| Invoices | `/finance/invoices` | 2004:1047 / 2004:2340 | 2011:7350 / 2011:8414 | 2004:1296 / 2011:7353 |
| Payments & refunds | `/finance/payments` | 2005:1765 / 2005:2513 | 2011:9194 / 2011:10085 | 2005:2014 / 2011:9197 |
| Statements & reports | `/finance/statements` | 2006:2331 / 2006:3028 | 2011:10788 / 2011:11616 | 2006:2580 / 2011:10791 |
| Settlement detail (26 Jumada II) | `/finance/settlements/[id]` (id `2026-12-06`) | 2007:2914 / 2007:3697 | 2011:12310 / 2011:13225 | 2007:3163 / 2011:12313 |
| Invoice detail INV-1448-02415 | `/finance/invoices/[id]` | 2008:3537 / 2008:4197 | 2011:13956 / 2011:14711 | 2008:3786 / 2011:13959 |
| States (Settlements tab, 1440) | Loading / Empty / Error | 2010:5726 / 2010:6349 / 2010:6749 | 2011:15323 / 2011:16104 / 2011:16735 | 2010:5975 · 6598 · 6998 / 2011:15326 · 16107 · 16738 |

| Overlay | AR | EN | Opened from |
|---|---|---|---|
| Dialog · Statement | 2010:4366 | 2011:17362 | Page primary «حمّل كشف» (all 4 tabs); Statements card «حمّل» (D17) |
| Dialog · Refund | 2010:4519 | 2011:17451 | Invoice detail secondary «استرداد»; Invoice row menu «استرداد»; Payments row (successful, not cash-only? see §7.4) |
| Alert · Approve refund | 2010:4696 | 2011:17545 | Refund request card «وافق واسترد» |
| Dialog · Decline refund | 2010:4778 | 2011:17569 | Refund request card «ارفض» |
| Dialog · Send invoice | 2010:4944 | 2011:17627 | Invoices row send icon; Invoice row menu «أرسل للمريض»; Invoice detail primary «أرسل للمريض» |
| Dialog · Issue | 2010:5101 | 2011:17726 | Settlement detail secondary «عندي ملاحظة» |
| Menu · Invoice row | 2010:5430 | 2011:17779 | Invoices row ⋯ |

Toasts (AR / EN): statement 2010:5584 / 2011:17846 · pdf 2010:5612 / 2011:17873 · refunded 2010:5634 / 2011:17900 · approved 2010:5656 / 2011:17916 · declined 2010:5678 / 2011:17932 · sent 2010:5700 / 2011:17948 · issue 2010:5722 / 2011:17964.

### 1.2 Reviews (page 2002:3)
| Screen | Route | AR 1440 / AR 768 | EN 1440 / EN 768 | Content AR / EN |
|---|---|---|---|---|
| All | `/reviews` | 2012:54 / 2012:1164 | 2017:3234 / 2017:4589 | 2012:507 / 2017:3237 |
| Awaiting reply | `/reviews?tab=awaiting` | 2013:1096 / 2013:1754 | 2017:5606 / 2017:6352 | 2013:1345 / 2017:5609 |
| Reported | `/reviews?tab=reported` | 2014:2216 / 2014:2725 | 2017:6962 / 2017:7692 | 2014:2465 / 2017:6965 |
| States (All, 1440) | Loading / Empty / Error | 2015:3408 / 2015:3971 / 2015:4352 | 2017:8285 / 2017:9004 / 2017:9623 | 2015:3657 · 4220 · 4601 / 2017:8288 · 9007 · 9626 |

| Overlay | AR | EN | Opened from |
|---|---|---|---|
| Dialog · Reply | 2015:2529 | 2017:10238 | All «رد» / «عدّل الرد»; menu Reply / Edit; Reported «رد» (D18) |
| Dialog · Report | 2015:2663 | 2017:10309 | «بلّغ»; menu Report |
| Alert · Delete reply | 2015:2849 | 2017:10413 | menu «احذف الرد» |
| Menu · Review | 2015:3143 | 2017:10441 | review ⋯ |

Toasts (AR / EN): reply 2015:3310 / 2017:10523 · report 2015:3338 / 2017:10550 · deleted 2015:3360 / 2017:10577 · link 2015:3382 / 2017:10593 · withdrawn 2015:3404 / 2017:10609.

### 1.3 Page tops in code (`routes.js`) vs Figma: what must change
| Route | Now | Figma | Change |
|---|---|---|---|
| `/finance`, `/invoices`, `/payments`, `/statements` | primary «حمّل كشف» (`document-download`, flow `reports`) | same; 768 round icon-only | ✔. Receptionist (invoices only) has no `reports` → button hidden (fine). |
| `/finance/settlements/:id` | secondary Report issue (`message-question`, flow `settlement`) + primary Download PDF (`compactIcon document-download`) | Primary also carries the `document-download` icon at 1440 | give the primary `icon: 'document-download'`; crumb = «تسوية {date}» (exists); 768: D15 ⋯ |
| `/finance/invoices/:id` | secondary Refund (`refresh`, flow `refund`) + primary Send to patient (`send-2`, flow `invoices`) | Refund = **Secondary** variant (not Outline; pass B: «Secondary 36») | check the page-top secondary variant (Outline in the shared page top; Figma shows `secondary` tone). Recommend Outline (house rule, Waves 2–4) and log. Hide Refund when the invoice is fully refunded or cash-only? see §7.4. Crumb = id (LTR `<bdi>`). |
| `/reviews` | no actions | none | ✔ |
| Tabs | finance tabs have no `flow` | – | add `flow` for role gating (§9): settlements → `settlement`; invoices → `invoices`; payments → `refund` (need full; receptionist hidden); statements → `reports`. Reviews: all / awaiting → `reply-review` need `any`; reported → `report-review`. |

Breadcrumb: «الرئيسية › المالية والتسويات» / "Home › Finance & settlements" on all 4 tabs (no tab crumb); details add «تسوية 26 جمادى الآخرة» / "Settlement 26 Jumada II" and «INV-1448-02415». At 768 the middle crumb collapses to «…». Reviews: «الرئيسية › التقييمات» / "Home › Reviews".

---

## 2–4. Screens, overlays, toasts and states, word for word

The four read passes are merged below without edits, so the copy stays exactly as read (pass headers kept). Two Reviews toasts that pass D could not read were read afterwards and are filled in at the end of Pass D (§2.4 addendum).

- **Key namespace (final):** `finance.*` and `reviews.*`, split into part files (one per builder, §11): `messages/<l>/finance/{settlements,invoices,payments}.json` and `messages/<l>/reviews/{list}.json`. Add `PARTS.finance = ['settlements', 'invoices', 'payments']`, `PARTS.reviews = ['list']` in `src/i18n/request.js` (empty `{}` files in both locales, lead).
- The "proposed key" column in each pass is **relative**. Map it as follows:

| Pass section | Part file (builder) → key prefix |
|---|---|
| Settlements tab, Settlement detail, Dialog Statement, Dialog Issue, toasts statement / pdf / issue (Pass A) + Statements & reports tab (Pass C) | `finance/settlements.json` (A) → `finance.settlements.*`, `finance.detail.*`, `finance.statements.*`, `finance.dialogs.{statement,issue}.*`, `finance.toasts.{statement,pdf,issue}` |
| Invoices tab, Invoice detail, Send invoice, Invoice row menu, toast sent (Pass B) | `finance/invoices.json` (B) → `finance.invoices.*`, `finance.invoice.*`, `finance.dialogs.sendInvoice.*`, `finance.rowMenu.*`, `finance.toasts.sent` |
| Payments & refunds tab, Refund, Approve, Decline, toasts refunded / approved / declined (Pass C) | `finance/payments.json` (B) → `finance.payments.*`, `finance.refunds.*`, `finance.dialogs.{refund,approve,decline}.*`, `finance.toasts.{refunded,approved,declined}` |
| All / Awaiting / Reported, Reply, Report, Delete reply, Menu, 5 toasts (Pass D) | `reviews/list.json` (C) → `reviews.summary.*`, `reviews.filters.*`, `reviews.card.*`, `reviews.awaiting.*`, `reviews.composer.*`, `reviews.reported.*`, `reviews.policy.*`, `reviews.dialogs.{reply,report,deleteReply}.*`, `reviews.menu.*`, `reviews.toasts.*` |
| Shared (lead, base `finance.json` / `reviews.json`) | exist: `title`, `tabs`, `actions`, `crumbs`, `empty`, `error`. Add: `error.retry`, `error.support` (or common), `finance.status.{week,line,invoice,payment,refund}.*`, `finance.method.*`, `finance.gateway.*`, `finance.channel.*` (reuse `SEND_CHANNELS`), `finance.cols.*` shared column heads, `finance.errors.*`; `reviews.aspects.*`, `reviews.reasons.*`, `reviews.reportStatus.*`, `reviews.errors.*` |

Toasts are `notify.success` / `notify.info` as drawn. Copy with names or numbers becomes ICU (`{patient}`, `{amount}`, `{method}`, `{channels}` joined with « · », `{date}`, `{h}`, `{n}`). Gendered AR («رسالة للمريضة», «لو اعترضت», «بلّغناها», «بلّغ المريضة», «على جواله») uses ICU `select` on the patient's `sex` (Wave 4 D14 pattern).


### 2.1 Pass A · Settlements, Settlement detail, States, Statement + Issue dialogs


What was read:
- get_design_context: detail Content AR 2007:3163 and EN 2011:12313; Settlements EN Content 2011:5215; Loading AR 2010:5975; Empty AR 2010:6598 and EN 2011:16107; Error AR 2010:6998 and EN 2011:16738; Dialog Statement AR 2010:4366 and EN 2011:17362; Dialog Issue AR 2010:5101 and EN 2011:17726; all 6 toasts.
- Screenshots only (viewed): Settlements AR 1440 (read by lead, so screenshot only), AR 768, EN 768; Detail AR 768 and EN 768 (layout differs from 1440, so the copy below comes from the 1440 context plus what the 768 screenshots show); Detail AR 1440 header (breadcrumb).
- EN Loading 2011:15326: from fin_meta.xml only (rate limit).
- **The Figma MCP rate limit was hit** during the final screenshot batch. Not saved: Loading AR/EN, Error AR/EN, EN Dialog Statement, EN Dialog Issue, AR+EN toast pdf, AR+EN toast issue. Their copy and structure are still covered by get_design_context; only the PNGs are missing.

---

### Shell / breadcrumb (from screenshots)

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.finance | المالية والتسويات | Finance & settlements |
| crumb.settlement (detail, current) | تسوية 26 جمادى الآخرة | Settlement 26 Jumada II |

- **Settlements tab**
  - Crumb is `Home › Finance & settlements`. The tab name is not in the crumb.
  - Sidebar: «المالية والتسويات» / Finance & settlements is active.
  - Counters: Bookings 4, Home care 3, Reviews 2, Notifications 5.
- **Detail at 1440**: 3 crumbs, `Home › Finance & settlements › Settlement 26 Jumada II`.
- **Detail at 768**: the middle crumb collapses to `…` (an ellipsis icon), giving `Home › … › Settlement 26 Jumada II` and «الرئيسية › … › تسوية 26 جمادى الآخرة».
- **No Back button** on the detail page. You get back to Settlements through the crumb only.

---

### Settlements tab (AR 1440 2003:54 [read by lead] / AR 768 2003:2775 / EN 1440 2011:5212 / EN 768 2011:6476)

**Layout**
- **Tabs row**
  - Segmented glass Tabs, in this order: Settlements (active) · Invoices · Payments & refunds · Statements & reports.
  - In AR the first tab is rightmost.
  - Page action: one **Primary** button "Download statement" (icon document-download) at the far end: left in AR, right in EN.
- **Stats**: 4 Stat Cards, equal height (EN "Held for upcoming sessions" wraps to 2 lines; the row stays equal).
  - Order: Paying today · Collecting this week · Held for upcoming sessions · Refunds, last 30 days.
  - AR runs right→left in the same order.
- **Info row**: 2 equal cards. **Bank account** card first, **How patients pay** card second. In AR the bank card is on the right.
- **Weekly settlements table** (full width)
  - Columns: Week (Hijri range + Gregorian caption) · Sessions · Sessions value · Nabdi 10% · Payment 2.5% · Refunds · Net · Status · row PDF icon button (Outline icon-sm, document-download).
  - The "Paying today" row is highlighted with a primary-soft/muted row background.
  - Footer: caption + **Outline sm** button "All settlements". The button is right in EN and left in AR.
- **768**
  - Rail sidebar (64, no counters).
  - Header: the search field is hidden.
  - Page action becomes an icon-only **round** primary button (document-download).
  - Tabs still show all 4 in one Segmented track.
  - Stats go 2×2: row 1 Paying today + Collecting, row 2 Held + Refunds. AR mirrors this.
  - Bank card and Collection card stack full width.
  - Table collapses to a list. Each row has:
    - Week (Label) / Gregorian range / `N sessions · value X`
    - Net amount + caption "Net"
    - Status badge
    - PDF icon button
  - The commission, fee and refunds columns are dropped at 768.

**DS components seen**
- Tabs / Tab Trigger (Segmented)
- Button: Primary default 36 with icon; Outline sm; icon-only Outline (row PDF); round icon at 768
- Stat Card ×4
- Badge Soft: Success (Verified / Active / Paid), Secondary (Allowed), Info (Collecting), Primary-soft purple (Paying today)
- Card; table rows

**Icons**
- Stats: Paying today `wallet-money`, Collecting `timer`/stopwatch, Held `lock`, Refunds `refresh`
- `document-download` (page action and row)

**Copy table** (EN from context; AR from screenshots)

| proposed key | AR | EN |
|---|---|---|
| tabs.settlements | التسويات | Settlements |
| tabs.invoices | الفواتير | Invoices |
| tabs.payments | المدفوعات والمرتجعات | Payments & refunds |
| tabs.statements | الكشوف والتقارير | Statements & reports |
| action.downloadStatement | حمّل كشف | Download statement |
| stat.payingToday.label | تنصرف اليوم | Paying today |
| stat.payingToday.value | 18,545.00 | 18,545.00 |
| stat.payingToday.sub | ر.س · أسبوع 26 جمادى الآخرة إلى 3 رجب | SAR · week of 26 Jumada II to 3 Rajab |
| stat.collecting.label | قيد التجميع هالأسبوع | Collecting this week |
| stat.collecting.value | 5,250.00 | 5,250.00 |
| stat.collecting.sub | ر.س · تنصرف الأحد 11 رجب | SAR · paid Sun 11 Rajab |
| stat.held.label | محجوز لجلسات جاية | Held for upcoming sessions |
| stat.held.value | 6,840.00 | 6,840.00 |
| stat.held.sub | ر.س · ينصرف بعد ما يأكد المريض برمزه | SAR · released once the patient confirms |
| stat.refunds.label | المرتجعات آخر 30 يوم | Refunds, last 30 days |
| stat.refunds.value | 1,230.00 | 1,230.00 |
| stat.refunds.sub | ر.س · طلب واحد ينتظر ردك | SAR · 1 request awaiting you |
| bank.title | الحساب البنكي | Bank account |
| bank.verified | موثّق | Verified |
| bank.bank | البنك | Bank |
| bank.bankValue | مصرف الراجحي | Al Rajhi Bank |
| bank.iban | الآيبان | IBAN |
| bank.ibanValue | SA•• •••• •••• •••• 4417 | SA•• •••• •••• •••• 4417 |
| bank.accountName | باسم | Account name |
| bank.accountNameValue | شركة طيبة الطبية | Taiba Medical Co. |
| bank.note | تغيّره من بيانات المنشأة › الحساب البنكي والتحصيل، ونتحقق منه قبل أول تحويل. | Change it in Settings › Bank & collection; we verify it before the first transfer. |
| collect.title | طرق التحصيل | How patients pay |
| collect.myfatoorah | ماي فاتورة | MyFatoorah |
| collect.myfatoorah.sub | مدى · بطاقات · Apple Pay | mada · cards · Apple Pay |
| collect.tamara | تمارا | Tamara |
| collect.tamara.sub | قسّمها على 4 بدون فوايد | Split in 4, interest-free |
| collect.cash | نقدي بالعيادة | Cash at clinic |
| collect.cash.sub | عمولته تنضاف لفاتورة نبضي الشهرية | Its commission goes on the monthly Nabdi invoice |
| collect.active | مفعّل | Active |
| collect.allowed | مسموح | Allowed |
| table.title | التسويات الأسبوعية | Weekly settlements |
| table.note | المبالغ بالريال شاملة الضريبة | Amounts in SAR incl. VAT |
| col.week | الأسبوع | Week |
| col.sessions | الجلسات | Sessions |
| col.value | قيمة الجلسات | Sessions value |
| col.comm | عمولة نبضي 10% | Nabdi 10% |
| col.fees | رسوم الدفع 2.5% | Payment 2.5% |
| col.refunds | المرتجعات | Refunds |
| col.net | الصافي | Net |
| col.status | الحالة | Status |
| status.collecting | قيد التجميع | Collecting |
| status.payingToday | تنصرف اليوم | Paying today |
| status.paid | انصرفت | Paid |
| foot.showing | يعرض آخر 6 أسابيع | Showing the last 6 weeks |
| foot.all | كل التسويات | All settlements |
| row768.meta | 38 جلسة · قيمتها 6,000.00 | 38 sessions · value 6,000.00 |
| row768.netCaption | الصافي | Net |
| rangeConnector | 4 إلى 10 رجب | 4 to 10 Rajab |

**Data seen** (all SAR)

| id | Week (Hijri) | Gregorian | Sessions | Value | Nabdi 10% | Pay 2.5% | Refunds | Net | Status (tone) |
|---|---|---|---|---|---|---|---|---|---|
| w1 | 4–10 Rajab | 13–19 Dec 2026 | 38 | 6,000.00 | −600.00 | −150.00 | — | 5,250.00 | Collecting (Info) |
| w0 | 26 Jumada II–3 Rajab | 6–12 Dec 2026 | 146 | 21,560.00 | −2,156.00 | −539.00 | −320.00 | 18,545.00 | Paying today (Primary soft) |
| wm1 | 19–25 Jumada II | 29 Nov–5 Dec 2026 | 131 | 19,840.00 | −1,984.00 | −496.00 | — | 17,360.00 | Paid (Success) |
| wm2 | 12–18 Jumada II | 22–28 Nov 2026 | 124 | 18,200.00 | −1,820.00 | −455.00 | −410.00 | 15,515.00 | Paid |
| wm3 | 5–11 Jumada II | 15–21 Nov 2026 | 118 | 17,320.00 | −1,732.00 | −433.00 | −500.00 | 14,655.00 | Paid |
| wm4 | 28 Jumada I–4 Jumada II | 8–14 Nov 2026 | 109 | 16,480.00 | −1,648.00 | −412.00 | — | 14,420.00 | Paid |

- Arithmetic checks
  - Every row's net is correct.
  - The 10% and 2.5% columns are exactly 10% and 2.5% of the sessions value.
  - Refunds last 30 days: 320 + 410 + 500 = **1,230.00** ✓ (window 13 Nov–13 Dec).
- Calendar checks
  - Week edges are consistent with Jumada II 1448 = 29 days and Jumada I = 30 days (1 Jumada II = 11 Nov).
  - 4 Rajab = Sun 13 Dec ✓. 11 Rajab = Sun 20 Dec ✓.

**Behaviour / rules visible**
- Settlement week runs Sun→Sat (Hijri label). It closes Sat 11:59 PM and is paid on Sunday.
- The current week shows status Collecting. Last week shows Paying today. Older weeks show Paid.
- Clicking a row probably opens the settlement detail (prototype). The row PDF icon downloads that week's PDF (see the pdf toast).
- "Held for upcoming sessions" money is released only once the patient confirms with their code.
- Cash commission is billed on the monthly Nabdi invoice and is not deducted from settlements.
- Bank account is changed in Settings › Bank & collection and verified before the first transfer.

**Defects / inconsistencies**
- AR «يأكد» (stat sub and empty state) is colloquial spelling. It is consistent with «مأكدة» elsewhere, but see the typo note under Detail.
- Badge "Paying today" has no explicit variant in the EN context but renders purple (Primary soft). Confirm the tone.
- 768: the round icon-only page action has no visible label. It needs an aria-label/tooltip.
- 768 drops the Refunds column, so refunds are not visible per week on tablet.

---

### Settlement detail (AR 1440 2007:2914 / AR 768 2007:3697 / EN 1440 2011:12310 / EN 768 2011:13225)

**Layout (1440)**
- **Tabs row**: no tabs on this page, only **Page actions** at the far end:
  - **Outline** "Report an issue" (icon message-question)
  - **Primary** "Download PDF" (icon document-download)
  - AR order, left→right: [عندي ملاحظة][حمّل PDF], so the primary is rightmost ✓. EN: [Report an issue][Download PDF], primary last ✓.
- **Stats**: 4 Stat Cards, in this order: Sessions value · Commission and fees · Refunds · Your net. AR mirrors it (Sessions value rightmost).
- **Body**: 2 columns, gap 16.
  - **Main** (flex-1): "Sessions in this settlement" table card.
  - **Side** (360 fixed): "How your net is worked out" card, then the "Transfer" card. The Transfer card grows to match the main column height.
  - EN: main left, side right. AR: side on the LEFT, main on the right.
- **Table**
  - Columns: Patient and service (flex) · Value (80) · Nabdi (70) · Payment (60) · Net (80) · Status (120).
  - Each row is an `<a>`, so it is clickable.
  - Footer: "Showing 8 of 146 sessions" + Pagination. The Pagination is on the right in EN and on the left in AR.
- **768**
  - Rail sidebar. Crumb is collapsed with `…`.
  - **Only an icon-only round primary (PDF) button. "Report an issue" is DROPPED at 768.**
  - Stats go 2×2: Sessions value + Commission, then Refunds + Your net.
  - Net breakdown card and Transfer card are stacked full width, then the sessions list.
  - Each list row has:
    - Patient name / service (with "· home") / `date · value X`
    - Net + caption "Net"
    - Status badge
  - The per-line Nabdi and Payment columns are dropped at 768. Pagination stays full (Previous 1 2 3 … 10 Next).

**DS components seen**
- Button: Default 36 + Outline 36, both with icon; round icon-only at 768
- Stat Card ×4
- Badge Soft: Success «مأكدة بالرمز»/Code confirmed; Warning «استرداد جزئي»/Partly refunded; Secondary «مستردة»/Refunded; Info «قيد التحويل»/Transferring
- Pagination (Outline prev/next, active page primary-soft + primary border)
- Separator; money rows; timeline dots (10 px): success ×2, primary (current), muted (pending)

**Icons**
- Stats: `receipt-2` (Sessions value), `percentage-square` (Commission and fees), `refresh` (Refunds), `wallet-money` (Your net)
- Buttons: `message-question` (Report an issue), `document-download` (Download PDF)
- Pagination: `arrow-left-2` / `arrow-right-2`, plus `more` for the ellipsis

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| detail.reportIssue | عندي ملاحظة | Report an issue |
| detail.downloadPdf | حمّل PDF | Download PDF |
| stat.value.label | قيمة الجلسات | Sessions value |
| stat.value.value | 21,560.00 | 21,560.00 |
| stat.value.sub | ر.س · 146 جلسة مأكدة | SAR · 146 confirmed sessions |
| stat.commFees.label | العمولة والرسوم | Commission and fees |
| stat.commFees.value | 2,695.00 | 2,695.00 |
| stat.commFees.sub | ر.س · نبضي 10% ورسوم الدفع 2.5% | SAR · Nabdi 10% and payment 2.5% |
| stat.refunds.label | المرتجعات | Refunds |
| stat.refunds.value | 320.00 | 320.00 |
| stat.refunds.sub | ر.س · طلبين | SAR · 2 requests |
| stat.net.label | الصافي لك | Your net |
| stat.net.value | 18,545.00 | 18,545.00 |
| stat.net.sub | ر.س · ينصرف اليوم | SAR · paid today |
| lines.title | الجلسات بالتسوية | Sessions in this settlement |
| lines.note | بالريال شاملة الضريبة | SAR incl. VAT |
| lines.col.patient | المريض والخدمة | Patient and service |
| lines.col.value | القيمة | Value |
| lines.col.comm | نبضي | Nabdi |
| lines.col.fees | الدفع | Payment |
| lines.col.net | الصافي | Net |
| lines.col.status | الحالة | Status |
| lines.status.codeConfirmed | مأكدة بالرمز | Code confirmed |
| lines.status.partlyRefunded | استرداد جزئي | Partly refunded |
| lines.status.refunded | مستردة | Refunded |
| lines.showing | يعرض 8 من 146 جلسة | Showing 8 of 146 sessions |
| pager.prev | السابق | Previous |
| pager.next | التالي | Next |
| lines768.meta | 3 رجب · قيمتها 180.00 | 3 Rajab · value 180.00 |
| breakdown.title | حساب الصافي | How your net is worked out |
| breakdown.value | قيمة الجلسات · ‎21,560.00 ر.س | Sessions value · SAR 21,560.00 |
| breakdown.comm | عمولة نبضي 10% · ‎−2,156.00 ر.س | Nabdi 10% · −SAR 2,156.00 |
| breakdown.fees | رسوم الدفع 2.5% · ‎−539.00 ر.س | Payment 2.5% · −SAR 539.00 |
| breakdown.refunds | المرتجعات · ‎−320.00 ر.س | Refunds · −SAR 320.00 |
| breakdown.net | الصافي لك · ‎18,545.00 ر.س | Your net · SAR 18,545.00 |
| breakdown.cashNote | عمولة الدفع النقدي (1,265.00) ما تنخصم هنا، تجيك بفاتورة نبضي الشهرية. | Cash-payment commission (1,265.00) isn’t deducted here; it comes on the monthly Nabdi invoice. |
| transfer.title | التحويل | Transfer |
| transfer.badge | قيد التحويل | Transferring |
| transfer.step1 | انقفلت التسوية | Settlement closed |
| transfer.step1.when | السبت 3 رجب · 11:59 م | Sat 3 Rajab · 11:59 PM |
| transfer.step2 | راجعها نبضي | Checked by Nabdi |
| transfer.step2.when | الأحد 4 رجب · 6:00 ص | Sun 4 Rajab · 6:00 AM |
| transfer.step3 | انرسلت للبنك | Sent to the bank |
| transfer.step3.when | الأحد 4 رجب · 9:00 ص · TRF-1448-0704-7731 | Sun 4 Rajab · 9:00 AM · TRF-1448-0704-7731 |
| transfer.step4 | توصل حسابك | Reaches your account |
| transfer.step4.when | خلال يوم عمل | Within 1 working day |
| transfer.bank | مصرف الراجحي | Al Rajhi Bank |
| transfer.iban | SA•• •••• •••• •••• 4417 | SA•• •••• •••• •••• 4417 |

**Data seen**: 8 per-session lines drawn, page 2 active of a pager showing 1 2 3 … 10.

| # | Patient AR / EN | Date (Hijri only) | Service AR / EN (channel) | Value | Nabdi | Payment | Net | Status (tone) |
|---|---|---|---|---|---|---|---|---|
| 1 | عبدالرحمن العتيبي / Abdulrahman Al-Otaibi | 3 Rajab | جلسة علاج طبيعي · منزلي / Physio session · home | 180.00 | −18.00 | −4.50 | 157.50 | Code confirmed (Success) |
| 2 | محمد القحطاني / Mohammed Al-Qahtani | 3 Rajab | علاج طبيعي للركبة · جلسة 1 / Knee physio · session 1 | 180.00 | −18.00 | −4.50 | 157.50 | Code confirmed |
| 3 | فهد السالمي / Fahd Al-Salmi | 3 Rajab | تنظيف أسنان / Teeth cleaning | 350.00 | −35.00 | −8.75 | 306.25 | Partly refunded (Warning) |
| 4 | ليلى الحربي / Layla Al-Harbi | 2 Rajab | رنين مغناطيسي للركبة / Knee MRI | 850.00 | −85.00 | −21.25 | 743.75 | Code confirmed |
| 5 | ريم العنزي / Reem Al-Anazi | 2 Rajab | كشف أطفال / Paediatrics consultation | 200.00 | −20.00 | −5.00 | 175.00 | Refunded (Secondary) |
| 6 | هيا المطيري / Haya Al-Mutairi | 1 Rajab | زيارة تمريض منزلية / Home nursing visit | 220.00 | −22.00 | −5.50 | 192.50 | Code confirmed |
| 7 | خالد البقمي / Khalid Al-Baqami | 1 Rajab | جلسة علاج طبيعي · منزلي / Physio session · home | 180.00 | −18.00 | −4.50 | 157.50 | Code confirmed |
| 8 | سلمى الشهري / Salma Al-Shehri | 28 Jumada II | غيار جرح · منزلي / Wound dressing · home | 160.00 | −16.00 | −4.00 | 140.00 | Code confirmed |

- **Per-line arithmetic**
  - All 8 lines are correct: value − 10% − 2.5% = net.
  - The drawn 8 lines sum to value 2,320.00 − 232.00 − 58.00 = 2,030.00.
  - These are a page slice, so they are not expected to equal the totals.
- **Totals**
  - 21,560.00 − 2,156.00 − 539.00 − 320.00 = **18,545.00** ✓
  - 2,156 + 539 = 2,695 ✓ (stat)
  - 10% and 2.5% of 21,560 are exact ✓
  - Refunds 320 = 2 requests: plausibly Reem's full 200 + Fahd's partial 120 (implied, not drawn).
- **Fields the lead asked for that are NOT drawn**
  - Channel (only a "· منزلي/home" suffix on home-care lines; no Online/Walk-in/Nabdi channel)
  - Payment method (none)
  - Gregorian date (none; Hijri day only, no time)
  - Held/due status (statuses are Code confirmed / Partly refunded / Refunded only)
- **Transfer**: TRF id `TRF-1448-0704-7731`. Bank is Al Rajhi Bank, IBAN masked …4417. The detail does not repeat the account name.

**Behaviour / rules visible**
- Rows are links, probably opening the booking/session.
- Report an issue opens the Issue dialog. Download PDF downloads the file and shows the pdf toast.
- Timeline state: 2 done (green), current = Sent to the bank (primary), pending = Reaches your account (muted, muted text).
- Refunds are deducted at settlement level at full refund value. The per-line Net shows pre-refund amounts.

**Defects / inconsistencies**
1. **Pagination math**
   - 146 sessions at 8 per page = 19 pages, but the pager's last page is **10**.
   - The caption says "Showing 8 of 146" while page **2** is active. A page-2 view should read something like "9–16 of 146".
2. **EN "Previous" chevron points right** (arrow-right-2) at 1440 and 768. Both arrows point right; Previous should point left (outward). AR is correct (السابق › points right, التالي ‹ points left).
3. **768 drops "Report an issue"**. Only the PDF icon remains, so the issue flow is unreachable on tablet.
4. **AR typo «مأكدة» → «مؤكدة»**. It appears in «مأكدة بالرمز» ×6, «146 جلسة مأكدة», and the Issue dialog textarea. The same root shows in «يأكد» (Settlements stat, Empty state).
5. **Refunded line still nets**
   - Reem «مستردة»/Refunded shows Net 175.00 and the commission 20.00 + fee 5.00 is still taken.
   - The refund is then subtracted again at gross (if 200) in the 320 total.
   - Rule to confirm: are Nabdi commission and fee reversed on refunds? As drawn, the provider pays commission on refunded money.
   - "146 confirmed sessions" also includes the refunded one.
6. **Cash commission vs totals**
   - The note says the cash commission (1,265.00, i.e. 10% of 12,650 cash value) is billed separately.
   - But the 10% and 2.5% here are computed on the full 21,560.
   - If cash sessions are inside the 146/21,560, the provider is charged commission twice and a 2.5% card fee on cash. If they are outside, the 146/21,560 counts don't include them.
   - Needs a rule.
7. "Your net · paid today" / «ينصرف اليوم» conflicts with the Transfer card ("Transferring", "Reaches your account within 1 working day"). Better: "sent today".
8. EN name "Khalid **Al-Baqami**" vs Home-care map (Wave 4) "Khalid **Al-Buqami**" for the same «خالد البقمي». Pick one.
9. EN header at 768 detail is clipped: the account avatar is cut off at the right edge.
10. Status column labels don't map to held/due. There is no "held" concept per line even though the Settlements tab has a "Held for upcoming sessions" stat.

---

### States (Loading AR 2010:5726 / EN 2011:15323; Empty AR 2010:6349 / EN 2011:16104; Error AR 2010:6749 / EN 2011:16735)

**All three states show the Settlements tab** (Tab 1 active) with the "Download statement" primary page action. Crumb is `Home › Finance & settlements`.

**Loading**
- DS Skeleton (bg-muted):
  - 4 stat skeleton cards (3 bars: 120×14, 100×28, 180×12)
  - 2 info cards (4 bars)
  - table card with a header bar row + 5 rows (6 bars: 5 fixed + 1 flex)
- No text beyond the tabs and the button.
- **Defect**: the stat skeleton bars are aligned the wrong way in both languages. AR bars are at x=21 (left-aligned), EN bars are right-aligned (x=127/147/67). They should follow the text start (AR right, EN left). The info-card and table skeletons are correct.
- The Download button stays enabled while loading. Confirm whether it should be disabled.

**Empty** (shadcn Empty in a card, 64 py)
- Icon `empty-wallet` in a primary-soft circle, then title, body and one Primary action.
- Stats, info cards and table are all hidden. Only the Tabs row and Empty card remain.

| key | AR | EN |
|---|---|---|
| empty.title | لسا ما عندك تسويات | No settlements yet |
| empty.body | أول ما يأكد مريض جلسته برمزه، مبلغها يدخل تسوية الأسبوع وينصرف لحسابك يوم الأحد. | Once a patient confirms a session with their code, it joins the week’s settlement and is paid to your account on Sunday. |
| empty.action | شوف الفواتير | View invoices |

- Questionable: with no settlements, the Download statement button is still shown, and the Empty action sends the user to Invoices.

**Error** (card, 64 py)
- Icon `danger` in a 56 destructive-soft circle, then title, body and 2 buttons: Outline "Contact support" (`headphone`) + Primary "Try again" (`refresh`).

| key | AR | EN |
|---|---|---|
| error.title | ما قدرنا نجيب تسوياتك | We couldn’t load your settlements |
| error.body | صار خلل بالاتصال، وتحويلاتك ما تتأثر. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. | A connection problem; your transfers aren’t affected. Try again, and if it keeps happening, contact support. |
| error.retry | جرّب مرة ثانية | Try again |
| error.support | كلّم الدعم | Contact support |

- AR order [كلّم الدعم][جرّب مرة ثانية]: primary rightmost ✓.
- **EN order [Try again][Contact support]: primary is FIRST, which breaks the "EN primary last" rule.**

---

### Dialog · Statement (AR 2010:4366 / EN 2011:17362) — 512×572 AR, 512×534 EN

- **Structure**
  - Header: title + description + Close icon button (nabdi-x, 32). Close is at the far left in AR and the far right in EN.
  - Body:
    - Select "Statement type"
    - Field pair From/To: **Date Field** with `calendar-1`, Hijri. AR has «من» on the right and «إلى» on the left.
    - Select "Branch"
    - Format: RadioGroup in Choice Rows, PDF selected and Excel. The radio is on the right in AR.
  - Footer: Outline Cancel + Primary Download. AR [إلغاء][حمّل], primary rightmost ✓. EN right-aligned [Cancel][Download], primary last ✓.

| key | AR | EN |
|---|---|---|
| stmt.title | حمّل كشف | Download statement |
| stmt.desc | اختر نوع الكشف والفترة | Choose the statement type and period |
| stmt.type | نوع الكشف | Statement type |
| stmt.typeValue | كشف الحساب الشهري | Monthly account statement |
| stmt.from | من | From date |
| stmt.fromValue | 1 جمادى الآخرة 1448 | 1 Jumada II 1448 |
| stmt.to | إلى | To date |
| stmt.toValue | 29 جمادى الآخرة 1448 | 29 Jumada II 1448 |
| stmt.branch | الفرع | Branch |
| stmt.branchValue | كل الفروع | All branches |
| stmt.format | الصيغة | Format |
| stmt.pdf / sub | PDF / للطباعة والأرشيف | PDF / For printing and records |
| stmt.excel / sub | Excel / للمحاسب | Excel / For your accountant |
| stmt.cancel | إلغاء | Cancel |
| stmt.submit | حمّل | Download |

- **Notes**
  - The period 1–29 Jumada II matches a 29-day month ✓.
  - The Date Field shows the long Hijri name, not the dd/mm/yyyy the DS description says. Minor.
  - AR labels «من/إلى» are shorter than EN "From date/To date". OK.
  - The other Statement type options are not drawn.

### Dialog · Issue (AR 2010:5101 / EN 2011:17726) — 512×484 AR, 512×462 EN

- **Structure**
  - Header: title + description, which includes the week range and net. Close button.
  - Body:
    - Select "What’s the issue?"
    - Textarea "Details" (filled)
    - Info **Alert** (info-soft, `info-circle`)
  - Footer: Outline Cancel + Primary Send. Order is the same as the Statement dialog ✓.

| key | AR | EN |
|---|---|---|
| issue.title | عندي ملاحظة على التسوية | Report an issue with this settlement |
| issue.desc | أسبوع 26 جمادى الآخرة إلى 3 رجب · ‎18,545.00 ر.س | Week of 26 Jumada II to 3 Rajab · SAR 18,545.00 |
| issue.type | وش الملاحظة؟ | What’s the issue? |
| issue.typeValue | جلسة ناقصة من التسوية | A session is missing |
| issue.details | التفاصيل | Details |
| issue.detailsValue | جلسة سلمى الشهري يوم 2 رجب مأكدة بالرمز وما طلعت بالكشف. | Salma Al-Shehri’s session on 2 Rajab was code-confirmed but isn’t in the statement. |
| issue.note | نرد خلال يوم عمل، والتحويل ما يتأخر. لو طلع لك فرق، ينضاف للتسوية الجاية. | We reply within 1 working day and the transfer isn’t held. Any difference is added to the next settlement. |
| issue.cancel | إلغاء | Cancel |
| issue.send | أرسل | Send |

- **Notes**
  - AR "جلسة ناقصة من التسوية" vs EN "A session is missing": same meaning ✓.
  - AR typo «مأكدة» again.
  - Salma's drawn line in this settlement is dated 28 Jumada II, so the "2 Rajab" example is a different session. That is consistent with "missing", but it may confuse.
  - Other issue-type options are not drawn.

### Toasts (360 wide; Sonner, bottom-end desktop; icon at the start: right in AR, left in EN)

| toast | AR id / EN id | tone | title AR / EN | body AR / EN |
|---|---|---|---|---|
| statement | 2010:5584 / 2011:17846 | Info (info-circle) | نجهّز الكشف / Preparing your statement | ينزل خلال ثواني، ونرسل لك نسخة بالإشعارات / It downloads in seconds; a copy goes to notifications |
| pdf | 2010:5612 / 2011:17873 | Success (tick-circle) | نزل الملف / File downloaded | PDF · تسوية 26 جمادى الآخرة / PDF · Settlement 26 Jumada II |
| issue | 2010:5722 / 2011:17964 | Success (tick-circle) | وصلت ملاحظتك / Issue received | نرد خلال يوم عمل / We’ll reply within 1 working day |

- No formal «تم» anywhere ✓. No gold ✓. No ghost buttons ✓ (all secondary actions are Outline).
- Not read: there is also a "Toast · refunded" frame (AR 2010:5634 / EN 2011:17900). It was not assigned to this pass.

---

### Screenshots saved (C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map5\figma\)
- settlements-ar-1440.png, settlements-ar-768.png, settlements-en-1440.png, settlements-en-768.png
- settlement-detail-ar-1440.png, settlement-detail-ar-768.png, settlement-detail-en-1440.png, settlement-detail-en-768.png
- states-empty-ar.png, states-empty-en.png
- overlay-dialog-statement-ar.png, overlay-dialog-issue-ar.png, overlay-toast-statement-ar.png, overlay-toast-statement-en.png
- MISSING (Figma MCP rate limit): states-loading-ar/en, states-error-ar/en, overlay-dialog-statement-en, overlay-dialog-issue-en, overlay-toast-pdf-ar/en, overlay-toast-issue-ar/en

### 2.2 Pass B · Invoices, Invoice detail, Send invoice, Invoice row menu


Read with get_design_context:
- Invoices tab: AR Content 2004:1296, AR 768 Content 2004:2549, EN Content 2011:7353, EN 768 Content 2011:8417
- Invoice detail: AR Content 2008:3786, AR 768 Content 2008:4406, EN Content 2011:13959, EN 768 Content 2011:14714
- AR 1440 detail Header 2008:3751 (for the breadcrumb)
- Overlays: 2010:4944, 2011:17627, 2010:5430, 2011:17779, 2010:5700, 2011:17948

All 768 frames were read from code, not only from screenshots. The EN 1440 breadcrumb and the sidebar come from screenshots. File C is `WgW8TmYfbGcn6XhGnMy2Ux`, page Finance 2002:2.

---

### Invoices tab (AR 1440 2004:1047 / AR 768 2004:2340 / EN 1440 2011:7350 / EN 768 2011:8414)

**Layout**
- **Shell**
  - Breadcrumb: AR `الرئيسية › المالية والتسويات`, EN `Home › Finance & settlements`. The tab name is not part of the crumb.
  - Sidebar: active item is Finance & settlements / «المالية والتسويات». It has no counter. The other counters are Bookings 4, Home care 3, Reviews 2, Notifications 5.
  - At 768: the header search is hidden and the sidebar becomes a 64-px icon rail with no counters.
- **Content padding**: 32 at 1440, 24 at 768. Sections are stacked with a 24 gap.
- **Tabs row** (justify-between)
  - Tabs: DS Tabs, Segmented. Order is Settlements · Invoices (active, white pill) · Payments & refunds · Statements & reports. In AR the first tab is on the right.
  - Page action: one **Primary** Button (36 high, icon `document-download`) labelled «حمّل كشف» / "Download statement". It is on the left in AR and on the right in EN.
  - At 768 the page action becomes a **36×36 round (radius-full) icon-only primary** button with `document-download`.
- **ZATCA note**
  - Full-width DS **Alert**, Info tone (blue soft fill, blue border, `info-circle` icon), one line of text.
  - 50 high in AR, 46 in EN.
- **Filters row**, 36 high, gap 16.
  - AR (right→left): Search Input (flex), Select `آخر 7 أيام`, Select `كل الحالات`, Select `كل طرق الدفع`.
  - EN (left→right): Search Input, Last 7 days, All statuses, All methods. This is a proper mirror.
  - **At 768 the method Select is dropped**: Search, date range and status stay.
- **Table**: a card with a muted head row and a footer.
  - Fixed column widths at 1440 are: id 130 · patient flex · date 130 · amount 110 · payment 110 · status 130 · sent 120 · actions 84. The patient column is the only flexible one.
  - AR order (right→left): Invoice no. · Patient · Date · Amount (SAR) · Payment · Status · Sent to patient · actions. EN is the same order, left→right.
  - Each row is an `<a>` link to the invoice detail.
  - Row cells:
    - id: Inter Medium, primary color
    - patient: name (Label sm) + caption (service · setting)
    - date: `D Rajab · time`
    - amount: Inter, `0.00` with no currency (the currency is in the header)
    - payment: Outline Badge
    - status: Soft Badge
    - sent: Body sm. Muted when the value is "Not sent".
    - actions: 2 icon buttons, Outline 32 sq. These are Send (`send-2`) and More (`more` ⋯). In AR ⋯ is leftmost and send is to its right. In EN send comes first, then ⋯.
  - Footer: count text `Showing 10 of 486 invoices`, and a DS Pagination: Previous · 1 · **2 (active)** · 3 · … · 10 · Next.
    - AR: the count is on the left, the pager on the right, and the pager reads «السابق» (right) … «التالي» (left).
    - EN: the count is on the left, the pager on the right.
- **768 table**
  - No table head.
  - Each row has 4 cells:
    - patient block (282 wide): name / `service · D Rajab · time` / invoice id in primary
    - amount block (100): amount, with the method as **plain muted caption text** (not a badge)
    - status badge (120)
    - actions (84)
  - **Date, payment badge and "Sent to patient" columns are dropped.** The date is merged into the caption. The sent channels are not shown anywhere at 768.
  - Rows are 93 high in AR and 85 in EN (101 for the 02415 row in EN because it wraps).
  - The full pager is kept, not the compact one.

**DS components seen**
- Tabs / Tab Trigger (Segmented)
- Button: Primary 36 with icon; icon-only round 36 at 768
- Alert (Info)
- Select ×3
- Input (search)
- Table rows (custom frames)
- Badge Soft: Success, Warning, Secondary
- Badge Outline
- Icon Button: Outline, send-2 and more
- Pagination (Default: Outline Prev/Next, active page = primary-soft fill + primary border)
- Portal Header, Sidebar

**Icons**
- `document-download` (statement)
- `info-circle` (ZATCA note)
- `arrow-down-2` (Select chevrons)
- `search-normal-1`
- `send-2`, `more` (row actions)
- `arrow-left-2` / `arrow-right-2` (pager, pointing outward)

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.finance | المالية والتسويات | Finance & settlements |
| tabs.settlements | التسويات | Settlements |
| tabs.invoices | الفواتير | Invoices |
| tabs.payments | المدفوعات والمرتجعات | Payments & refunds |
| tabs.statements | الكشوف والتقارير | Statements & reports |
| action.downloadStatement | حمّل كشف | Download statement |
| invoices.zatcaNote | الفاتورة تطلع تلقائي مع كل دفعة، وهي فاتورة ضريبية مبسطة حسب متطلبات هيئة الزكاة والضريبة. | An invoice is issued automatically with every payment, as a ZATCA simplified tax invoice. |
| invoices.searchPh | دوّر برقم الفاتورة أو اسم المريض | Search by invoice number or patient |
| invoices.filter.range | آخر 7 أيام | Last 7 days |
| invoices.filter.status | كل الحالات | All statuses |
| invoices.filter.method | كل طرق الدفع | All methods |
| invoices.col.id | رقم الفاتورة | Invoice no. |
| invoices.col.patient | المريض | Patient |
| invoices.col.date | التاريخ | Date |
| invoices.col.amount | المبلغ (ر.س) | Amount (SAR) |
| invoices.col.method | الدفع | Payment |
| invoices.col.status | الحالة | Status |
| invoices.col.sent | انرسلت للمريض | Sent to patient |
| status.paid | مدفوعة | Paid |
| status.partlyRefunded | مستردة جزئيًا | Partly refunded |
| status.refunded | مستردة | Refunded |
| method.mada | مدى | mada |
| method.applePay | Apple Pay | Apple Pay |
| method.tamara | تمارا | Tamara |
| method.cash | نقدي | Cash |
| method.card | بطاقة | Card |
| channel.sms | رسالة نصية | SMS |
| channel.whatsapp | واتساب | WhatsApp |
| channel.app | تطبيق نبضي | Nabdi app |
| channel.email | بريد | Email |
| sent.none | ما انرسلت | Not sent |
| sent.joiner | ` · ` | ` · ` |
| pager.count | يعرض 10 من 486 فاتورة | Showing 10 of 486 invoices |
| pager.prev | السابق | Previous |
| pager.next | التالي | Next |
| a11y.rowSend / a11y.rowMore | (icon only, no label drawn) | (icon only) |

**Data seen.** These are 10 rows, in the order drawn, newest first. Dates are 1448H. "4 Rajab" = today = 13 Dec 2026.

| # | id | patient AR / EN | caption AR / EN | date | amount | method | status (tone) | sent AR / EN |
|---|---|---|---|---|---|---|---|---|
| 1 | INV-1448-02417 | نورة الخالدي / Noura Al-Khalidi | سحب عينة دم · منزلي / Blood sample · home | 4 Rajab · 10:00 AM | 150.00 | mada | Paid (Success) | رسالة نصية · واتساب / SMS · WhatsApp |
| 2 | INV-1448-02416 | عبدالرحمن العتيبي / Abdulrahman Al-Otaibi | جلسة علاج طبيعي · منزلي / Physio session · home | 4 Rajab · 9:30 AM | 180.00 | Apple Pay | Paid | تطبيق نبضي / Nabdi app |
| 3 | INV-1448-02415 | محمد القحطاني / Mohammed Al-Qahtani | خطة علاج الركبة · 3 خدمات / Knee treatment plan · 3 services | 3 Rajab · 4:12 PM | 2,590.00 | Tamara | Paid | تطبيق نبضي / Nabdi app |
| 4 | INV-1448-02414 | سارة الدوسري / Sarah Al-Dosari | كشف جلدية / Dermatology consultation | 3 Rajab · 11:20 AM | 250.00 | Cash | Paid | ما انرسلت / Not sent |
| 5 | INV-1448-02413 | فهد السالمي / Fahd Al-Salmi | تنظيف أسنان / Teeth cleaning | 3 Rajab · 10:00 AM | 350.00 | Card | Partly refunded (Warning) | رسالة نصية / SMS |
| 6 | INV-1448-02412 | ريم العنزي / Reem Al-Anazi | كشف أطفال / Paediatrics consultation | 2 Rajab · 6:40 PM | 200.00 | mada | Refunded (Secondary) | واتساب / WhatsApp |
| 7 | INV-1448-02411 | ليلى الحربي / Layla Al-Harbi | رنين مغناطيسي للركبة / Knee MRI | 2 Rajab · 1:15 PM | 850.00 | Apple Pay | Paid | تطبيق نبضي · بريد / Nabdi app · Email |
| 8 | INV-1448-02410 | سعود الشمري / Saud Al-Shammari | سحب عينة دم · منزلي / Blood sample · home | 2 Rajab · 5:30 PM | 150.00 | mada | Refunded (Secondary) | رسالة نصية / SMS |
| 9 | INV-1448-02409 | خالد البقمي / **Khalid Al-Baqami** | جلسة علاج طبيعي · منزلي / Physio session · home | 1 Rajab · 12:00 PM | 180.00 | Tamara | Paid | تطبيق نبضي / Nabdi app |
| 10 | INV-1448-02408 | هيا المطيري / Haya Al-Mutairi | زيارة تمريض منزلية / Home nursing visit | 1 Rajab · 11:00 AM | 220.00 | mada | Paid | رسالة نصية · واتساب / SMS · WhatsApp |

- The rows show no booking or case id. Only invoice 02415 links to case NB-C-2207, and only on the detail page.
- Sum of the 10 drawn amounts: 5,120.00 (not shown anywhere).

**Behaviour / rules visible**
- **Row and send actions**
  - A row click (`<a>`) opens the invoice detail. The prototype target is the 02415 detail.
  - Row send icon opens the "Send invoice" dialog.
  - Row ⋯ opens the "Invoice row" menu: Open invoice / Send to patient / Download PDF / Refund.
- **Page action**: "Download statement" is a page-level action. It is likely tied to the Statements tab export.
- **Statuses**: Paid / Partly refunded / Refunded. No Pending or Failed states are drawn.
- **Sent column**: the value is the list of channels already used, joined by ` · `, or "Not sent" (muted). Email appears only on 02411, so some patients have an email on file.
- **Filters**: payment method (All methods), status (All statuses), date range (Select, preset "Last 7 days"; this is a Select, not a Date field), and a text search on invoice no. or patient name.
- **Pagination**: page size 10, total 486.

**Defects / inconsistencies**
1. **The pager does not add up.**
   - It shows page **2 active**, yet the rows are the 10 newest (02417…02408) and the count reads "Showing 10 of 486".
   - The last page is drawn as **10**, but 486 / 10 = **49 pages**.
   - In code, use page 1 and compute the last page.
2. **Invoice numbers are not in time order on 2 Rajab.**
   - 02410 is stamped 5:30 PM. That is later than 02411 (1:15 PM) and earlier than 02412 (6:40 PM).
   - Sequential invoice numbers (ZATCA) should follow issue time. Fix: make 02410 earlier than 1:15 PM (e.g. 12:30 PM), or re-order.
3. **The EN name spelling conflicts with Wave 4.**
   - Here it is "Khalid Al-**Baqami**". The Wave 4 Home care map uses "Khalid Al-**Buqami**" for the same «خالد البقمي».
   - Pick one; Buqami matches the earlier screens.
4. **Refund rows show the original amount only.**
   - 02413 is "Partly refunded" at 350.00 with no refunded amount.
   - 02412 and 02410 show 200.00 and 150.00 as "Refunded".
   - No credit note is shown and no net amount. ZATCA would need a credit note (an `INV`-type document for the refund). Nothing in the design shows a credit-note type.
5. **At 768 the "Sent to patient" info is dropped entirely.** The method also changes from a badge to plain text. This may be acceptable, but note it.
6. **Pager vs DS note.** Pagination says "Compact (below md)". The 768 frames use the full pager, which is OK because 768 = md.
7. **Possible clash with Wave 4 dispatch data.** Haya Al-Mutairi has a "Home nursing visit" invoice on 1 Rajab, but in Wave 4 dispatch she is awaiting assignment today at 11:00. These can be two different visits. Khalid also has a physio session on 1 Rajab, which is fine.
8. **No problems found with** button order, ghost buttons, gold, or the formal «تم».

---

### Invoice detail (AR 1440 2008:3537 / AR 768 2008:4197 / EN 1440 2011:13956 / EN 768 2011:14711)

**Layout**
- **Breadcrumb** (Header 2008:3751): AR `الرئيسية › المالية والتسويات › INV-1448-02415`, where the current crumb is the invoice id in Label sm foreground. EN reads `Home › Finance & settlements › INV-1448-02415`.
  - At 768 the middle crumb collapses to ⋯: `Home › ⋯ › INV-1448-02415`.
- **No Finance tabs** on the detail page. The "Tabs row" holds only the page actions.
- **Page actions** (1440): **Secondary** «استرداد» / "Refund" (icon `refresh`) and **Primary** «أرسل للمريض» / "Send to patient" (icon `send-2`), both 36 high.
  - AR: the pair sits at the left and Primary is the right one of the pair (primary rightmost ✓).
  - EN: the pair sits at the right with Refund, then Send (primary last ✓).
- **768 page actions**: only a **36 round icon-only primary** (`send-2`). **Refund is not reachable at 768**; no ⋯ menu is drawn.
- **Body at 1440** (gap 16, both columns self-stretch, so equal height ✓):
  - **Invoice document card**: flex, about 724 wide.
  - **Side column**: 380 wide. It holds the Payment card (312 high), then the Send card.
  - AR: the side column is on the LEFT and the document on the right. EN: the document is on the left and the side column on the right.
- **Invoice document card** (24 padding, gap 16)
  - Head: title + 2 **Outline sm** buttons. EN order is Print, then Download PDF. AR reads title (right) then Print then Download PDF towards the left.
  - Doc top:
    - Issuer block: name (Label 16), VAT no. (caption), CR · city (caption)
    - **ZATCA QR placeholder**: 96×96 muted tile with a 40-px `scan-barcode` icon and caption. It sits on the opposite side of the issuer: left in AR, right in EN.
  - Meta: a muted rounded block of 5 key/value rows.
  - Lines: a bordered mini-table.
    - Head is muted with columns Service (flex) · Qty 60 · Unit price 100 · Total 100. In AR, Service is rightmost.
    - 3 lines.
  - **Spacer** (flex), which pushes the totals to the bottom of the card at 1440.
  - Totals: 3 rows. The last row is "Total" with the amount in Title 18, primary color.
- **Payment card**
  - Head: title + Success soft badge.
  - 5 key/value rows (Body sm, key muted / value foreground).
  - Caption note.
- **Send card**
  - Title + caption.
  - 5 **Choice Rows** (Checkbox + label + description). In AR the checkbox is at the right end.
  - Send actions: one **Primary sm** "Send now" (`send-2`), at the end (left in AR, right in EN).
- **768**: one column, in this order: Invoice document (no spacer) → Payment card → Send card.

**DS components seen**
- Button: Secondary 36 + Primary 36 with icons; Outline sm ×2; Primary sm; round icon-only primary 36 at 768
- Badge Soft Success
- Checkbox / Choice Row ×5 (one disabled at 50% opacity)
- Breadcrumb (collapsed at 768)
- Card

**Icons**
- `refresh` (Refund)
- `send-2` (Send to patient / Send now)
- `printer` (Print)
- `document-download` (Download PDF)
- `scan-barcode` (QR placeholder)
- `nabdi-check` (checkbox tick)

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| crumb.invoiceId | INV-1448-02415 | INV-1448-02415 |
| detail.refund | استرداد | Refund |
| detail.sendToPatient | أرسل للمريض | Send to patient |
| doc.title | فاتورة ضريبية مبسطة | Simplified tax invoice |
| doc.print | اطبع | Print |
| doc.downloadPdf | حمّل PDF | Download PDF |
| doc.issuerName | مستشفى طيبة · فرع العزيزية | Taiba Hospital · Aziziyah branch |
| doc.vatNo | الرقم الضريبي 300123456700003 | VAT no. 300123456700003 |
| doc.cr | السجل التجاري 4030123456 · جدة | CR 4030123456 · Jeddah |
| doc.qr | رمز الهيئة | ZATCA QR |
| doc.meta.invoiceNo | رقم الفاتورة | Invoice no. |
| doc.meta.date | التاريخ | Date |
| doc.meta.dateValue | 3 رجب 1448 | 3 Rajab 1448 |
| doc.meta.gregorian | التاريخ الميلادي | Gregorian date |
| doc.meta.gregorianValue | 12 Dec 2026 | 12 Dec 2026 |
| doc.meta.patient | المريض | Patient |
| doc.meta.patientValue | محمد القحطاني | Mohammed Al-Qahtani |
| doc.meta.case | الحالة الطبية | Case |
| doc.meta.caseValue | NB-C-2207 · د. خالد · عظام | NB-C-2207 · Dr. Khalid · Ortho |
| doc.lines.service | الخدمة | Service |
| doc.lines.qty | الكمية | Qty |
| doc.lines.unit | سعر الوحدة | Unit price |
| doc.lines.total | المجموع | Total |
| line.kneePhysio | علاج طبيعي للركبة | Knee physiotherapy |
| line.kneeMri | رنين مغناطيسي للركبة | Knee MRI |
| line.orthoFollowUp | مراجعة عظام | Orthopaedic follow-up |
| doc.subtotalExVat | المجموع بدون الضريبة | Subtotal excl. VAT |
| doc.vat | ضريبة القيمة المضافة 15% | VAT 15% |
| doc.total | الإجمالي | Total |
| money.format | `‎2,252.17 ر.س` (LRM + amount + « ر.س») | `SAR 2,252.17` |
| money.negative | `‎−259.00‎ ر.س` (U+2212 minus) | `−SAR 259.00` |
| pay.title | الدفع | Payment |
| pay.paid | مدفوعة | Paid |
| pay.method | الطريقة | Method |
| pay.methodValue | تمارا · 4 دفعات | Tamara · 4 instalments |
| pay.txn | رقم العملية | Transaction |
| pay.txnValue | TM-5530172 | TM-5530172 |
| pay.nabdiFee | عمولة نبضي 10% | Nabdi 10% |
| pay.processingFee | رسوم الدفع 2.5% | Payment 2.5% |
| pay.youReceive | يوصلك | You receive |
| pay.tamaraNote | تمارا تدفع لك المبلغ كامل، والمريض يقسّطه معهم. ينصرف لك مع كل جلسة يأكدها المريض برمزه. | Tamara pays you in full and the patient pays them in instalments. Released as each session is confirmed with the patient’s code. |
| send.title | أرسل الفاتورة للمريض | Send the invoice to the patient |
| send.sub | القنوات من بيانات المريض في ملفه | Channels from the patient’s profile |
| send.sms | رسالة نصية | SMS |
| send.smsDesc | على جواله المسجّل | To his registered mobile |
| send.whatsapp | واتساب | WhatsApp |
| send.whatsappDesc | على نفس الرقم | Same number |
| send.app | تطبيق نبضي | Nabdi app |
| send.appSentDesc | انرسلت 3 رجب · 4:12 م | Sent 3 Rajab · 4:12 PM |
| send.email | البريد | Email |
| send.emailNone | ما عندنا بريده | No email on file |
| send.printed | مطبوعة | Printed |
| send.printedDesc | اطبعها وسلّمها له بالعيادة | Print and hand it over at the clinic |
| send.now | أرسل الحين | Send now |

**Data seen**
- **Invoice**: INV-1448-02415, simplified tax invoice, dated 3 Rajab 1448 = 12 Dec 2026 ✓ (today, 4 Rajab, is 13 Dec). Issued 4:12 PM per the list and the "Sent" row.
- **Seller**: Taiba Hospital · Aziziyah branch, VAT no. **300123456700003** (15 digits, starts and ends with 3 ✓), CR **4030123456**, Jeddah.
- **Patient / case**: Mohammed Al-Qahtani; case **NB-C-2207**, Dr. Khalid, Orthopaedics.
- **Lines** (the amounts are VAT-inclusive)

| line | qty | unit | total | check |
|---|---|---|---|---|
| Knee physiotherapy | 8 | 180.00 | 1,440.00 | 8×180 = 1,440 ✓ |
| Knee MRI | 1 | 850.00 | 850.00 | ✓ |
| Orthopaedic follow-up | 2 | 150.00 | 300.00 | ✓ |
| **Σ** |  |  | **2,590.00** | 1,440+850+300 = 2,590 ✓ |

- **VAT**: 2,590 × 15/115 = 337.826… → **337.83 ✓**. Subtotal excl. VAT = 2,590.00 − 337.83 = **2,252.17 ✓**, and 2,252.17 × 1.15 = 2,590.00 ✓. Total **2,590.00 ✓**.
- **Payment**: Tamara · 4 instalments, transaction TM-5530172, Paid (Success soft).
  - Nabdi 10% = 0.10 × 2,590.00 = **259.00 ✓**
  - Payment fee 2.5% = 0.025 × 2,590.00 = **64.75 ✓**
  - **You receive = 2,590.00 − 259.00 − 64.75 = 2,266.25 ✓**
- **Cross-check with the list**: row 02415 shows 2,590.00, Tamara, Paid, sent "Nabdi app" — consistent with the detail.
- **Send card state**:

| channel | state | reason / description |
|---|---|---|
| SMS | checked | his registered mobile |
| WhatsApp | checked | same number |
| Nabdi app | unchecked, enabled | already sent 3 Rajab · 4:12 PM |
| Email | **disabled** (opacity 50%, unchecked) | no email on file |
| Printed | unchecked | hand it over at the clinic |

**Behaviour / rules visible**
- **Money rules**
  - VAT is extracted from the VAT-inclusive gross: `vat = round(gross × 15 / 115)` and `net = gross − vat`.
  - The fees are computed on the **gross incl. VAT**: Nabdi 10% and payment 2.5%.
  - Payout = gross − Nabdi fee − payment fee.
- **Tamara**: Tamara pays the provider in full. The payout is released per session as the patient confirms it with their code. This links to the Wave 2/3 session-code rule.
- **Send-to-patient block** (the shared v15.4 pattern)
  - Channels come from the patient profile.
  - Email is disabled when the patient has no email on file.
  - A channel already used shows "Sent <date · time>" and is left unchecked by default, but it can be re-checked.
  - Printed is offered as a channel.
  - "Send now" sends to the checked channels.
- **Page actions**
  - Page "Send to patient" opens the Send-invoice dialog.
  - "Refund" opens the refund flow. That flow is not in this pass; it is probably in the Payments & refunds pass.
  - Print and Download PDF act on the document.

**Defects / inconsistencies**
1. **AR typo**: «يأكدها» should be «يأكّدها» or «يؤكدها». The sentence is «…مع كل جلسة يأكدها المريض برمزه».
2. **The fee base is not stated.**
   - Nabdi 10% and payment 2.5% are taken on the VAT-inclusive 2,590.00. On the ex-VAT amount (2,252.17) they would be 225.22 and 56.30.
   - VAT on the Nabdi commission is not shown either.
   - Confirm the rule. The arithmetic itself is right for the drawn rule.
3. **The line prices are VAT-inclusive, but nothing says so.**
   - The head says only "Unit price" / «سعر الوحدة». A ZATCA simplified invoice normally reads "incl. VAT".
   - Suggest "Unit price (incl. VAT)", or a footnote.
4. **EN labels are terser than AR.**
   - "Nabdi 10%" against «عمولة نبضي 10%» (Nabdi fee). Suggest "Nabdi fee 10%".
   - "Payment 2.5%" against «رسوم الدفع 2.5%». Suggest "Payment fee 2.5%".
   - "Case" against «الحالة الطبية» is OK.
5. **The default for the Nabdi app channel differs between the card and the dialog.**
   - The detail Send card leaves Nabdi app **unchecked** ("Sent 3 Rajab · 4:12 PM").
   - The dialog for the same invoice has it **checked** ("App notification"), and the toast lists SMS · WhatsApp · Nabdi app.
   - Pick one rule. Suggest: already-sent channels stay unchecked in both places.
6. **Refund is missing at 768.** It has no icon button and no ⋯ menu.
7. **The 768 page action is a round (radius-full) button.** The 1440 buttons are radius-md. The same round icon button is used on Invoices 768, so this is probably intentional for icon-only page actions. Note it.
8. **No problems found with** button order (AR primary rightmost in actions, EN primary last), formal «تم», gold or ghost buttons.

---

### Dialog · Send invoice (AR 2010:4944 / EN 2011:17627) — 512×566 AR / 512×532 EN

**Layout**
- DS Dialog card: 24 padding, gap 20, radius-xl, Shadow/lg.
- Header: Title + description, with a 32-sq **Close** icon button (`nabdi-x`). The Close button is at the far left in AR and the far right in EN.
- Body (gap 16):
  - A group label, then 5 **Choice Rows** (Checkbox). AR has the checkbox on the right.
  - A **Privacy note**: DS Alert with neutral/card tone, a border and an `info-circle` icon.
- Footer:
  - **Outline** Cancel + **Default** Send, both 36.
  - AR: Cancel on the left, Send on the right (primary rightmost ✓). The footer is start-aligned, so the buttons sit at the left edge in AR.
  - EN: right-aligned, Cancel then Send (primary last ✓).

**DS components**: Dialog, Icon Button (close), Checkbox / Choice Row, Alert, Button Outline + Default.

**Icons**: `nabdi-x`, `nabdi-check`, `info-circle`.

**Copy table**

| key | AR | EN |
|---|---|---|
| sendDlg.title | أرسل الفاتورة للمريض | Send the invoice to the patient |
| sendDlg.desc | INV-1448-02415 · محمد القحطاني | INV-1448-02415 · Mohammed Al-Qahtani |
| sendDlg.group | القنوات من بيانات المريض في ملفه | Channels from the patient’s profile |
| sendDlg.sms / desc | رسالة نصية / على جواله المسجّل | SMS / To his registered mobile |
| sendDlg.whatsapp / desc | واتساب / على نفس الرقم | WhatsApp / Same number |
| sendDlg.app / desc | تطبيق نبضي / إشعار بالتطبيق | Nabdi app / App notification |
| sendDlg.email / desc | البريد / ما عندنا بريده | Email / No email on file |
| sendDlg.printed / desc | مطبوعة / اطبعها وسلّمها له بالعيادة | Printed / Print and hand it over at the clinic |
| sendDlg.privacy | نرسل رابط آمن للفاتورة، وأرقام التواصل ما تطلع لك. | We send a secure link to the invoice; contact numbers stay hidden from you. |
| common.cancel | إلغاء | Cancel |
| sendDlg.send | أرسل | Send |

**Data / state**
- SMS ✓, WhatsApp ✓ and Nabdi app ✓ are checked.
- Email is disabled (50% opacity, unchecked).
- Printed is unchecked.

**Behaviour**
- Send sends to the checked channels and closes the dialog, which raises the toast "Invoice sent" listing the channels.
- Cancel and Close dismiss the dialog.
- Contact numbers are never shown to the provider (privacy).

**Defects**
- The default for the Nabdi app channel conflicts with the detail Send card (see the detail section, defect 5).
- The dialog shows no "already sent" hint, although the invoice was sent to the app on 3 Rajab.
- The dialog is 34 px taller in AR because of Arabic line-heights (fine).

---

### Menu · Invoice row (AR 2010:5430 / EN 2011:17779) — 224×138

**Layout**
- DS DropdownMenu: 4 px padding, radius-md, Shadow/md.
- 4 Menu Items, each 32 high, with an icon. The icon is leading in EN and trailing on the right in AR.
- No separator and no destructive item.

**DS components**: DropdownMenu, Menu Item.

**Icons**: `eye`, `send-2`, `document-download`, `refresh`.

| key | AR | EN |
|---|---|---|
| rowMenu.open | افتح الفاتورة | Open invoice |
| rowMenu.send | أرسل للمريض | Send to patient |
| rowMenu.pdf | حمّل PDF | Download PDF |
| rowMenu.refund | استرداد | Refund |

**Behaviour**
- Open goes to the detail (rendered as an `<a>`).
- Send to patient opens the Send dialog.
- Download PDF downloads the invoice.
- Refund opens the refund flow.
- For refunded invoices, Refund should probably be disabled or hidden. This is not drawn.

**Defects**: none in copy. The design does not say whether Refund is available on "Refunded" rows (02412, 02410).

---

### Toast · sent (AR 2010:5700 / EN 2011:17948) — 360×76 AR / 360×68 EN

| id AR / EN | tone | title AR / EN | body AR / EN |
|---|---|---|---|
| 2010:5700 / 2011:17948 | success (`tick-circle` in a success-soft circle; the icon is on the right in AR, left in EN) | انرسلت الفاتورة / Invoice sent | رسالة نصية · واتساب · تطبيق نبضي / SMS · WhatsApp · Nabdi app |

- The toast is Sonner `notify.success`, 5 s. It sits bottom-end on desktop and at the top on mobile.
- The body is the list of channels actually used, joined by ` · `.
- No formal «تم» ✓.

---

### Screenshots saved
All are in `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map5\figma\`:
- `invoices-ar-1440.png`, `invoices-ar-768.png`, `invoices-en-1440.png`, `invoices-en-768.png`
- `invoice-detail-ar-1440.png`, `invoice-detail-ar-768.png` (rendered at 739×1600), `invoice-detail-en-1440.png`, `invoice-detail-en-768.png`
- `overlay-send-invoice-ar.png`, `overlay-send-invoice-en.png`
- `overlay-invoice-menu-ar.png`, `overlay-invoice-menu-en.png`
- `overlay-toast-invoice-sent-ar.png`, `overlay-toast-invoice-sent-en.png`

### 2.3 Pass C · Payments & refunds, Statements & reports, refund overlays


File C `WgW8TmYfbGcn6XhGnMy2Ux`, Finance page 2002:2.
Read with get_design_context: AR Content 2005:2014, EN Content 2011:9197, AR Content 2006:2580, EN Content 2011:10791, all 6 dialogs and all 6 toasts.
768 frames were checked from screenshots only. Their copy is the same as 1440; the layout differences are listed below.
Demo today is Sun 4 Rajab 1448 / 13 Dec 2026.

**Read this first. The brief expected things the design does not have.**
- No KPI / Stat Cards on either tab. Nothing shows "refunds 30 days 1,230.00" or "1 open request".
- No `NB-P-…` ids. Transaction ids are gateway refs: `MF-…` (MyFatoorah), `TM-…` (Tamara), `CASH-…`.
- There is no channel column in the payments table, and no "partially refunded" status.
- The only filter is a period Select ("Last 7 days").
- There is no "Recent downloads" list.
- There are no percentages anywhere. Bars are scaled to the largest row, not to share of total.
- There is no booking/visit id. Refund requests carry an invoice id `INV-1448-…`.
- There is no Fahd *open* request. Fahd 100.00 is already approved ("Refunding"). The one open request is Munira 150.00.

---

### Shell (shared header + sidebar on these frames)
- **Breadcrumb**: AR `الرئيسية` › `المالية والتسويات` / EN `Home` › `Finance & settlements`. The tab name is not in the crumb.
- **Sidebar counters at 1440**: Bookings 4, Home care 3, Reviews 2, Notifications 5. **Finance has no counter**, even though 1 refund request is waiting.
- **Header**: same as earlier waves. Bookings pill `تستقبل حجوزات` / `Accepting bookings`, search (hidden at 768), language switch, bell, avatar `سع` / `SA`.
- **At 768**: the sidebar becomes a 64-px icon rail with no counters.

---

### Payments & refunds (AR 1440 2005:1765 / AR 768 2005:2513 / EN 1440 2011:9194 / EN 768 2011:10085)

**Layout**
- Content padding is 32 (24 at 768). Sections are stacked with a 24 gap.
- **Tabs row** (justify-between):
  - DS Tabs, Segmented glass track. Order: Settlements · Invoices · **Payments & refunds** (active) · Statements & reports. In AR the first tab is on the right.
  - Page action: one Primary Button, default 36, icon `document-download`, label `حمّل كشف` / `Download statement`. It sits left in AR and right in EN.
  - At 768 the page action becomes an icon-only 36 round primary button.
- **Refunds card** (card, p-24, gap 16):
  - Head: title on the start side, muted caption note on the end side.
  - Grid: 1 row of **3 equal request cards** (flex-1, gap 16). Each card is a muted-bg (`--background`) sub-card, radius-xl, p-16, gap 10, **fixed h 367**.
  - Card content: top row (name + status badge), meta caption (`service · INV`), amount (Heading 4, 20 semibold), quoted reason (Body sm), status caption, a spacer, then the actions row pinned to the bottom.
  - Order: AR right→left Munira · Fahd · Reem; EN left→right Munira · Fahd · Reem.
  - At 768 the 3 cards stack full-width, auto height (no 367 lock).
- **Payments table card** (no padding, overflow clip):
  - Head (20/16): title + Select 160 wide (`آخر 7 أيام` / `Last 7 days`).
  - Muted header row, then 8 clickable rows (`<a>`, border-top, 20/12 padding).
  - Columns, EN order with widths: Transaction 120 · Patient flex · Invoice 140 · Amount (SAR) 110 · Method 130 · Gateway 100 · Status 110 · Time 120. AR is mirrored (Transaction rightmost).
- **768 table**: Invoice, Gateway and the Time column are dropped. Each row is 3 columns:
  - left block: name / `method · time` / id
  - amount
  - status badge

**DS components seen**
- Tabs / Tab Trigger (Segmented glass)
- Button: Primary default with icon; Outline sm `Open invoice` / `Decline`; Default sm `Approve & refund`; icon-only at 768
- Badge Soft: Success, Info, Warning, Destructive, Secondary
- Select (default, Filled)
- Card containers
- The table is hand-built with frames and links, not a DS Table instance

**Icons**
- `document-download` (page action)
- `arrow-down-2` (Select chevron)

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.finance | المالية والتسويات | Finance & settlements |
| tabs.settlements | التسويات | Settlements |
| tabs.invoices | الفواتير | Invoices |
| tabs.payments | المدفوعات والمرتجعات | Payments & refunds |
| tabs.statements | الكشوف والتقارير | Statements & reports |
| page.downloadStatement | حمّل كشف | Download statement |
| refunds.title | طلبات الاسترداد | Refund requests |
| refunds.note | عمولة نبضي ترجع لك بنفس نسبة المبلغ المسترد، ورسوم الدفع ما ترجع. | Nabdi’s commission is returned in proportion; payment fees aren’t. |
| refunds.status.awaiting | تنتظر ردك | Awaiting you |
| refunds.status.refunding | قيد الإرجاع | Refunding |
| refunds.status.refunded | رجعت | Refunded |
| refunds.munira.name | منيرة الغامدي | Munira Al-Ghamdi |
| refunds.munira.meta | سحب عينة دم · INV-1448-02402 | Blood sample · INV-1448-02402 |
| refunds.munira.amount | ‎150.00 ر.س | SAR 150.00 |
| refunds.munira.reason | «تأخرت الزيارة ساعتين وألغيتها» | “The visit was 2 hours late so I cancelled” |
| refunds.munira.when | طلبته 4 رجب · 8:40 ص · ردّ خلال 48 ساعة | Requested 4 Rajab · 8:40 AM · reply within 48 h |
| refunds.decline | ارفض | Decline |
| refunds.approve | وافق واسترد | Approve & refund |
| refunds.fahd.name | فهد السالمي | Fahd Al-Salmi |
| refunds.fahd.meta | تنظيف أسنان · INV-1448-02413 | Teeth cleaning · INV-1448-02413 |
| refunds.fahd.amount | ‎100.00 ر.س | SAR 100.00 |
| refunds.fahd.reason | «ما سوّينا التلميع المتفق عليه» | “Polishing wasn’t done as agreed” |
| refunds.fahd.when | وافقت 3 رجب · يرجع لبطاقته خلال 5 إلى 10 أيام عمل | Approved 3 Rajab · back to the card in 5 to 10 working days |
| refunds.reem.name | ريم العنزي | Reem Al-Anazi |
| refunds.reem.meta | كشف أطفال · INV-1448-02412 | Paediatrics consultation · INV-1448-02412 |
| refunds.reem.amount | ‎200.00 ر.س | SAR 200.00 |
| refunds.reem.reason | «الطبيب اعتذر عن الموعد» | “The doctor cancelled the appointment” |
| refunds.reem.when | رجعت لمدى 3 رجب · تلقائي لأن الإلغاء منكم | Back to mada 3 Rajab · automatic, cancelled by you |
| refunds.openInvoice | افتح الفاتورة | Open invoice |
| payments.title | عمليات الدفع | Payment transactions |
| payments.period | آخر 7 أيام | Last 7 days |
| payments.col.id | رقم العملية | Transaction |
| payments.col.patient | المريض | Patient |
| payments.col.invoice | الفاتورة | Invoice |
| payments.col.amount | المبلغ (ر.س) | Amount (SAR) |
| payments.col.method | الطريقة | Method |
| payments.col.gateway | البوابة | Gateway |
| payments.col.status | الحالة | Status |
| payments.col.time | الوقت | Time |
| payments.status.success | ناجحة | Successful |
| payments.status.recorded | مسجّلة | Recorded |
| payments.status.refund | استرداد | Refund |
| payments.status.failed | ما تمت | Failed |
| payments.method.mada | مدى | mada |
| payments.method.applePay | Apple Pay | Apple Pay |
| payments.method.tamara4 | تمارا · 4 دفعات | Tamara · 4 instalments |
| payments.method.cash | نقدي | Cash |
| payments.method.card | بطاقة | Card |
| payments.gateway.myfatoorah | ماي فاتورة | MyFatoorah |
| payments.gateway.tamara | تمارا | Tamara |
| payments.gateway.clinic | بالعيادة | At clinic |
| payments.noInvoice | — | — |

**Data seen: refund requests**

| # | Patient AR / EN | Service | Invoice | Amount | Reason (who caused it) | Dates / deadline | Status badge | Actions |
|---|---|---|---|---|---|---|---|---|
| 1 | منيرة الغامدي / Munira Al-Ghamdi | Blood sample (home visit) | INV-1448-02402 | 150.00 | patient: visit 2 h late, she cancelled | requested 4 Rajab 8:40 AM; reply within 48 h (≈ 6 Rajab 8:40 AM) | Warning Soft "Awaiting you" | Decline (Outline sm) + Approve & refund (Default sm) |
| 2 | فهد السالمي / Fahd Al-Salmi | Teeth cleaning | INV-1448-02413 | 100.00 | patient: polishing not done | approved 3 Rajab; card in 5–10 working days | Info Soft "Refunding" | Open invoice (Outline sm) |
| 3 | ريم العنزي / Reem Al-Anazi | Paediatrics consultation | INV-1448-02412 | 200.00 | provider: doctor cancelled, so automatic | back to mada 3 Rajab | Success Soft "Refunded" | Open invoice (Outline sm) |

**Data seen: payment transactions** (Hijri date + time only; no Gregorian shown. 4 Rajab = 13 Dec 2026, 3 Rajab = 12 Dec, 2 Rajab = 11 Dec)

| id | Patient AR / EN | Invoice | Amount | Method | Gateway | Status (tone) | Time |
|---|---|---|---|---|---|---|---|
| MF-88412093 | نورة الخالدي / Noura Al-Khalidi | INV-1448-02417 | 150.00 | mada | MyFatoorah | Successful (Success) | 4 Rajab 10:02 AM |
| MF-88411870 | عبدالرحمن العتيبي / Abdulrahman Al-Otaibi | INV-1448-02416 | 180.00 | Apple Pay | MyFatoorah | Successful | 4 Rajab 9:31 AM |
| TM-5530172 | محمد القحطاني / Mohammed Al-Qahtani | INV-1448-02415 | 2,590.00 | Tamara · 4 instalments | Tamara | Successful | 3 Rajab 4:12 PM |
| CASH-0912 | سارة الدوسري / Sarah Al-Dosari | INV-1448-02414 | 250.00 | Cash | At clinic | Recorded (Secondary) | 3 Rajab 11:20 AM |
| MF-88409915 | فهد السالمي / Fahd Al-Salmi | INV-1448-02413 | −100.00 | Card | MyFatoorah | Refund (Warning) | 3 Rajab 3:05 PM |
| MF-88409770 | ريم العنزي / Reem Al-Anazi | INV-1448-02412 | −200.00 | mada | MyFatoorah | Refund (Warning) | 3 Rajab 9:10 AM |
| MF-88408221 | ليلى الحربي / Layla Al-Harbi | — | 850.00 | Card | MyFatoorah | Failed (Destructive) | 2 Rajab 1:09 PM |
| MF-88408240 | ليلى الحربي / Layla Al-Harbi | INV-1448-02411 | 850.00 | Apple Pay | MyFatoorah | Successful | 2 Rajab 1:15 PM |

- Invoice ids render in primary colour (links). The "—" is muted.
- Rows are sorted newest-first **per day**, but not strictly within 3 Rajab: 4:12 PM, 11:20 AM, 3:05 PM, 9:10 AM. See defects.
- No totals are drawn. For reference:
  - successful card/online = 150 + 180 + 2,590 + 850 = 3,770.00
  - cash recorded = 250.00
  - refunds = −300.00
  - net of all non-failed rows = 3,720.00
  - failed 850 is excluded

**Behaviour / rules visible**
- **Approve & refund** (Munira) → Alert "Approve refund" → Toast approved.
- **Decline** (Munira) → Dialog "Decline refund" → Toast declined.
- **Open invoice** → the invoice (Invoices tab / invoice sheet).
- Every payment row is a link. The **Refund dialog** is drawn for the Tamara row (Mohammed, INV-1448-02415), so the provider can also start a refund from a payment row → Toast refunded.
- Period Select: only "Last 7 days" is drawn; no options menu.
- Rules shown in copy:
  - Provider-caused cancellations refund automatically (Reem).
  - Patient requests need a reply within 48 h.
  - Card refunds take 5–10 working days.
  - Commission is returned pro rata and fees are not.
  - Failed attempts have no invoice ("—").
- Download statement → presumably the Statements tab or a picker. No overlay is drawn.

**Defects / inconsistencies**
1. **Refund cards are fixed at h 367** at 1440, but the content is about 200 px. There is a large empty gap above the buttons. Equal height is fine; the fixed height is not needed (at 768 they are auto).
2. **Sidebar Finance shows no counter** even though 1 request says "Awaiting you" with a 48 h deadline. Other modules show pending counts.
3. **Row order within 3 Rajab is not chronological**: 4:12 PM, 11:20 AM, 3:05 PM, 9:10 AM. It should be 4:12 PM, 3:05 PM, 11:20 AM, 9:10 AM.
4. **768 AR row meta line**: bidi breaks in the Apple Pay rows. It renders as `رجب · 9:31 ص Apple Pay · 4` and `رجب · 1:15 م Apple Pay · 2`. The Latin method name needs `<bdi>` / isolation.
5. **EN 1440**: "Tamara · 4 instalments" wraps to 2 lines in the 130 Method column, so that row is taller.
6. Status naming: the row badge says "Refund" / «استرداد» while the card says "Refunding" / «قيد الإرجاع» and "Refunded" / «رجعت». The table has no completed vs in-progress state for refunds.
7. «ما تمت» ("Failed") is colloquial negation and fine. No formal «تم» found.
8. Munira's original payment (INV-1448-02402) is not in the 7-day list. That is fine (older), but the approve copy says "back on mada", which the data here can't confirm.
9. Button order is OK:
   - AR card actions: «وافق واسترد» primary rightmost, «ارفض» outline to its left ✓.
   - EN: Decline, then Approve & refund last ✓.
   - No ghost buttons, no gold.

---

### Statements & reports (AR 1440 2006:2331 / AR 768 2006:3028 / EN 1440 2011:10788 / EN 768 2011:11616)

**Layout**
- Tabs row: same as Payments, with **Statements & reports** active. The page action `حمّل كشف` / `Download statement` is still there.
- **Docs grid**: 2 rows × 3 equal cards (flex-1, gap 16, card p-24, gap 10).
  - Row 1 is **h 275** and row 2 is **h 217** (fixed per row).
  - Card content:
    - top row: 40×40 primary-soft icon tile (start) + format badges (end, Outline badges `PDF` / `Excel`)
    - title (Title 18 semibold)
    - period caption (Body sm, muted)
    - optional Warning badge
    - spacer
    - Outline sm `Download` button with `document-download` icon, pinned at the end side (right in EN, left in AR)
- **Card order** (EN left→right = AR right→left):
  - Row 1: Weekly settlement statement · Monthly account statement · Monthly Nabdi invoice
  - Row 2: VAT report · Annual statement · Refunds report
- **Charts row**: 2 equal cards (self-stretch, equal height). EN left / AR right is "Revenue by service", then "Revenue by booking channel".
- **Charts**: horizontal bar list.
  - Each row has a label + amount line and a 6-px track (muted) with a fill.
  - The fill grows from the start side (from the right in AR).
  - Width = value / max (first row = 100%).
- **768**:
  - Docs grid becomes 2 columns × 3 rows. Order: Weekly + Monthly / Nabdi invoice + VAT / Annual + Refunds.
  - The charts stack: By service, then By channel.

**DS components seen**
- Tabs
- Button Primary (page action), Outline sm with start icon (Download)
- Badge **Outline** (formats), Badge Warning Soft (deduction note)
- Card containers
- Bar fills on tokens `--chart-1` (#5b3a8e), `--chart-2` (#baa2e8), `--chart-3` (#3b82f6). Not a DS Progress instance.

**Icons** (Iconsax linear)
- `document-text` (Weekly)
- `receipt-2` (Monthly)
- `wallet-money` (Nabdi invoice)
- `percentage-square` (VAT)
- `chart` (Annual)
- `refresh` (Refunds)
- `document-download` (all Download buttons + page action)

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| docs.weekly.title | كشف التسوية الأسبوعي | Weekly settlement statement |
| docs.weekly.period | آخر أسبوع: 26 جمادى الآخرة إلى 3 رجب | Last week: 26 Jumada II to 3 Rajab |
| docs.monthly.title | كشف الحساب الشهري | Monthly account statement |
| docs.monthly.period | جمادى الآخرة 1448 · كل التسويات والفواتير | Jumada II 1448 · all settlements and invoices |
| docs.nabdiInvoice.title | فاتورة نبضي الشهرية | Monthly Nabdi invoice |
| docs.nabdiInvoice.period | عمولة الدفع النقدي · جمادى الآخرة 1448 · ‎1,265.00 ر.س | Cash-payment commission · Jumada II 1448 · SAR 1,265.00 |
| docs.nabdiInvoice.badge | تنخصم من تسوية 11 رجب | Deducted from the 11 Rajab settlement |
| docs.vat.title | تقرير ضريبة القيمة المضافة | VAT report |
| docs.vat.period | Q4 2026 · للإقرار الضريبي | Q4 2026 · for your VAT return |
| docs.annual.title | كشف الحساب السنوي | Annual statement |
| docs.annual.period | 2026 · للمراجع الخارجي | 2026 · for your auditor |
| docs.refunds.title | تقرير المرتجعات | Refunds report |
| docs.refunds.period | آخر 3 شهور · مع الأسباب | Last 3 months · with reasons |
| docs.format.pdf | PDF | PDF |
| docs.format.excel | Excel | Excel |
| docs.download | حمّل | Download |
| charts.byService.title | الإيرادات حسب الخدمة | Revenue by service |
| charts.byChannel.title | الإيرادات حسب قناة الحجز | Revenue by booking channel |
| charts.period | جمادى الآخرة 1448 | Jumada II 1448 |
| svc.physio | جلسات علاج طبيعي | Physiotherapy sessions |
| svc.homeNursing | زيارات تمريض منزلية | Home nursing visits |
| svc.clinic | كشوفات العيادات | Clinic consultations |
| svc.lab | تحاليل وعينات | Lab tests and samples |
| svc.imaging | أشعة | Imaging |
| ch.nabdi | حجز عن طريق نبضي | Booked through Nabdi |
| ch.online | حجز أونلاين | Online booking |
| ch.walkin | حضور مباشر | Walk-in |

**Data seen: documents**

| Doc | Formats | Period | Calendar | Extra |
|---|---|---|---|---|
| Weekly settlement statement | PDF | 26 Jumada II → 3 Rajab 1448 | Hijri | — |
| Monthly account statement | PDF + Excel | Jumada II 1448 | Hijri | all settlements and invoices |
| Monthly Nabdi invoice | PDF | Jumada II 1448 | Hijri | 1,265.00 cash-payment commission; Warning badge: deducted from the 11 Rajab settlement (= Sun 20 Dec 2026) |
| VAT report | Excel | Q4 2026 | **Gregorian quarter** | for VAT return |
| Annual statement | PDF + Excel | 2026 | **Gregorian year** | for external auditor |
| Refunds report | Excel | Last 3 months | relative | with reasons |

**Data seen: charts** (both Jumada II 1448)

| Revenue by service | Amount | Bar r (drawn) | check value/max | share of total |
|---|---|---|---|---|
| Physiotherapy sessions | 18,400.00 | 1.000 | 1.000 ✓ | 35.0% |
| Home nursing visits | 12,960.00 | 0.704 | 0.7043 ✓ | 24.6% |
| Clinic consultations | 9,850.00 | 0.535 | 0.5353 ✓ | 18.7% |
| Lab tests and samples | 6,300.00 | 0.342 | 0.3424 ✓ | 12.0% |
| Imaging | 5,100.00 | 0.277 | 0.2772 ✓ | 9.7% |
| **Total** | **52,610.00** (not drawn) | | | |

- All service bars use `chart-1`.

| Revenue by booking channel | Amount | Colour | Bar r | check | share of total |
|---|---|---|---|---|---|
| Booked through Nabdi | 32,580.00 | chart-1 #5b3a8e | 1.000 | ✓ | 61.9% |
| Online booking | 12,080.00 | chart-2 #baa2e8 | 0.371 | 0.3708 ✓ | 23.0% |
| Walk-in | 7,950.00 | chart-3 #3b82f6 | 0.244 | 0.2440 ✓ | 15.1% |
| **Total** | **52,610.00** (not drawn) | | | | |

- **Both charts total 52,610.00 ✓**, so they reconcile with each other.
- No percentages are drawn. If code adds them, use share of total (61.9 / 23.0 / 15.1), not the bar ratio.

**Behaviour / rules visible**
- Each `Download` downloads that doc. When a card shows 2 format badges, the badges look informational, not clickable. Nothing shows how PDF vs Excel is chosen (no menu drawn).
- The page action "Download statement" is not linked to any picker overlay here.
- The cash commission invoice is netted against the next weekly settlement (11 Rajab).
- Statements use Hijri periods. VAT/annual use Gregorian (ZATCA quarter, auditor year).

**Defects / inconsistencies**
1. **AR 1440 Nabdi invoice caption wraps "ر.س" alone onto a 2nd line** (`… 1,265.00` / `ر.س`). EN wraps cleanly at 768.
2. **Two format badges + one Download button**: the user can't choose PDF or Excel. Either badges become buttons or Download opens a menu. Code needs a decision.
3. **EN 768 row 1**: the Weekly card's Download sits about 14 px higher than the Monthly card's (Monthly caption wraps to 2 lines). The buttons are not bottom-pinned across the row (equal-height-row rule).
4. Weekly range "26 Jumada II → 3 Rajab" is exactly 7 days only if Jumada II 1448 has 29 days (Umm al-Qura). Verify the month length. If Jumada II has 30 days it is 8 days.
5. The **1,265.00** Nabdi invoice can't be derived from anything on these screens. Walk-in 7,950 at 10% = 795; Nabdi channel 32,580 at 10% = 3,258. That is OK as seed data, but it is not cross-checkable.
6. The By channel card has empty space below 3 bars. That is acceptable: the cards are equal height and the chart doesn't grow.
7. No gold, no ghost buttons. Badge "Outline" variant is used for formats (fine).

---

### Dialog · Refund (AR 2010:4519 / EN 2011:17451) — 536×620 AR, 536×594 EN

**Layout**
- Card dialog, p-24, gap 20, Shadow/lg.
- Header: title + subtitle, with Close icon button 32 (AR on the left, EN on the right).
- Body (gap 16):
  - RadioGroup "What are you refunding?" with 2 Choice Rows: Partial (selected), Full
  - Field pair, 2 equal columns: Amount (Input + helper caption) and Reason (Select). EN: Amount left, Reason right; AR mirrored.
  - 3 money rows (label muted start, value end); the last row is 16 medium primary
  - Info Alert (info-soft bg, info border, `info-circle`)
- Footer: Outline `Cancel` + Default `Confirm refund`.
  - EN: right-aligned, primary last ✓.
  - AR: «أكّد الاسترداد» rightmost, «إلغاء» left ✓.

**DS components**: Dialog, Icon Button (`nabdi-x`), Radio / Choice Row, Input, Select, Alert (info), Button default + outline.

**Copy table**

| key | AR | EN |
|---|---|---|
| refundDlg.title | استرداد | Refund |
| refundDlg.sub | INV-1448-02415 · محمد القحطاني · ‎2,590.00 ر.س | INV-1448-02415 · Mohammed Al-Qahtani · SAR 2,590.00 |
| refundDlg.kind.label | وش تسترد؟ | What are you refunding? |
| refundDlg.kind.partial | جزء من المبلغ | Part of the amount |
| refundDlg.kind.full | المبلغ كامل | The full amount |
| refundDlg.amount.label | المبلغ (ر.س) | Amount (SAR) |
| refundDlg.amount.value | 180.00 | 180.00 |
| refundDlg.amount.help | لين 2,590.00 | Up to 2,590.00 |
| refundDlg.reason.label | السبب | Reason |
| refundDlg.reason.value | جلسة ما انعملت | Session not done |
| refundDlg.row.patient | يرجع للمريض | Back to the patient |
| refundDlg.row.patient.v | ‎180.00 ر.س | SAR 180.00 |
| refundDlg.row.commission | ترجع لك عمولة نبضي | Nabdi commission returned |
| refundDlg.row.commission.v | ‎18.00 ر.س | SAR 18.00 |
| refundDlg.row.net | ينقص من صافيك | Taken from your net |
| refundDlg.row.net.v | ‎162.00 ر.س | SAR 162.00 |
| refundDlg.note.tamara | يرجع لتمارا وهي تعدّل أقساط المريض خلال 3 أيام عمل. رسوم الدفع 4.50 ما ترجع. | It goes back to Tamara, who adjusts the patient’s instalments within 3 working days. The 4.50 payment fee isn’t returned. |
| refundDlg.cancel | إلغاء | Cancel |
| refundDlg.confirm | أكّد الاسترداد | Confirm refund |

**Arithmetic**
- 180.00 − 18.00 = 162.00 ✓
- Commission = 18 / 180 = **10%** (pro rata). This matches the Approve alert (15 on 150).
- 180 ≤ 2,590 ✓
- The fee of 4.50 = 2.5% of 180. That reads as the fee share attributable to the refunded part, but the copy doesn't say "on this part". On the full 2,590 a 2.5% fee would be 64.75.
- The net row does not subtract the fee, which is consistent with "fee isn't returned" (the provider already paid it).

**Rules**
- Partial vs full: with Full, the amount should lock to 2,590.00 (not drawn).
- The Tamara variant of the note is shown. mada/card variants (5–10 working days) are implied by the cards.
- Reason Select options: **only "Session not done" is drawn**. No options list, so code must invent the list.

**Defects**
1. Reason options are not specified.
2. The fee 4.50 in the AR note has no currency and no "on this amount" wording.
3. «لين 2,590.00» is valid Saudi colloquial ("up to"). OK, but no currency.

---

### Alert · Approve refund (AR 2010:4696 / EN 2011:17545) — 464×214 AR, 464×224 EN

**Layout**
- AlertDialog: title + description, no close X.
- Footer: Outline + Default. EN: Back, then Approve & refund (primary last ✓). AR: «وافق واسترد» rightmost ✓.

| key | AR | EN |
|---|---|---|
| approveAlert.title | توافق على استرداد 150.00 ر.س لمنيرة الغامدي؟ | Approve a SAR 150.00 refund? |
| approveAlert.body | يرجع لمدى خلال 5 إلى 10 أيام عمل، وينقص صافيك 135.00 ر.س. نبلغها بالقنوات اللي في ملفها. | Munira Al-Ghamdi gets it back on mada in 5 to 10 working days and SAR 135.00 comes off your net. We tell her on the channels in her profile. |
| approveAlert.back | تراجع | Back |
| approveAlert.confirm | وافق واسترد | Approve & refund |

**Arithmetic**: 150 − 10% (15.00) = 135.00 ✓.

**Defects**
- The patient name sits in the AR title but in the EN body (structure differs; meaning is the same).
- Notification channels are generic ("channels in her profile"). That is consistent with the send-to-patient rule.

---

### Dialog · Decline refund (AR 2010:4778 / EN 2011:17569) — 536×484 AR, 536×486 EN

**Layout**
- Dialog with Close X. Header title + subtitle.
- Body:
  - Reason (Select, full width)
  - Message to the patient (Textarea h 96)
  - Warning Alert (warning-soft, warning border, `danger` icon)
- Footer: Outline `Cancel` + **Destructive** `Decline request`. EN: destructive last ✓. AR: «ارفض الطلب» rightmost ✓.

| key | AR | EN |
|---|---|---|
| declineDlg.title | ارفض طلب الاسترداد | Decline the refund request |
| declineDlg.sub | منيرة الغامدي · ‎150.00 ر.س | Munira Al-Ghamdi · SAR 150.00 |
| declineDlg.reason.label | السبب | Reason |
| declineDlg.reason.value | الخدمة انقدمت كاملة | The service was fully delivered |
| declineDlg.msg.label | رسالة للمريضة | Message to the patient |
| declineDlg.msg.value | الزيارة تأخرت بسبب الزحمة وبلغناك قبلها بساعة، وانسحبت العينة كاملة. | The visit was delayed by traffic, we told you an hour before, and the sample was taken. |
| declineDlg.dispute | لو اعترضت، نبضي يراجع الطلب ويرد خلال يومين عمل. | If she disputes it, Nabdi reviews the request and replies within 2 working days. |
| declineDlg.cancel | إلغاء | Cancel |
| declineDlg.confirm | ارفض الطلب | Decline request |

**Defects**
1. **Decline reasons list is not drawn.** Only "The service was fully delivered" is shown.
2. The story conflicts. The patient's request says "2 hours late **so I cancelled**", but the decline message says "the sample was taken" and the reason says "fully delivered". Fine as a provider claim, but the seed reads contradictory.
3. AR label «رسالة للمريضة» is feminine (Munira-specific). EN is the generic "patient", so code needs a gender-neutral or gendered key. The dispute text («لو اعترضت» / "If she disputes it") is also gendered.
4. AR adds «كاملة» to the sample ("fully taken"); EN just says "taken". Minor.

---

### Toasts (AR / EN), Sonner, 360 wide, icon in a round soft wrap

| id AR / EN | Tone (icon) | Title AR | Title EN | Body AR | Body EN |
|---|---|---|---|---|---|
| 2010:5634 / 2011:17900 refunded | success (`tick-circle`) | انرسل الاسترداد | Refund sent | 180.00 ر.س لمحمد القحطاني عن طريق تمارا | SAR 180.00 to Mohammed Al-Qahtani via Tamara |
| 2010:5656 / 2011:17916 approved | success (`tick-circle`) | وافقت على الاسترداد | Refund approved | منيرة الغامدي · 150.00 ر.س · بلّغناها | Munira Al-Ghamdi · SAR 150.00 · she’s been told |
| 2010:5678 / 2011:17932 declined | info (`info-circle`) | انرفض الطلب | Request declined | بلّغنا منيرة الغامدي بالسبب | Munira Al-Ghamdi has been told why |

- No formal «تم» in any toast ✓.
- AR toast amounts have no LRM mark, unlike the cards (`180.00 ر.س` vs `‎180.00 ر.س`). Cosmetic.

---

### Screenshots saved (`C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\map5\figma\`)
- payments-ar-1440.png, payments-ar-768.png, payments-en-1440.png, payments-en-768.png
- statements-ar-1440.png, statements-ar-768.png, statements-en-1440.png, statements-en-768.png
- overlay-refund-ar.png, overlay-refund-en.png
- overlay-approve-refund-ar.png, overlay-approve-refund-en.png
- overlay-decline-refund-ar.png, overlay-decline-refund-en.png

### 2.4 Pass D · Reviews


**What I read**
- get_design_context on these nodes:
  - All: AR Content 2012:507, EN 2017:3237, AR 768 2012:1519, EN 768 2017:4592
  - AR Header 2012:445 and AR Sidebar 2012:55
  - Awaiting: AR 2013:1345, AR 768 2013:1963, EN 2017:5609, EN 768 2017:6355
  - Reported: AR 2014:2465, EN 2017:6965
  - Empty cards 2015:4350 / 2017:9011 and Error cards 2015:4698 / 2017:9630
  - Dialog Reply 2015:2529 / 2017:10238, Dialog Report 2015:2663 / 2017:10309, Alert 2015:2849 / 2017:10413, Menu 2015:3143 / 2017:10441
  - Toasts: reply AR+EN, report AR+EN, deleted AR+EN, link AR
- **The Figma MCP rate limit (the seat's tool-call cap) was hit after that.** These were never read:
  - Reported 768 frames (2014:2725 / 2017:7692)
  - Loading frames: I used structure from `rev_meta.xml` only
  - EN toast "link" 2017:10593, toast "withdrawn" AR 2015:3404 and EN 2017:10609
  - Every screenshot after the Awaiting set (Reported, States, Overlays)
- Still to do when the quota resets: those reads plus the missing screenshots listed at the end.
- Demo today is Sun 4 Rajab 1448 = 13 Dec 2026.
- **Every date on this page is Hijri day + month only.** No year, no Gregorian date anywhere. The Gregorian equivalents in the tables are my conversion:
  - 4 Rajab = 13 Dec
  - 3 Rajab = 12 Dec
  - 2 Rajab = 11 Dec
  - 25 Jumada II ≈ 4–5 Dec, 21 Jumada II ≈ 30 Nov–1 Dec, 20 Jumada II ≈ 29–30 Nov. These depend on the Umm al-Qura length of Jumada II 1448, which I did not check.

---

#### Shell on the Reviews frames

- **Header breadcrumb** (AR 1440, 2012:445, the DS Breadcrumb inside Portal Header)
  - AR: `الرئيسية` › `التقييمات`. The current crumb «التقييمات» uses Label sm foreground; «الرئيسية» is a muted link.
  - EN (the same instance pattern): `Home` › `Reviews`.
  - The crumb does not include the tab name.
- **Other header items** are the same as in Wave 4:
  - Bookings pill `تستقبل حجوزات` (Switch on)
  - Search `دوّر على مريض، حجز أو فاتورة` + `⌘K`
  - Language switch `English`
  - Bell with an unread dot
  - Account `سع`
  - At 768 the search field is hidden (AR 768 screenshot).
- **Sidebar counter (1440)**
  - **Reviews = `2`**: active item, solid primary badge (`bg-primary`, white text). It equals the 2 reviews awaiting reply.
  - Other counters: Bookings `4`, Home care `3`, Notifications `5`, all soft primary.
  - At 768 the 64-px rail shows **no counters** (screenshot).
- Brand, user and group labels match Wave 4:
  - «مستشفى طيبة / فرع العزيزية»
  - «سارة العتيبي / مديرة النظام»
  - Groups «العمل اليومي / الخدمات والمال / النظام»; Reviews sits in «الخدمات والمال» after «المالية والتسويات».

---

### All (AR 1440 2012:54 / AR 768 2012:1164 / EN 1440 2017:3234 / EN 768 2017:4589)

**Layout**
- Content padding is 32 at 1440 and 24 at 768. Sections are stacked with a 24 gap.
- **Tabs row** (justify-end in AR, start in EN)
  - Segmented glass Tabs: All (active) · Awaiting reply · Reported. In AR «الكل» is rightmost.
  - **No page CTA.** There are no counts on the tabs.
- **Summary grid**: 3 equal cards, 16 gap, all 272 high (equal-height rule OK). At 1440 each is 362.67 wide.
  - AR right→left: Overall rating · What patients rate (Aspects) · Your replies (Response).
  - EN left→right: Overall · Aspects · Replies (mirrored).
  - **Overall card**
    - Big score `4.6` next to a 5-star row and `من 1,284 تقييم`.
    - 5 distribution rows: star number, a bar (Bar |r=0.69/0.19/0.06/0.03/0.03), and the count.
    - AR: number rightmost, count leftmost. EN: number leftmost, count rightmost.
  - **Aspects card**: 4 rows, each a label + value with a thin bar under it. The bars are amber fill (warning colour), not gold.
  - **Response card**: 4 "Money row"s (label + value, justify-between) plus a caption tip.
- **Filters row** (1440, 36 high, full width)
  - AR right→left: Search Input (flex) · Select «كل النجوم» · Select «كل الأطباء والممارسين» · Select «الأحدث» (sort).
  - EN left→right: Search · All ratings · All doctors and practitioners · Newest.
- **Body** (1440)
  - Review list is 764 wide. The By-doctor card is 340 wide, gap 16.
  - AR: By-doctor on the LEFT, list on the right. EN: list left, By-doctor right.
  - The By-doctor card is not stretched: 448 high against a 1254 list (AR) and 410 against 1194 (EN). This is a side column, so the equal-height rule does not apply.
- **Review card** (24 padding, 12 gap, radius-xl)
  - Top row: Avatar 40 (initials, primary-soft) with name (Label 16) and the caption `service · practitioner`. On the opposite end, the stars (14 px) above the date caption.
  - Then the review text (Body 16).
  - Optional reply block (muted bg, radius-lg, 12/10 padding): caption `ردّ مستشفى طيبة · <date>` above the reply text.
  - Actions row at the start side (AR right, EN left), in this order:
    - **AR** right→left: primary sm «رد» (or Outline «عدّل الرد» when already replied) · Outline sm «بلّغ» · 32×32 Outline icon button ⋯
    - **EN** left→right: Reply / Edit reply · Report · ⋯
- **Show more** button: Outline sm, under the list at the end side (AR left, EN right).
  - There is **no pager and no count of shown reviews**.
- **768**
  - The summary stays **3 across** at 208 wide, 276 high. The Response tip wraps to 2 lines.
  - The filters lose the **sort** Select: AR keeps Search + stars + doctors; EN keeps Search + All ratings + All doctors.
  - The Review list goes full width (656), with the By-doctor card **after** "Show more".
  - The By-doctor card becomes 656 wide.

**DS components seen**
- Portal Header / Breadcrumb / Switch / Input Group, plus Sidebar (expanded) and Rail (768)
- Tabs + Tab Trigger (Segmented glass)
- Card
- Select ×3, Input (search)
- Avatar (Initials 40)
- Button: Default sm with icon, Outline sm with icon, Outline sm (Show more)
- Icon Button: Outline 32, `more`
- Stars: raw `Icon / star-1` frames. Filled = warning amber, empty = muted. The overall score uses a slightly different fill (asset 7f7e…) for 4 stars plus one partial.
- The bars are raw frames ("Bar |r=…" / "Bar fill"), not DS Progress.

**Icons (Iconsax linear)**
- `star-1` on stars, the by-doctor score and the sidebar Reviews item
- `message-text` on Reply
- `warning-2` on Report
- `edit-2` on Edit reply
- `more` on the ⋯ button
- `arrow-down-2` on the Select chevrons
- `search-normal-1` in the header search

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| crumb.home | الرئيسية | Home |
| crumb.reviews | التقييمات | Reviews |
| nav.reviews | التقييمات | Reviews |
| tabs.all | الكل | All |
| tabs.awaiting | بانتظار الرد | Awaiting reply |
| tabs.reported | المُبلّغ عنها | Reported |
| overall.title | التقييم العام | Overall rating |
| overall.score | 4.6 | 4.6 |
| overall.count | من 1,284 تقييم | from 1,284 reviews |
| overall.dist.5 | 5 · 892 | 5 · 892 |
| overall.dist.4 | 4 · 241 | 4 · 241 |
| overall.dist.3 | 3 · 78 | 3 · 78 |
| overall.dist.2 | 2 · 41 | 2 · 41 |
| overall.dist.1 | 1 · 32 | 1 · 32 |
| aspects.title | وش يقولون عنكم | What patients rate |
| aspects.manner | التعامل · 4.8 | Staff manner · 4.8 |
| aspects.cleanliness | النظافة · 4.7 | Cleanliness · 4.7 |
| aspects.punctuality | الالتزام بالموعد · 4.2 | Punctuality · 4.2 |
| aspects.priceClarity | وضوح الأسعار · 4.5 | Price clarity · 4.5 |
| replies.title | ردودكم | Your replies |
| replies.rate | نسبة الرد · 92% | Reply rate · 92% |
| replies.avgTime | متوسط وقت الرد · 5 ساعات | Avg. reply time · 5 hours |
| replies.awaiting | بانتظار ردك · 2 | Awaiting your reply · 2 |
| replies.underReview | تحت المراجعة بنبضي · 1 | Under Nabdi review · 1 |
| replies.tip | الرد السريع يرفع ظهوركم في نتائج البحث بنبضي. | Quick replies raise your place in Nabdi search results. |
| filters.search | دوّر بكلمة من التقييم | Search review text |
| filters.rating | كل النجوم | All ratings |
| filters.doctor | كل الأطباء والممارسين | All doctors and practitioners |
| filters.sort | الأحدث | Newest |
| byDoctor.title | حسب الطبيب والممارس | By doctor and practitioner |
| byDoctor.countSuffix | {n} تقييم | {n} reviews |
| byDoctor.note | ما تقدرون تحذفون تقييم. لو فيه مخالفة بلّغوا عنه ونبضي يراجعه. | You can’t delete a review. If it breaks the rules, report it and Nabdi reviews it. |
| review.reply | رد | Reply |
| review.editReply | عدّل الرد | Edit reply |
| review.report | بلّغ | Report |
| review.repliedBy | ردّ مستشفى طيبة · {date} | Taiba Hospital replied · {date} |
| list.showMore | اعرض المزيد | Show more |

- The AR sort label is «الأحدث». Only these labels are drawn; no option lists are drawn for any filter.

**Data seen**

*By doctor and practitioner* (card order, all with `star-1` amber)

| # | AR | EN | rating | count |
|---|---|---|---|---|
| 1 | د. خالد المطيري · عظام | Dr. Khalid Al-Mutairi · Ortho | 4.9 | 214 |
| 2 | منى القحطاني · تمريض | Mona Al-Qahtani · Nursing | 4.8 | 126 |
| 3 | د. ريم الزهراني · جلدية | Dr. Rim Al-Zahrani · Derm | 4.7 | 188 |
| 4 | ماجد السبيعي · علاج طبيعي | Majed Al-Subaie · Physio | 4.6 | 97 |
| 5 | د. فيصل العمري · أطفال | Dr. Faisal Al-Omari · Paeds | 4.4 | 161 |
| 6 | د. نوف الشهري · أسنان | Dr. Nouf Al-Shehri · Dental | 4.1 | 143 |

*Review cards (All tab, in order)*

| layer | patient AR / EN | initials AR / EN | ★ | date (Hijri → Greg.) | service · practitioner AR / EN | text AR / EN | reply (AR / EN) | actions |
|---|---|---|---|---|---|---|---|---|
| Review · Salma | سلمى ش. / Salma S. | سش / SS | 5 | 4 رجب / 4 Rajab → 13 Dec | زيارة تمريض منزلية · منى القحطاني / Home nursing visit · Mona Al-Qahtani | منى جات بوقتها وكانت مرتبة ومحترمة، وشرحت لي كل شي عن الجرح. الله يعطيكم العافية. / Mona came on time, was neat and respectful, and explained everything about the wound. Thank you. | none | Reply · Report · ⋯ |
| Review · Fahd | فهد س. / Fahd S. | فس / FS | 2 | 3 رجب / 3 Rajab → 12 Dec | تنظيف أسنان · د. نوف الشهري / Teeth cleaning · Dr. Nouf Al-Shehri | الانتظار طويل، جلست 40 دقيقة بعد موعدي، والتلميع ما انعمل. / A long wait, 40 minutes after my time, and the polishing wasn’t done. | none (the refund link shows only on the Awaiting tab) | Reply · Report · ⋯ |
| Review · Mohammed | محمد ق. / Mohammed Q. | مق / MQ | 5 | 3 رجب → 12 Dec | خطة علاج الركبة · د. خالد المطيري / Knee treatment plan · Dr. Khalid Al-Mutairi | د. خالد شرح الخطة بوضوح، والأسعار كانت واضحة من البداية في التطبيق. / Dr. Khalid explained the plan clearly and prices were clear from the start in the app. | ردّ مستشفى طيبة · 3 رجب — نورتنا يا محمد، ونتمنى لك شفاء عاجل. الجلسات ماشية على الخطة إن شاء الله. / Taiba Hospital replied · 3 Rajab — Thank you, Mohammed. We wish you a speedy recovery; your sessions are on track. | Edit reply · Report · ⋯ |
| Review · Reem | ريم ع. / Reem A. | رع / RA | 3 | 2 رجب → 11 Dec | كشف أطفال · د. فيصل العمري / Paediatrics consultation · Dr. Faisal Al-Omari | انلغى الموعد من عندهم، بس رجعوا لي المبلغ بسرعة. / They cancelled the appointment, but refunded me quickly. | ردّ مستشفى طيبة · 2 رجب — نعتذر منك يا ريم، الدكتور اعتذر لظرف طارئ. حجزنا لك أولوية بالموعد الجاي. / … We’re sorry, Reem; the doctor had an emergency. You have priority for the next slot. | Edit reply · Report · ⋯ |
| Review · Layla | ليلى ح. / Layla H. | لح / LH | 4 | 2 رجب → 11 Dec | رنين مغناطيسي للركبة / Knee MRI (**no practitioner**) | المكان نظيف والفني محترف، بس الاستقبال كان زحمة. / Clean place and a professional technician, but reception was crowded. | ردّ مستشفى طيبة · 2 رجب — شكرًا يا ليلى، وصلت ملاحظتك عن الاستقبال وزدنا موظف وقت الذروة. / … Thanks, Layla. We’ve added a receptionist at peak times. | Edit reply · Report · ⋯ |

- **Not drawn on any card:**
  - per-review aspect scores
  - booking or visit id
  - a "verified visit" badge
  - status badges on the All tab
  - Gregorian date
  - year
  - the reply time (only the reply date)

**Behaviour / rules visible**
- **Reply (primary)** opens the inline Composer; see the Awaiting tab. The overlay Dialog Reply also exists.
- **Edit reply** exists only on replied reviews.
- **⋯** opens Menu · Review: Reply / Edit reply / Delete reply / Report / Copy link.
- **Report** opens Dialog · Report.
- **Rule note:** a provider can't delete a review, only report it (byDoctor.note).
- **Show more** loads more items in place. There is no pagination.

**Defects / inconsistencies**
1. **The rating mean does not match.** The distribution 892/241/78/41/32 sums to **1,284** ✓, but the weighted mean = (4460+964+234+82+32)/1284 = **5772/1284 = 4.495 → 4.5, not 4.6**.
   - To show 4.6 the counts need to move toward 5★. For example, 5★ 960 / 4★ 210 / 3★ 52 / 2★ 32 / 1★ 30 (sum 1,284; mean 4.597 → 4.6). Bar ratios must follow.
2. The by-doctor counts sum to **929 of 1,284**. The other 355 are presumably lab/imaging/no-practitioner reviews, which is plausible: Layla's MRI and Noura's lab review have no doctor. The page gives no note. The by-doctor weighted mean is 4.60.
3. Bar ratios are OK: 892/1284 = .695 (drawn .69), 241 = .188 (.19), 78 = .061 (.06), 41 = .032 (.03), 32 = .025 (drawn .03, rounded up). The aspect bars are value/5 ✓ (.96/.94/.84/.90).
4. The brief asked for a **branch filter**: none is drawn, and there is no branch anywhere on the page.
5. **No pager**, only Show more.
6. **No verified badge, booking id, Gregorian date or character limit** anywhere.
7. **Dr. Majed Al-Otaibi** (Reported tab, Abdullah) does not appear in the by-doctor list, and neither does Internal medicine. The list is only the top 6, but it is not titled that way.
8. The 768 frames drop the **sort** select, so sort is not reachable at tablet size.
9. The sidebar counter `2` = Awaiting count ✓. The rail at 768 has no counter, the same as earlier waves.
10. The stars and aspect bars use the warning/amber tone, not gold ✓ (gold = offers only).
11. Button order: AR primary «رد» is rightmost ✓. EN puts Reply first (left), so EN is primary-first on review rows, but EN dialogs use primary-last. See the Overlays section.

---

### Awaiting reply (AR 1440 2013:1096 / AR 768 2013:1754 / EN 1440 2017:5606 / EN 768 2017:6352)

**Layout**
- Tabs (Awaiting active), then an **Info Alert** (info-soft, info border, `info-circle`, full width), then 2 review cards stacked full width.
- There is no summary, no filters and no by-doctor card.
- **Salma card**: the review plus an inline **Composer** (bordered radius-lg box, 12 padding, 10 gap), containing:
  - Suggestions row: caption label + 3 Outline sm quick-reply buttons.
  - Textarea, full width, 96 high, filled.
  - Choice Row: Checkbox (checked) + label + description.
  - Composer actions: Outline sm «إلغاء» + Default sm «انشر الرد» with a `send-2` icon.
- **Fahd card**: review, then the **Linked refund** Alert (default/neutral tone, card bg, border, info-style icon), then the actions row Reply · Report · ⋯.
- The date caption adds the reply window: `4 رجب · باقي 43 ساعة للرد`.
- **768**: identical content, 24 padding, cards 656 wide. The AR 768 and EN 768 design context matched 1440 word for word.

**DS components seen**
- Tabs
- Alert (Info) and Alert (default) for the linked refund
- Card, Avatar
- Button Outline sm ×4 (chips + Cancel), Default sm with icon (Post reply, Reply), Outline sm with icon (Report)
- Icon Button ⋯
- Textarea (Filled)
- Choice Row + Checkbox (Checked)

**Icons**
- `info-circle` on the guide
- `send-2` on Post reply
- `message-text`, `warning-2`, `more`, `star-1`
- The linked-refund icon asset (7c4c…) is the same one as the Report-dialog note. It reads as an info icon; the exact name was not exposed.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| awaiting.guide | ردك يطلع للكل في نبضي. خلّه قصير ومحترم، وبدون أي معلومة طبية أو شخصية عن المريض. | Your reply is public on Nabdi. Keep it short and polite, with no medical or personal details about the patient. |
| awaiting.window | {date} · باقي {h} ساعة للرد | {date} · {h} h left to reply |
| awaiting.window.salma | 4 رجب · باقي 43 ساعة للرد | 4 Rajab · 43 h left to reply |
| awaiting.window.fahd | 3 رجب · باقي 20 ساعة للرد | 3 Rajab · 20 h left to reply |
| composer.quickLabel | ردود جاهزة: | Quick replies: |
| composer.quick.thanks | شكر | Thanks |
| composer.quick.apology | اعتذار | Apology |
| composer.quick.followUp | بنتواصل معك | We’ll follow up |
| composer.draft.salma | الله يعافيك يا سلمى، نورتينا. وصّلنا شكرك لمنى، ونتمنى لك الشفاء العاجل. | Thank you, Salma. We’ve passed your thanks to Mona and wish you a quick recovery. |
| composer.notify.label | بلّغ المريضة إن فيه رد | Let the patient know there’s a reply |
| composer.notify.desc | إشعار بتطبيق نبضي | Nabdi app notification |
| composer.cancel | إلغاء | Cancel |
| composer.post | انشر الرد | Post reply |
| linkedRefund.fahd | مرتبط بطلب استرداد 100.00 ر.س وافقتوا عليه (قيد الإرجاع). تقدر تذكره بردّك. | Linked to a SAR 100.00 refund you approved (refunding). You can mention it in your reply. |

**Data seen**
- Salma S.: 5★, 4 Rajab (13 Dec), 43 h left.
- Fahd S.: 2★, 3 Rajab (12 Dec), 20 h left.
  - Linked refund **SAR 100.00 = 10000 halalas**, status approved / refunding («قيد الإرجاع»).
  - This should tie to the Finance › Refunds row for Fahd (teeth cleaning, polishing not done).
- Both cards match the "Awaiting your reply 2" stat ✓.

**Behaviour / rules visible**
- The reply window is a countdown in hours. Both values are consistent with a **48 h window**:
  - Salma was posted today, about 5 h ago.
  - Fahd was posted yesterday, about 28 h ago.
  - **The window length itself is never stated in the copy.**
- A quick-reply chip fills the Textarea.
- Notify-patient is checked by default and goes through the Nabdi app only.
- Post reply leads to Toast «انتشر ردك».
- Cancel closes the composer.
- Fahd shows the refund context, with no link or button to open the refund.

**Defects / inconsistencies**
1. **AR Suggestions row order is wrong.** The label «ردود جاهزة:» renders **leftmost**, after the chips: right→left reads بنتواصل معك · اعتذار · شكر · ردود جاهزة:. The label should lead on the right. EN is correct (label first).
2. AR Composer actions sit at the **left (end)** edge, while the review-actions rows sit at the right (start) edge. Inside the pair the primary is rightmost ✓. This is inconsistent placement within one card.
3. The gendered AR «بلّغ المريضة» (Salma) is fine, but the dialog uses «بلّغ المريض». In code it needs a gender-aware string or a neutral wording.
4. The Linked refund is copy only: no link to the refund and no refund id.
5. There is no character counter or limit on the Textarea.
6. Notify goes through the app only. The memory rule "never app-only to patients" (v15.4) concerns results/invoices. Here it is a notification about a public reply, so it is probably acceptable; flag it for the user to confirm.

---

### Reported (AR 1440 2014:2216 / AR 768 2014:2725 / EN 1440 2017:6962 / EN 768 2017:7692)

**Layout**
- Tabs (Reported active).
- **Report policy card** (24 padding):
  - title + `shield-tick` 20
  - 4 policy points, each with `tick-circle` 16
  - a muted footnote
- Then 3 reported cards, full width.
- **Card top row**: Person (avatar + name + `service · doctor`) · status **Badge Soft** · Review meta (stars + date).
  - AR: Person right, badge in the middle, meta left. EN mirrors.
- Then the review text, then a caption line `Reason … · reported … [· answer expected …]`.
- Then an optional **Nabdi note** block (muted bg, radius-lg): Label «رد فريق نبضي / Nabdi team» above the body.
- Then an optional actions row.
- The Removed review text is drawn at **opacity 50 %**.
- **768 was not read** (rate limit). Expect the same copy at 24 padding.

**DS components seen**
- Card
- Badge Soft: Warning / Success / Secondary
- Avatar
- Button Outline sm with icon (Withdraw), Default sm with icon (Reply)
- Raw icon rows

**Icons**
- `shield-tick`, `tick-circle`, `star-1`
- `refresh` on Withdraw report (component list shows Icon/refresh)
- `message-text` on Reply

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| policy.title | متى نشيل التقييم؟ | When do we remove a review? |
| policy.offensive | فيه ألفاظ مسيئة أو تهديد | Offensive language or threats |
| policy.notReal | مو من زيارة حقيقية | Not from a real visit |
| policy.personal | فيه معلومات شخصية أو طبية عن أحد | Personal or medical details about someone |
| policy.spam | إعلان أو سبام | Ads or spam |
| policy.footnote | التقييم السلبي لحاله مو سبب للحذف. نراجع كل بلاغ خلال يومين عمل، والتقييم يظل ظاهر لين نقرر. | A negative rating alone isn’t a reason to remove. We review every report within 2 working days, and the review stays visible until we decide. |
| reported.status.review | قيد المراجعة | Under review |
| reported.status.removed | انحذف | Removed |
| reported.status.declined | انرفض البلاغ · التقييم باقي | Report declined · review stays |
| reported.reasonLine | السبب: {reason} · بلّغتوا {date} | Reason: {reason} · reported {date} |
| reported.expected | الرد المتوقع خلال يومين عمل | answer expected within 2 working days |
| reported.nabdiNote | رد فريق نبضي | Nabdi team |
| reported.withdraw | اسحب البلاغ | Withdraw report |
| reported.reply | رد | Reply |
| reason.offensive (line) | ألفاظ مسيئة | offensive language |
| reason.notReal (line) | مو زيارة حقيقية | not a real visit |
| reason.incorrect (line) | معلومات غير صحيحة | incorrect information |

**Data seen**

| layer | patient AR / EN | initials | ★ | review date | service · doctor | status (tone) | text | reason line | Nabdi note | action |
|---|---|---|---|---|---|---|---|---|---|---|
| Reported · Abdullah | عبدالله م. / Abdullah M. | عم / AM | 1 | 2 رجب (11 Dec) | كشف باطنية · د. ماجد العتيبي / Internal medicine visit · Dr. Majed Al-Otaibi | قيد المراجعة / Under review (**Warning** soft) | [نص فيه ألفاظ مسيئة — مخفي جزئيًا] ... الدكتور ما يفهم شي. / [Contains offensive language — partly hidden] ... the doctor knows nothing. | السبب: ألفاظ مسيئة · بلّغتوا 3 رجب · الرد المتوقع خلال يومين عمل / Reason: offensive language · reported 3 Rajab · answer expected within 2 working days | none | Withdraw report (Outline) |
| Reported · Unknown | مستخدم نبضي / Nabdi user | **مج / NU** | 1 | 25 جمادى الآخرة / 25 Jumada II | ما فيه زيارة مسجلة / No recorded visit | انحذف / Removed (**Success** soft) | أسوأ مستشفى، لا أحد يروح له. / Worst hospital, nobody should go there. (50 % opacity) | السبب: مو زيارة حقيقية · بلّغتوا 25 جمادى الآخرة / Reason: not a real visit · reported 25 Jumada II | تأكدنا إن ما فيه أي حجز أو زيارة لهالحساب عندكم، وشلنا التقييم. / We confirmed this account had no booking or visit with you, and removed the review. | none |
| Reported · Noura | نورة ب. / Noura B. | نب / NB | 2 | 20 جمادى الآخرة / 20 Jumada II | تحاليل دم · المختبر / Blood tests · Lab | انرفض البلاغ · التقييم باقي / Report declined · review stays (**Secondary** soft) | النتائج تأخرت يومين عن الموعد اللي قالوه، واضطريت أتصل أكثر من مرة. / Results came two days later than promised, and I had to call more than once. | السبب: معلومات غير صحيحة · بلّغتوا 21 جمادى الآخرة / Reason: incorrect information · reported 21 Jumada II | التقييم يوصف تجربة المريضة ومافيه مخالفة لسياسة نبضي. تقدرون تردّون عليه وتوضحون. / The review describes the patient’s own experience and breaks no Nabdi policy. You can reply to clarify. | Reply (Default) |

**Behaviour / rules visible**
- **Withdraw** only appears while the report is Under review. It leads to Toast "withdrawn", which was not read.
- **Declined** offers Reply.
- **Removed** has no action and the text is dimmed.
- "Under Nabdi review 1" = Abdullah ✓.

**Defects / inconsistencies**
1. **The reason sets do not match.** The Reported list uses «معلومات غير صحيحة / incorrect information» (Noura), but that reason is **not in the Report dialog** (Offensive / Not real / Personal / Spam / Other) or in the policy list.
2. The AR initials «مج» for «مستخدم نبضي» do not derive from the name; it was probably meant as «مجهول». EN uses `NU`. Pick one rule, e.g. an icon avatar for unknown users.
3. Removed uses the **Success** tone: green on the provider's side reads as "good for you". OK as a choice, but note it.
4. Withdraw uses the `refresh` icon, which is semantically odd; undo or arrow-back would fit better.
5. The Withdraw / Reply rows have no ⋯ menu, unlike the All tab (fine).
6. No Gregorian dates and no years. The Jumada II dates are in the previous month.

---

### States (Loading AR 2015:3408 / EN 2017:8285 · Empty AR 2015:3971 / EN 2017:9004 · Error AR 2015:4352 / EN 2017:9623) — 1440 only

**Layout**
- **Loading** (from metadata, not read):
  - Tabs row stays.
  - "Summary · loading" ×3 cards (362.67 × 188).
  - "Review · loading" ×3 (1120 × 154), each with an avatar circle + 200×30 text skeleton.
  - No filters and no by-doctor skeleton.
- **Empty**
  - Tabs, then one card (1120 × 368, py 64) holding the DS **Empty** (360 wide):
    - icon wrap primary-soft with `star-1` 24
    - Title 18
    - body
    - a Default 36 button
- **Error**
  - Tabs, then a card (py 64, gap 16):
    - 56 destructive-soft circle with `danger` 28
    - Title, body
    - two 36 buttons: Outline «كلّم الدعم» (`headphone`) + Default «جرّب مرة ثانية» (`refresh`)
  - AR: Support left, Retry right. EN: Try again, then Contact support.

**Copy table**

| proposed key | AR | EN |
|---|---|---|
| empty.title | لسا ما جاكم تقييمات | No reviews yet |
| empty.body | بعد كل زيارة عن طريق نبضي، نطلب من المريض يقيّم تجربته. أول ما يوصل تقييم، يطلع لك هنا وتقدر ترد عليه. | After every visit through Nabdi, we ask the patient to rate it. As soon as a review comes in, it shows here and you can reply. |
| empty.cta | شوف ملفك في نبضي | View your Nabdi profile |
| error.title | ما قدرنا نجيب التقييمات | We couldn’t load your reviews |
| error.body | صار خلل بالاتصال، والتقييمات والردود محفوظة. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. | A connection problem; reviews and replies are safe. Try again, and if it keeps happening, contact support. |
| error.retry | جرّب مرة ثانية | Try again |
| error.support | كلّم الدعم | Contact support |

**Defects**
- The **EN Error** actions put the primary FIRST (Try again, Contact support). That breaks "EN primary last", which the EN dialogs follow. AR is correct (primary rightmost).
- Empty/Error text layers export `whitespace-nowrap`. The Empty instance is 238 high, so it probably wraps in Figma; in code it must wrap inside the 360 column.
- Empty/Error replace the summary as well, so the whole page is empty. That is fine for "no reviews ever".

---

#### Reviews overlays

### Dialog · Reply (AR 2015:2529 / EN 2017:10238) — 512×574 AR / 512×560 EN

**Layout**
- Header: Close icon button 32 (`nabdi-x`) + title / subtitle. AR: close left. EN: close right.
- Body (gap 16):
  - Review quote (muted, radius-lg): stars + text
  - Field label + Textarea (96) + helper
  - Choice Row + Checkbox (checked)
  - Info Alert
- Footer: Outline 36 Cancel + Default 36 Post reply.
  - AR: group at the left, primary right of Cancel.
  - EN: justify-end, primary last ✓.

**DS components seen**: Dialog (Shadow/lg, radius-xl, 24 padding), Icon Button, Textarea, Choice Row / Checkbox, Alert Info, Button default size.

| proposed key | AR | EN |
|---|---|---|
| replyDialog.title | رد على فهد س. | Reply to Fahd S. |
| replyDialog.sub | تنظيف أسنان · د. نوف الشهري · 3 رجب | Teeth cleaning · Dr. Nouf Al-Shehri · 3 Rajab |
| replyDialog.quote | الانتظار طويل، جلست 40 دقيقة بعد موعدي، والتلميع ما انعمل. | A long wait, 40 minutes after my time, and the polishing wasn’t done. |
| replyDialog.label | ردك | Your reply |
| replyDialog.draft | نعتذر لك يا فهد عن الانتظار. رجّعنا لك 100 ريال عن التلميع، ويسعدنا نكمله لك بدون رسوم. | Sorry about the wait, Fahd. We’ve refunded SAR 100 for the polishing and would be glad to finish it at no charge. |
| replyDialog.helper | يطلع للكل في نبضي باسم المستشفى | Shown publicly on Nabdi under the hospital name |
| replyDialog.notify | بلّغ المريض إن فيه رد | Let the patient know there’s a reply |
| replyDialog.notifyDesc | إشعار بتطبيق نبضي | Nabdi app notification |
| replyDialog.note | لا تذكر أي تشخيص أو علاج أو بيانات شخصية. تقدر تعدّل ردك أو تحذفه بعدين. | Don’t mention any diagnosis, treatment or personal details. You can edit or delete your reply later. |
| replyDialog.cancel | إلغاء | Cancel |
| replyDialog.post | انشر الرد | Post reply |

**Defects**
- The draft says the refund is **done** («رجّعنا لك 100 ريال» / "We’ve refunded SAR 100"), but the linked refund status is **refunding / قيد الإرجاع**.
- The draft writes «100 ريال» / "SAR 100" while the alert writes 100.00 ر.س. Use the same money format.
- There is no character counter.
- The **Dialog Reply duplicates the inline Composer**, and both are drawn. The code needs one rule for when each is used, e.g. the Composer on the Awaiting tab and the Dialog from All / ⋯.

### Dialog · Report (AR 2015:2663 / EN 2017:10309) — 512×518 AR / 512×500 EN

**Layout**
- Header like the Reply dialog.
- Body: RadioGroup of 5 Choice Rows (Radio, first selected), then Field label + **Input** (not Textarea), then a neutral Alert (icon 7c4c…).
- Footer: Cancel + Default «أرسل البلاغ / Send report».

| proposed key | AR | EN |
|---|---|---|
| reportDialog.title | بلّغ عن تقييم | Report a review |
| reportDialog.sub | عبدالله م. · كشف باطنية · 2 رجب | Abdullah M. · Internal medicine · 2 Rajab |
| reportDialog.group | وش المشكلة؟ | What’s wrong with it? |
| reportReason.offensive | ألفاظ مسيئة أو تهديد | Offensive language or threats |
| reportReason.notReal | مو من زيارة حقيقية | Not from a real visit |
| reportReason.personal | فيه معلومات شخصية أو طبية | Has personal or medical details |
| reportReason.spam | إعلان أو سبام | Ads or spam |
| reportReason.other | سبب ثاني | Something else |
| reportDialog.detailsLabel | تفاصيل (اختياري) | Details (optional) |
| reportDialog.detailsValue | فيه شتيمة مباشرة للدكتور | Direct insult to the doctor |
| reportDialog.note | نراجع البلاغ خلال يومين عمل، والتقييم يظل ظاهر لين نقرر. | We review it within 2 working days; the review stays visible until we decide. |
| reportDialog.cancel | إلغاء | Cancel |
| reportDialog.send | أرسل البلاغ | Send report |

**Defects**
- The reason list has no "incorrect information", which the Reported list uses (Noura).
- The personal-details wording differs from the policy card: dialog «فيه معلومات شخصية أو طبية» vs policy «… عن أحد».
- "Other" has no extra required field. Details is optional even when "Something else" is chosen; there should probably be a rule that Details is required for Other.

### Alert · Delete reply (AR 2015:2849 / EN 2017:10413) — 440×166 AR / 440×180 EN

| proposed key | AR | EN |
|---|---|---|
| deleteReply.title | تحذف ردك على ريم ع.؟ | Delete your reply to Reem A.? |
| deleteReply.body | ينشال الرد من نبضي، والتقييم يرجع لقائمة «بانتظار الرد». | The reply comes off Nabdi and the review goes back to Awaiting reply. |
| deleteReply.back | تراجع | Back |
| deleteReply.confirm | احذف الرد | Delete reply |

- AlertDialog with no close X. Outline + **Destructive** 36 buttons. AR: destructive right of Back; EN: destructive last ✓.
- Rule: deleting a reply moves the review back to Awaiting. **The 48 h window does not say what happens after a delete; this is unstated.**

### Menu · Review (AR 2015:3143 / EN 2017:10441) — 224×170

| item | AR | EN | icon |
|---|---|---|---|
| Item · Reply | رد | Reply | message-text |
| Item · Edit reply | عدّل الرد | Edit reply | edit-2 |
| Item · Delete reply | احذف الرد | Delete reply | trash |
| Item · Report | بلّغ | Report | warning-2 |
| Item · Copy link | انسخ الرابط | Copy link | link |

- DS Menu Item rows, 32 high. AR icon on the right, EN icon on the left.

**Defects**
- **«احذف الرد / Delete reply» is not styled Destructive**: it uses popover-foreground, while the Menu Item description says Destructive = text-destructive.
- There is no separator before it.
- The menu shows Reply and Edit/Delete together. The code must filter by state: no reply means Reply only; a reply means Edit/Delete.

### Toasts (DS Toast 360 wide; AR 76 high / EN 68 high)

| toast | AR id / EN id | tone (icon wrap) | title AR / EN | body AR / EN |
|---|---|---|---|---|
| reply | 2015:3310 / 2017:10523 | success (`tick-circle`) | انتشر ردك / Reply posted | بلّغنا المريض بتطبيق نبضي / The patient was notified in the Nabdi app |
| report | 2015:3338 / 2017:10550 | info (`info-circle`) | وصلنا بلاغك / Report received | نراجعه خلال يومين عمل / We’ll review it within 2 working days |
| deleted | 2015:3360 / 2017:10577 | success (`tick-circle`) | انحذف الرد / Reply deleted | رجع التقييم لـ«بانتظار الرد» / The review is back in Awaiting reply |
| link | 2015:3382 / 2017:10593 | success (`tick-circle`) | انتسخ الرابط / **EN not read (rate limit)** | رابط التقييم في نبضي / **EN not read** |
| withdrawn | 2015:3404 / 2017:10609 | **not read** | **not read** | **not read** |

- Toast description: Sonner, bottom-end desktop, 5 s, errors stay. AR: icon on the right. EN: icon on the left.
- The reply toast body assumes notify was checked; it needs a variant for when the box is unchecked.

---

#### Screenshots saved (pass D)

All files are in `C:/Users/MIRO/AppData/Local/Temp/claude/s/831781336439/scratchpad/map5/figma/`.

**Saved**
- `reviews-all-ar-1440.png`, `reviews-all-ar-768.png`, `reviews-all-en-1440.png`, `reviews-all-en-768.png`
- `reviews-awaiting-ar-1440.png`, `reviews-awaiting-ar-768.png`, `reviews-awaiting-en-1440.png`, `reviews-awaiting-en-768.png`

**NOT saved** (Figma MCP rate limit)
- `reviews-reported-{ar,en}-{1440,768}.png`
- `reviews-states-{loading,empty,error}-{ar,en}.png`
  - Note: the existing `states-empty-ar.png` / `states-empty-en.png` in that folder belong to another pass, not Reviews.
- `overlay-review-reply-{ar,en}.png`, `overlay-review-report-{ar,en}.png`, `overlay-review-delete-reply-{ar,en}.png`, `overlay-review-menu-{ar,en}.png`
- `overlay-toast-review-*.png`

#### 2.4 addendum · toasts read after the call cap (lead)
| toast | AR id / EN id | tone (icon) | title AR / EN | body AR / EN |
|---|---|---|---|---|
| link | 2015:3382 / 2017:10593 | success (`tick-circle`) | انتسخ الرابط / Link copied | رابط التقييم في نبضي / Link to the review on Nabdi |
| withdrawn | 2015:3404 / 2017:10609 | info (`info-circle`) | سحبت البلاغ / Report withdrawn | التقييم باقي زي ما هو / The review stays as it is |

Reported 768 (2014:2725 / 2017:7692): screenshot checked (`reviews-reported-{ar,en}-768.png`): same copy and card order as 1440, one column at 24 padding, the policy card full width; the status badge sits between the person and the stars as at 1440. Reviews Loading AR: screenshot `reviews-states-loading-ar.png` (tabs + 3 summary skeleton cards + 3 review skeleton cards, as described from metadata).

---

## 5. Data model (lead-owned; `repo.js` COLLECTIONS + `data/seed`)

### 5.1 `payments` (exists; D1 widens it, Wave 2 + Wave 4 rows keep their fields)
```
{ id NB-P-####, branchId, source: 'clinic'|'home-care'|'case', bookingId?, caseId?, visitId?, planId?, sessionNo?,
  patientId, doctorId?|practitionerId?, serviceId?, label{ar,en}? (filled rows),
  channel: nabdi|online|walkin, payment: online|clinic, method: mada|card|applePay|tamara|cash|null, instalments?,
  gateway: myfatoorah|tamara|clinic, gatewayRef 'MF-########'|'TM-#######'|'CASH-####',
  amountHalalas, status: pending|paid|failed|void, paidAt, receivedBy?,
  lines[{ no, serviceId, label{ar,en}, qty, unitHalalas, amountHalalas, confirmedAt, settleWeek, refundedHalalas }],
  confirmedAt (single-session rows) , settleWeek (Sunday ISO, null while held; = Wave 4 `weekStart`),
  breakdown (commission.breakdown of the gross; existing), invoiceId, refunds[refund ids], filled? }
```
- One row per money movement **in**. A failed attempt is its own row (`status 'failed'`, no invoice), as drawn (Layla MF-88408221).
- Settlement line = a confirmed single-session payment or one confirmed `lines[]` item, `payment: 'online'` (clinic-paid lines never touch the settlement: `splitForSettlement`).
- `gatewayRef` is what the Payments table shows in «رقم العملية» (Figma shows MF-/TM-/CASH-, never NB-P-).

### 5.2 `refunds` (new) and `refundRequests` (new)
```
refunds:        { id RF-####, paymentId, invoiceId, creditNoteId, branchId, patientId, amountHalalas, kind: full|partial,
                  reason (key), note?, by (userId | 'auto' | 'nabdi'), requestId?, auto: bool, causedBy: provider|patient,
                  effect{ amount, commissionReturned, feeKept, providerCost } (refundEffect), status: refunding|done,
                  createdAt, doneAt (paid out; decides the settlement week), etaText key (mada 5–10 wd · tamara 3 wd) }
refundRequests: { id RQ-####, paymentId, invoiceId, patientId, branchId, amountHalalas, reasonText{ar,en} (patient's words),
                  requestedAt, dueAt (= +48 h), status: awaiting|approved|declined|disputed|nabdi-approved|nabdi-declined|auto,
                  decidedAt, decidedBy, declineReason, declineMessage{ar,en}?, refundId?, dispute{ at, dueAt (+2 working days), outcome } }
```
Card status badge (Payments tab): awaiting → «تنتظر ردك» Warning · refund `refunding` → «قيد الإرجاع» Info · refund `done` → «رجعت» Success. Declined / disputed requests: not drawn; recommend «رفضتها» Secondary / «عند نبضي» Info (builder copy, list).

### 5.3 `transfers` (new) — the weekly payout record (numbers are computed, never stored)
`{ id = weekStart (Sun ISO), closedAt (Sat 23:59 +03), checkedAt, sentAt, ref 'TRF-1448-0704-7731', reachedAt|null, bank{ name, last4 } (snapshot of the verified account at sending), issue[]? }`. Week row status: no transfer + week not closed → `collecting`; `sentAt` today and no `reachedAt` → `paying-today` («تنصرف اليوم»); `reachedAt` → `paid` («انصرفت»). `TRF-<Hijri year>-<MMDD of the Hijri payday>-####`.

### 5.4 `invoices` (new) and `creditNotes`
`invoices: { id INV-1448-#####, type 'simplified', branchId, paymentId, patientId, caseId?, bookingId?, visitId?, issuedAt, lines[{ label{ar,en}, qty, unitHalalas, totalHalalas }], totalHalalas, vatHalalas (= vatFromGross), status: paid|partly-refunded|refunded, sends[{ at, channels[], by }], qrPlaceholder: true }`. Issued **automatically by the payment write** (seed, `pay-simulate`, `pay-cash`, home-care prepay), never by hand. The seller block reads `org` + branch (D8). `creditNotes: { id CN-1448-#####, invoiceId, refundId, amountHalalas, vatHalalas, issuedAt }` (D10).

### 5.5 `nabdiInvoices` (new, D5)
`{ id 'NB-INV-1448-06' (Hijri month), month {y,m}, amountHalalas (computed at close = 10% of Nabdi pay-at-clinic payments of the month, VAT incl.? see §12.1 Q5), deductWeek (Sunday ISO of the payday it comes off: 2026-12-20 = 11 Rajab), status: open|deducted }`.

### 5.6 `settlementIssues` (new)
`{ id IS-####, weekStart, type: missing-session|wrong-amount|refund|other, details, by, at, status: open|answered, dueAt (+1 working day) }` + outbox / notification line (Wave 6 shows it).

### 5.7 `reviews` (new) + `reviewStats` (D11)
```
reviews: { id RV-####, branchId, patientId|null (anonymous «مستخدم نبضي»), verified: bool, source{ kind: booking|visit|case, id }|null,
           doctorId?|practitionerId?, serviceId?, serviceLabel{ar,en}, rating 1–5, aspects{ manner, cleanliness, punctuality, priceClarity } (1–5, stored, not drawn per card),
           text{ar,en}, createdAt, replyDueAt (= createdAt + 48 h),
           status: 'awaiting-reply'|'replied' (kept in step for counts.js), hidden: bool (removed by Nabdi),
           reply{ text{ar,en}|string, by, at, editedAt?, notify: bool }|null,
           report{ reason: offensive|not-real|personal|spam|other, details, by, at, dueAt (+2 working days),
                   status: under-review|removed|declined|withdrawn, decidedAt, note{ar,en} }|null,
           linkedRefundId?, partialMask?: bool (Abdullah: offensive words masked by Nabdi) }
reviewStats (object collection): { avg 4.6, count 1284, dist{5:892,4:241,3:78,2:41,1:32}, aspects{ manner 4.8, cleanliness 4.7, punctuality 4.2, priceClarity 4.5 },
           replyRatePct 92, avgReplyHours 5, byPractitioner[{ userId|practitionerId, specialty{ar,en}, avg, count }], asOf }
```
- The summary reads `reviewStats` + live deltas (a new reply changes "awaiting" / "under review" counts, which are **computed from `reviews`**: 2 and 1 in the seed). Reply rate / avg time stay snapshot values (not computable from 8 seeded reviews). Recommend `reviewStats` = a key in `settings`-like object collection `reviewStats.json`.
- Reviewer name rule (D21): «سلمى ش.» = first name + first letter of the family name (without «ال») + «.»; EN "Salma S.". Initials = first + family first letters («سش» / "SS").

### 5.8 Outbox kinds (mock, exists)
`invoice-sent { invoiceId, channels }`, `refund-approved`, `refund-declined { reason, message }`, `refund-sent`, `refund-auto`, `settlement-issue`, `review-reply-notify { reviewId }` (app), `review-report`. Patient sends go through Wave 4 `notifyPatient(kind, patient, { channels })` (never app-only; SMS fallback).

---

## 6. Seed (`scripts/seed/finance.mjs` + `scripts/seed/reviews.mjs`, run after core → bookings → schedule → homecare)

### 6.1 Weeks (D2/D3): targets per week (Sun→Sat, Riyadh), settled online lines only
| Week | Gregorian | Sessions | Value | Status (transfer) | Composition |
|---|---|---|---|---|---|
| w1 4–10 Rajab | 13–19 Dec | computed (Figma 38) | computed (Figma 6,000.00) | collecting | today's confirmed lines only (home care 5 rows 1,450.00 + today's done online bookings + case sessions confirmed in the demo). **Do not fill** (D7). |
| w0 26 JII–3 Rajab | 6–12 Dec | 146 | 21,560.00 | paying-today; closed Sat 3 Rajab 11:59 PM, checked Sun 6:00 AM, sent Sun 9:00 AM TRF-1448-0704-7731 | 18 home-care rows (3,740.00) + payment rows for the 10–12 Dec done online bookings (D1; 2,920.00 Nabdi + 1,150.00 own-online) + named lines §6.2 + filled Nabdi rows to reach 146 / 21,560.00 |
| wm1 19–25 JII | 29 Nov–5 Dec | 131 | 19,840.00 | paid | 11 home-care rows (1,910.00) + filled |
| wm2 12–18 JII | 22–28 Nov | 124 | 18,200.00 | paid | 8 home-care (1,430.00) + filled; refunds −410.00 (D4 computed from seeded refunds) |
| wm3 5–11 JII | 15–21 Nov | 118 | 17,320.00 | paid | 5 home-care (900.00) + filled; refunds −500.00 |
| wm4 28 JI–4 JII | 8–14 Nov | 109 | 16,480.00 | paid | 4 home-care (720.00) + filled |
| (older) 1 Nov week | | | | paid | the existing NB-HV row of 2026-11-01 (180.00); not on the 6-week list |

Refund seed for wm2 / wm3 (D4): seed refunds whose providerCost sums to 410.00 and 500.00 (e.g. wm2: 2 × 205.00 … builder-free; lead picks rows) so the drawn values hold under the D4 rule. 1,230.00 «آخر 30 يوم» then = Σ over 13 Nov–13 Dec computed (wm3 partly outside: **INCONSISTENT** by window; log).

### 6.2 The 8 drawn settlement-detail lines (w0, page 2 of «يعرض 8 من 146»)
| Patient (seed) | Date | Service | Value | Source |
|---|---|---|---|---|
| Abdulrahman Al-Otaibi p-215006 | 3 Rajab | physio session · home | 180.00 | Wave 4 plan CP-0112 session done 3 Rajab if it exists, else filled |
| Mohammed Al-Qahtani p-211507 | 3 Rajab | knee physio · session 1 | 180.00 | **conflict D9** (case is draft today) → seed as a **filled** line with label «علاج طبيعي للركبة · جلسة 1» on a separate earlier payment, or drop it and log. Recommend drop (name collision with the live case) |
| Fahd Al-Salmi p-215013 | 3 Rajab | teeth cleaning | 350.00 | booking payment (online, card), partly refunded 100.00 → status «استرداد جزئي» |
| Layla Al-Harbi (new) | 2 Rajab | knee MRI | 850.00 | Apple Pay, INV-1448-02411 (her failed card try MF-88408221 1:09 PM first) |
| Reem Al-Anazi (new) | 2 Rajab | paediatrics consultation (Dr. Faisal Al-Omari) | 200.00 | mada, refunded in full 3 Rajab (auto) → «مستردة» |
| Haya Al-Mutairi p-215001 | 1 Rajab | home nursing visit | 220.00 | see reconciliation below (seed: 3 Rajab, 300.00) |
| Khalid Al-Buqami p-215002 | 1 Rajab | physio session · home | 180.00 | Tamara, INV-1448-02409 |
| Salma Al-Shehri p-215007 | 28 JII | wound dressing · home | 160.00 | see reconciliation below (seed visits 150.00) |
Line order: newest first. Page size 8 (as drawn); pager computed (19 pages for 146).

**Reconciliation with Wave 4 visits (checked in `visits.json` / `services.json`)**: the drawn home-care lines don't match the seeded visits.
| Drawn | Seed |
|---|---|
| Abdulrahman physio · home 3 Rajab 180.00 | his plan visits are NB-HV-4795 (8 Dec = 28 JII, 180.00, done, NB-P-5435) and NB-HV-4820 (today, in session); none on 3 Rajab |
| Haya home nursing 1 Rajab 220.00 | NB-HV-4807 **3 Rajab** 13:00, `svc-hhc-nursing` **300.00** (220.00 is `svc-hhc-iv`) |
| Khalid physio · home 1 Rajab 180.00 (Tamara, INV-02409) | NB-HV-4801 **1 Rajab** 11:00, `svc-hhc-physio` **350.00**, mada |
| Salma wound dressing 28 JII 160.00 | NB-HV-4790 (26 JII) / NB-HV-4794 (**28 JII** = 8 Dec ✓ date) / 4799 (1 Rajab) / 4803 (3 Rajab): wound **150.00** (catalog 120.00, visit price 150.00) |
| Munira refund request: «تأخرت الزيارة ساعتين وألغيتها», INV-1448-02402 blood sample 150.00 | her NB-HV-4804 (3 Rajab 9:00) is **done**; no cancelled Munira visit exists |
| Saud INV-1448-02410 refunded 2 Rajab | NB-HV-4806 not-home 2 Rajab 17:30 (refund done 17:48) ✓ |
| Noura INV-1448-02417 4 Rajab 10:00 | NB-HV-4821 ✓ (prepaid, D1) · Abdulrahman INV-02416 9:30 = NB-HV-4820 ✓ |
Recommendation (**D23**, lead): **seed data wins** (Wave 4 is approved): invoices and settlement lines take the seeded visit's date, price and method (Khalid 350.00 mada 1 Rajab; Haya 300.00 3 Rajab; Salma 150.00), drawn payment methods (Apple Pay 02416 / 02411, Tamara 02409, card 02413) are set on the matching payment rows since Wave 4 only ever wrote mada. Munira's request points at her done NB-HV-4804 with the drawn reason kept: it is the patient's claim, and the provider may decline it, which is exactly the drawn Decline story «انسحبت العينة كاملة». Log every difference.

### 6.3 The 10 drawn invoices (Invoices tab, newest first, «يعرض 10 من 486»: total computed)
INV-1448-02417 Noura Al-Khalidi blood sample · home 4 Rajab 10:00 AM 150.00 mada Paid, sent SMS · WhatsApp (= NB-HV-4821 prepaid; payment MF-88412093 10:02) · 02416 Abdulrahman physio · home 4 Rajab 9:30 180.00 Apple Pay, app (MF-88411870 9:31) · 02415 Mohammed (D9: not seeded) · 02414 Sarah Al-Dosari (new) dermatology consultation 3 Rajab 11:20 AM 250.00 **Cash** «ما انرسلت» (CASH-0912, walk-in → no commission) · 02413 Fahd teeth cleaning 3 Rajab 10:00 AM 350.00 Card, partly refunded, SMS (refund MF-88409915 3 Rajab 3:05 PM −100.00) · 02412 Reem paediatrics 2 Rajab 6:40 PM 200.00 mada refunded, WhatsApp (refund MF-88409770 3 Rajab 9:10 AM) · 02411 Layla knee MRI 2 Rajab 1:15 PM 850.00 Apple Pay, app · Email · 02410 Saud Al-Shammari blood sample · home **2 Rajab 12:30 PM** (D10) 150.00 mada refunded (NB-HV-4806 not home), SMS · 02409 Khalid physio · home 1 Rajab 12:00 PM 180.00 Tamara, app · 02408 Haya home nursing 1 Rajab 11:00 AM 220.00 mada, SMS · WhatsApp.
Every other payment row gets an invoice numbered in issue-time order **below 02408** (so the drawn ten stay the newest); Munira's INV-1448-02402 (blood sample 150.00, mada) is one of them.

### 6.4 Refund requests (Payments tab cards, order as drawn)
| Req | Patient | Invoice | Amount | Patient's reason | State |
|---|---|---|---|---|---|
| RQ-1 | Munira Al-Ghamdi p-215003 | INV-1448-02402 (blood sample · home) | 150.00 | «تأخرت الزيارة ساعتين وألغيتها» | awaiting; requested 4 Rajab 8:40 AM, due 6 Rajab 8:40 AM |
| RQ-2 | Fahd Al-Salmi | INV-1448-02413 | 100.00 | «ما سوّينا التلميع المتفق عليه» | approved 3 Rajab by Sarah → refund RF refunding (card 5–10 wd) |
| RQ-3 | Reem Al-Anazi | INV-1448-02412 | 200.00 | «الطبيب اعتذر عن الموعد» | auto (provider caused) → refund done 3 Rajab (mada) |
Munira's request text vs Decline dialog («انسحبت العينة كاملة») contradicts: the dialog draft is just an example message (builder prefill empty; placeholder copy from the drawn text? no: leave the Textarea empty with the drawn text as **placeholder**, recommend).

### 6.5 Payment transactions (Payments tab, period «آخر 7 أيام», newest first; fix order D10): the 8 drawn rows map to §6.3 payments + Layla's failed try. Table lists payment rows **and** refund rows (negative, «استرداد» Warning) by time.

### 6.6 Nabdi invoice: Jumada II 1448 Nabdi pay-at-clinic filled rows totalling 12,650.00 → 1,265.00, `deductWeek 2026-12-20`.

### 6.7 Reviews (8 rows) + `reviewStats`
| Review | Patient | ★ | Created | Practitioner / service | Status |
|---|---|---|---|---|---|
| Salma | p-215007 | 5 | 4 Rajab 05:40 (→ «باقي 43 ساعة» at 10:40) | Mona (pr-mona) · home nursing (visit) | awaiting |
| Fahd | p-215013 | 2 | 3 Rajab 06:40 (→ 20 h) | Dr. Nouf Al-Dosari (D12) · teeth cleaning | awaiting, `linkedRefundId` = Fahd's refund |
| Mohammed | p-211507 | 5 | 3 Rajab | Dr. Khalid Al-Mutairi · knee treatment plan | replied 3 Rajab (case is draft today: **conflict**, D9; recommend keep: the review is on his consultation booking NB-B-4790) |
| Reem | new | 3 | 2 Rajab | Dr. Faisal Al-Omari · paediatrics | replied 2 Rajab |
| Layla | new | 4 | 2 Rajab | — (Knee MRI, no practitioner) | replied 2 Rajab |
| Abdullah M. | new | 1 | 2 Rajab | Dr. Majed Al-Otaibi · internal medicine | report under review (offensive, 3 Rajab), `partialMask` |
| Nabdi user | null | 1 | 25 JII | «ما فيه زيارة مسجلة» (`verified: false`) | report removed (not-real), hidden |
| Noura B. | new | 2 | 20 JII | Lab · blood tests | report declined (D13 other + «معلومات غير صحيحة», reported 21 JII) |
Copy of texts / replies / Nabdi notes: §2.4 tables (AR + EN stored as drawn).

---

## 7. Business rules

### 7.1 Settlement (flow `settlement`)
- Week = Sun 00:00 → Sat 23:59 Riyadh (`settlement.js` `settlementWeek`, `weekPaidOn`: today Sun 4 Rajab pays 6–12 Dec). Closes Sat 11:59 PM, paid Sunday.
- **Line states** (per single-session payment or plan line): `held` = paid online, not confirmed · `due` = confirmed (code / done) in week W → settles in W · refunded lines stay listed with their status («مستردة» / «استرداد جزئي»); the money effect comes through the refund row, not the line (as drawn: Reem still nets 175.00 on the line).
- **Week totals** (one helper `weekTotals(payments, refunds, nabdiInvoices, weekStart)`): sessions = count of due lines · value = Σ gross · commission / fee = Σ per-line `breakdown` (D3) · refunds = Σ providerCost of refunds paid out in the week (D4) · nabdiInvoice = invoice with `deductWeek` = this week (D5) · net = value − commission − fee − refunds − nabdiInvoice (`settlementNet`, extend with `nabdiInvoice`).
- Detail "Commission and fees" stat = commission + fee; "Refunds" sub «طلبين» = count of refunds in the week (ICU plural).
- Transfer timeline: 4 steps from `transfers` (closed → checked → sent with TRF → reaches within 1 working day). Current step = first without a timestamp. Badge «قيد التحويل» until `reachedAt`.
- **Copy fix**: detail stat sub «ينصرف اليوم» stays (Figma) although the transfer card says it reaches within a working day; log.
- Report an issue: never holds the transfer; reply within 1 working day; a confirmed difference is added to the next settlement (manual, not built).
- Bank: read-only `org.bank` (verified, masked). A pending change (Wave 6) keeps paying the old account until verified: the transfer snapshot shows the account actually used.

### 7.2 Commission, fee, VAT (brief §6b; `commission.js`, unit-tested)
- Prices include VAT 15%; VAT shown = `vatFromGross` (2,590 → 337.83; excl. 2,252.17). Commission and fee on the **gross incl. VAT** (as drawn: 259.00 / 64.75 → 2,266.25). No VAT-on-commission line (not drawn; **ask**, §12.1).
- Nabdi 10% · own online 0% · walk-in 0% · fee 2.5% on online only · Nabdi booking paid at clinic → 10% on the monthly Nabdi invoice (D5), no fee.

### 7.3 Invoices (flow `invoices`)
- ZATCA simplified tax invoice issued automatically per successful payment (never for failed). Number sequence by issue time (D10). Status from refunds: paid → partly-refunded → refunded.
- Send to patient = shared `send-to-patient.jsx` (C7, layout "end" on the detail card) + Send dialog: channels from the patient profile; a channel with no contact is **disabled with its reason** («ما عندنا بريده»); contacts never shown; the privacy note. **Default selection rule** (fix the drawn conflict): channels already used for this invoice start **unchecked** and show «انرسلت {date} · {time}» in both card and dialog; the others with a contact start checked except Printed. Sending only the app → refused (`appOnly`, never app-only).
- Print / Download PDF → print view (D16).

### 7.4 Refunds (flow `refund`; admin, accountant)
- Provider-started refund (Refund dialog): full or partial; amount 0 < x ≤ refundable (gross − already refunded); full locks the amount to the refundable rest. Reason required (Select; options builder copy, §12.3). Effect rows: «يرجع للمريض» = x · «ترجع لك عمولة نبضي» = commission × x / gross · «ينقص من صافيك» = x − returned commission. Fee note per gateway: Tamara «يرجع لتمارا … خلال 3 أيام عمل. رسوم الدفع {fee} ما ترجع.» (fee = feeKept on this amount); mada/card/Apple Pay 5–10 working days (copy from the cards). **Cash** payments: refund handed back at the clinic, no gateway (Refund available; method note builder copy; commission adjustment goes on the monthly Nabdi invoice). Refund is hidden on fully refunded invoices and on failed rows.
- Patient request: provider **approves** (Approve alert → refund created, status refunding) or **declines** (reason + message required) within 48 h; on decline the patient may dispute → Nabdi decides within 2 working days (dev-only `nabdi-refund-decide`). Unanswered after 48 h: not drawn → recommend it goes to Nabdi as a dispute (UNSURE, ask).
- Provider-caused cancellations (doctor cancelled, visit cancelled by provider, patient not home per Wave 4) refund **automatically** (`by: 'auto'`, card «تلقائي لأن الإلغاء منكم»).
- Refund effect on money: a refund of a **held** (unconfirmed) plan line releases nothing to the provider (the line becomes refunded; providerCost still taken in the payout week per D4 rule — **UNSURE**, simplest consistent reading); of a settled line → deducted in the week the refund is paid out (after the line's own week: a later settlement).
- Credit note issued (D10); invoice status updates; patient told on profile channels (`notifyPatient`).

### 7.5 Statements & reports (flow `reports`)
| Type | Calendar / default period | Formats | Content |
|---|---|---|---|
| Weekly settlement statement | last closed week (26 JII → 3 Rajab) | PDF | week totals + lines + transfer |
| Monthly account statement | last closed Hijri month (Jumada II 1448) | PDF, Excel | all settlements and invoices of the month |
| Monthly Nabdi invoice | last closed Hijri month | PDF | D5 invoice, deduct week badge «تنخصم من تسوية 11 رجب» |
| VAT report | **Gregorian quarter** (Q4 2026) | Excel | invoices + credit notes, VAT totals |
| Annual statement | **Gregorian year** (2026) | PDF, Excel | year totals by month |
| Refunds report | last 3 months | Excel | refunds with reasons |
Statement dialog: type Select (6), From / To = DS Date Field + shared Hijri Date Picker (Hijri first), Branch Select («كل الفروع» + branches in scope), Format RadioGroup (formats the type lacks are **disabled with a reason**). Validation: from ≤ to, both required, ≤ 366 days, not after today. Toast «نجهّز الكشف» then the file (D16) and «نزل الملف». Revenue charts: §D6.

### 7.6 Reviews (flows `reply-review` admin + doctor own; `report-review` admin)
- Only verified Nabdi visits review (`verified`); an unverified one can be reported «مو من زيارة حقيقية».
- Reply window **48 h** from `createdAt` (countdown «باقي {h} ساعة للرد», hours floor; under 6 h → destructive tone? not drawn: recommend warning text, list). After 48 h: still allowed, chip «فاتت مهلة الرد» (builder copy, UNSURE).
- Reply: 1–1000 chars (limit not drawn: recommend 1000 + counter hidden until 900, list), public under the hospital name; reject obvious personal data (phone / email / national-id patterns → `personalData` error; diagnosis words cannot be detected: rely on the guide). Quick replies fill the textarea (3 chips, builder writes the 3 template texts per locale, list them). Notify checkbox (default on) → app notification (D19). Toast body variant when notify is off: «انتشر ردك» + «ما بلّغنا المريض» (builder copy, list).
- Edit reply (same dialog, prefilled; `editedAt`); Delete reply (alert) → status back to awaiting-reply (window not restarted).
- Report: reason (5) + details (required for other); one open report per review (`alreadyReported`); stays visible while under review; outcomes from Nabdi (dev-only decide): removed (hidden, dimmed in Reported, Nabdi note) · declined (review stays, Nabdi note, «رد» offered). Withdraw only while under review → report cleared, toast withdrawn. A negative rating alone is not a reason (copy only).
- The provider can never delete a review.
- Copy link: client clipboard `https://nabdi.sa/r/<id>` (mock), toast link.
- Counts: sidebar = awaiting-reply count (counts.js reads `reviews.status === 'awaiting-reply'`; hidden reviews excluded — lead adjusts counts.js).
- Doctor (own): sees only reviews with `doctorId === user.id`; Reply only; no Report, no Reported tab.

### 7.7 Module off per branch
Finance and Reviews are not switchable (`SWITCHABLE` = home-care, services). Branch scope: payments / invoices / refunds / reviews filter by `branchId ∈ scopeIds(s)`; settlements and the bank are **org-level** (one transfer per week): totals computed over the user's scope — Sarah on Aziziyah sees Aziziyah money only. **UNSURE**: Figma totals are probably the whole hospital. Recommend: Settlements tab ignores the branch switcher (org-wide) for admin / accountant with `branchIds 'all'`; a branch manager sees his branch's lines and totals with a note (builder copy). Ask the lead.

---

## 8. Actions (`POST /api/actions/<module>/<name>`, `actionRoute(flow, handler, { need, module })`)

Client: `useModuleAction('finance')` / `useModuleAction('reviews')` (errors `finance.errors.<key>` / `reviews.errors.<key>` then `common.errors`). Shared errors: 415 / 403 CSRF, 403 forbidden (role / module / branch), 404 notFound, 400 invalidBody.

| Action | Flow (need) | Input → output | Errors |
|---|---|---|---|
| finance/statement (GET export) | reports | `?locale&type&from&to&branch&format=csv` → CSV (BOM, formula-safe, Hijri + Gregorian, LTR ids, SAR); `format=pdf` → 302 to the print view | 400 invalidRange / tooLong / formatNotOffered |
| finance/settlement-export (GET) | settlement | `?week&locale&format` → CSV / print view | 404 |
| finance/report-issue | settlement | `{ week, type, details 1–500 }` → `{ issue }` | 422 detailsRequired, 409 weekOpen? (allowed on any closed or paying week; refuse `collecting`: **UNSURE**) |
| finance/send-invoice | invoices | `{ id, channels[] }` → `{ invoice, sent{ at, channels } }` | 422 noChannel { channel } / appOnly / nothingSelected |
| finance/refund | refund | `{ invoiceId, kind: full|partial, amountHalalas, reason, note? }` → `{ refund, creditNote, invoice, effect }`; `{ invoiceId, check: true }` → `{ refundable, gross, commission, feeRate, gateway, etaKey }` | 422 amountRange { max } / reasonRequired, 409 fullyRefunded / paymentFailed |
| finance/approve-refund | refund | `{ requestId }` → `{ request, refund, effect }` | 409 wrongStatus |
| finance/decline-refund | refund | `{ requestId, reason, message 1–500 }` → `{ request }` | 409 wrongStatus, 422 messageRequired / reasonRequired |
| finance/nabdi-refund-decide (dev) | refund | `{ requestId, outcome: approve|decline }` → `{ request, refund? }` | 403 devOnly, 409 notDisputed |
| finance/transfer-step (dev) | settlement | `{ week, step: close|check|send|reach }` → `{ transfer }` | 403 devOnly |
| finance/pay-simulate (existing bookings) | case-plan / pay-at-clinic | + `method` `tamara` / `applePay`; now **issues the invoice** (D1/D9) | — |
| reviews/reply | reply-review (write; doctor own) | `{ id, text, notify }` → `{ review }` | 409 alreadyReplied / hidden, 422 textRequired / tooLong / personalData, 403 notOwn |
| reviews/edit-reply | reply-review (write) | `{ id, text, notify? }` → `{ review }` | 409 noReply, 422 … |
| reviews/delete-reply | reply-review (write) | `{ id }` → `{ review }` (status awaiting-reply) | 409 noReply |
| reviews/report | report-review | `{ id, reason, details? }` → `{ review }` | 409 alreadyReported, 422 detailsRequired |
| reviews/withdraw-report | report-review | `{ id }` → `{ review }` | 409 notUnderReview |
| reviews/nabdi-decide (dev) | report-review | `{ id, outcome: removed|declined, note? }` → `{ review }` | 403 devOnly, 409 notUnderReview |

### 8.1 Flow coverage (`roles.js`) and gaps
- Flows exist: 22 `settlement`, 23 `invoices`, 24 `refund`, 25 `reports`, 26 `reply-review` (doctor `own`), 27 `report-review`, 30 `contract-bank` (accountant `read`; Finance bank card is display only, no flow needed).
- Gaps: none new. `access(role,'reply-review') === 'own'` → actions check `review.doctorId === user.id` (or practitioner's `userId`).
- `permissions.json` rows (settlements, refunds, invoices, reply-reviews) agree with roles.js except doctor reply-reviews «view» (D14).

---

## 9. Roles and visibility (module + tabs; brief §6g)

| Role | Finance module | Finance tabs | Page actions | Reviews module | Reviews tabs / actions |
|---|---|---|---|---|---|
| admin (Sarah; branch manager = scoped) | ✔ | all 4 | Download statement, Report issue, PDF, Refund, Send | ✔ | All, Awaiting, Reported; Reply, Report, Withdraw |
| accountant (Abdulaziz, all branches) | ✔ | all 4 | all finance | ✘ (no flow) | — |
| receptionist (Noura) | ✔ (invoices flow) | **Invoices only** (detail ✔) | Send to patient only (Refund hidden; no Download statement) | ✘ | — |
| doctor | ✘ | — | — | ✔ (own) | All + Awaiting filtered to own; Reply / Edit / Delete own reply; no Report, no Reported tab |
| coordinator | ✘ | — | — | ✘ | — |
| field | ✘ | — | — | ✘ | — |
Role-only buttons inside a visible page are **disabled with a tooltip** (house rule) where the control is drawn (e.g. a receptionist on Invoice detail sees Refund disabled? recommend hidden because the whole flow is admin/accountant: follow `routes.js` `flow` = hidden in page tops; in-row menu items disabled + tooltip). Tab gating via `tabsFor` (add `flow` to the tabs, §1.3); a refused tab route redirects to the role's first tab (Wave 4 `requireHomeCareTab` pattern → `requireFinanceTab`, `requireReviewsTab`).

---

## 10. DS components needed

| Need | Existing | Extension |
|---|---|---|
| Tabs (Segmented glass), page top, breadcrumb | `ui/tabs`, `portal/page-top`, route-top | – |
| KPI tiles | `nabdi/stat-card` (4 per row, 2×2 at 768) | – |
| Tables + 768 list rows | `ui/table` / `nabdi/data-table`, `portal/list-row` | – |
| Pager | `ui/pagination` / `nabdi/pager` | show "x–y of n" (drawn «يعرض 8 من 146»: keep the drawn copy pattern, computed) |
| Filters | `nabdi/search-input`, `ui/select` / `nabdi/responsive-select`, `nabdi/filter-bar` | – |
| Badges | `ui/badge` soft tones + Outline (formats, payment method) | – |
| Dialogs / alerts / menus / sheets | `ui/dialog`, `nabdi/responsive-dialog`, `ui/alert-dialog`, `ui/dropdown-menu` (destructive item for «احذف الرد») | – |
| Choice rows / radios / checkboxes | `nabdi/choice-row`, `ui/radio-group`, `ui/checkbox` | – |
| Money input | `nabdi/currency-input` (Refund amount, «لين 2,590.00» helper) | – |
| Dates | `nabdi/date-field` + `nabdi/date-picker` (Hijri first) | – |
| Alerts / notes | `ui/alert` (info, warning, default) | – |
| Empty / Error / Skeleton | `ui/empty`, `pages/states.jsx`, `ui/skeleton` | fix stat skeleton alignment (logical start) |
| Send to patient | `portal/send-to-patient` (C7, layout "end") | default-unchecked "already sent" rows (§7.3) |
| Timeline (transfer) | `portal/visit-timeline` | 4-step "transfer" usage (dots success / primary / muted) |
| Money rows (net breakdown, payment card) | `portal/summary-box` / `order-summary` | – |
| Ratings | `portal/rating`, `portal/rating-breakdown` (RatingSummary, AspectBars; warning token, never gold) | ByPractitioner rows (avatar/initials + name + amber star + count) as a small composition |
| Bar lists (Revenue by service / channel) | `portal/load-bar` `LoadTrack`, `CHANNEL_SERIES` from `channel-bar-chart` | **new composition `portal/bar-list.jsx`** (label + amount + 6-px track, fill from logical start, value / max; colour `chart-1` or per-series chart-1/2/3; one chart per card) — lead or builder A |
| Invoice document card + QR placeholder | – | composition `portal/finance/invoice-document.jsx` from Card + table + muted tile (`scan-barcode`) — builder B |
| Reply composer | – | composition from Textarea + Outline sm chips + choice-row + Buttons — builder C |
| Avatar | `ui/avatar` (initials; anonymous = `profile-circle` icon, D21) | – |
No gold anywhere; stars and aspect bars use `warning`; charts chart-1/2/3 = Nabdi / Online / Walk-in.

---

## 11. Work split

### 11.1 Step 1: lead plumbing (main chat only)
1. D1 money shape: widen `payments`; change Wave 4 `recordVisitPayment` (prepay on seed / plan purchase, confirm on done); `pay-simulate` / `pay-cash` issue invoices; tests (`homecare.test.js`, `bookings.test.js`) updated.
2. Collections + repo whitelist: `invoices`, `creditNotes`, `refunds`, `refundRequests`, `transfers`, `nabdiInvoices`, `settlementIssues`, `reviews`, `reviewStats`; new patients (D21); `DOC_PREFIXES` + `CN`.
3. Seeds `scripts/seed/finance.mjs`, `scripts/seed/reviews.mjs` (§6), wired into `npm run seed`.
4. Domain (pure, unit-tested): `src/lib/domain/finance.js` (`lineState`, `weekTotals`, `weekRows`, `heldTotal`, `refundable`, `refundPreview`, `invoiceStatus`, `statementRange(type, today)`, `nabdiInvoiceFor(month)`, `transferStatus`, badge maps) and `src/lib/domain/reviews.js` (`replyHoursLeft`, `reviewerName`, `initials`, `reviewTabs`, `reportStatus` badge map, `canReply(role, user, review)`); `settlement.js` `settlementNet` + `nabdiInvoice`.
5. Server reads `src/lib/server/finance.js` (`requireFinanceTab`, `settlementsTab(s)`, `settlementDetail(s, week, { page })`, `invoicesPage(s, { q, range, status, method, page })`, `invoiceDetail(s, id)`, `paymentsTab(s, { range })`, `statementsTab(s, { month })`, `financeSummary(s)` for the Dashboard) and `src/lib/server/reviews.js` (`requireReviewsTab`, `reviewsPage(s, { tab, q, rating, practitioner, sort, limit })`, `reviewSummary(s)` for the Dashboard). Never return patient contacts.
6. Actions (§8) under `src/app/api/actions/{finance,reviews}/*`, the CSV route, the print-view routes skeleton (D16), `routes.js` changes (§1.3), `counts.js` reviews (hidden excluded), messages base keys + empty part files, `PARTS`.
7. `WAVE5_PLUMBING.md` with the final decisions and the read-helper shapes.

### 11.2 Step 2: parallel builders (disjoint folders)
- **A · Settlements + Statements**: `(app)/finance/page.jsx`, `finance/settlements/[id]/page.jsx`, `finance/statements/page.jsx`, `loading.jsx`, `error.jsx`; `components/portal/finance/settlements/**`, `components/portal/finance/statements/**`, `portal/bar-list.jsx` (if the lead hands it over); print views for settlement + statement; `messages/<l>/finance/settlements.json`. Dialogs: Statement (exported for the page-top primary on all tabs → mounted by the shared finance layout? recommend a `StatementDialogProvider` in A's folder, imported by the layout: the lead wires it), Issue.
- **B · Invoices + Payments & refunds**: `finance/invoices/page.jsx`, `finance/invoices/[id]/page.jsx`, `finance/payments/page.jsx`; `components/portal/finance/invoices/**`, `components/portal/finance/payments/**`; invoice print view; `messages/<l>/finance/{invoices,payments}.json`. Dialogs: Send invoice, Refund (exported for the invoice detail page top and row menu), Approve, Decline; row menu.
- **C · Reviews**: `(app)/reviews/page.jsx` (+ loading / error); `components/portal/reviews/**`; `messages/<l>/reviews/list.json`. Dialogs: Reply, Report, Delete reply, Menu; composer.
Shared finance components (status badges, money cell, method badge, `FinanceTableFoot`) → lead, `components/portal/finance/shared`.

---

## 12. Open questions, ambiguities and Figma defects

### 12.1 Ask the user (via the lead)
1. D3: exact drawn week numbers (re-seed own-online as pay-at-clinic) or computed per channel (w0 commission 2,041.00)?
2. D4: refunds 320.00 can't be reproduced from the drawn refunds; accept computed (585.00 providerCost in w0)?
3. D5: is the monthly Nabdi invoice deducted from the 11 Rajab settlement (Statements) or billed separately (Settlement-detail note)?
4. D11: show 4.6 (as drawn) or re-weight the distribution so the mean is 4.6?
5. VAT on Nabdi's commission (15% of 259.00 = 38.85) is not drawn anywhere: none in this build?
6. D16: PDF via print view (no library) or add a PDF / XLSX library?
7. D19: review-reply notice is Nabdi-app only, OK?
8. Unanswered refund request after 48 h: auto-escalate to Nabdi, auto-approve, or nothing?
9. Settlements org-wide vs per branch (§7.7).
10. Dashboard «أُرسلت للبنك 8:05 ص» (Wave 9) vs Settlement detail «انرسلت للبنك 9:00 ص»: pick one (recommend 9:00 as on the detail; Dashboard reads `transfers.sentAt`).

### 12.2 Copy defects to fix in code (list them in the report)
- «مأكدة» → «مؤكدة» (line badge «مؤكدة بالرمز», stat «146 جلسة مؤكدة», Issue dialog example); «يأكد» / «يأكدها» → «يأكّد» / «يؤكدها» (Settlements held sub, Finance empty body `messages/ar/finance.json` already has «يأكد»: fix, invoice Tamara note).
- EN "Khalid Al-Baqami" → "Khalid Al-Buqami"; «فهد السالمي» → seed «فهد السلمي» / "Fahd Al-Salmi" (D21).
- Pagers: Invoices drawn page 2 / last 10 → page 1, last 49 (computed); Settlement detail page 2 / last 10 → computed (19); EN "Previous" chevron must point to the start side.
- EN error states (Finance, Reviews): Contact support first, Try again last (EN primary last).
- Approve alert: AR names the patient in the title, EN in the body (keep as drawn; meaning same).
- Refund dialog note: «رسوم الدفع 4.50 ما ترجع» → «رسوم الدفع ‎4.50 ر.س على هالمبلغ ما ترجع» ? (keep drawn wording, add currency via formatMoney: list).
- Reply dialog draft «رجّعنا لك 100 ريال» while the refund is «قيد الإرجاع»: the draft is placeholder text; format money with `formatMoney` («‎100.00 ر.س»).
- EN fee labels "Nabdi 10%" / "Payment 2.5%" (keep as drawn; they are column heads).
- Report reasons wording: dialog «فيه معلومات شخصية أو طبية» vs policy «… عن أحد» (both kept: different places).
- «مستخدم نبضي» avatar «مج» → icon avatar (D21).
- Toast «نزل الملف» body uses the file label («PDF · تسوية 26 جمادى الآخرة»): computed per file.

### 12.3 Builder copy (not drawn; write AR Saudi + EN, list for the user)
Statement types beyond the drawn one (use the 6 card titles); Issue types (missing session (drawn) · wrong amount · refund not deducted right · other); Refund reasons (session not done (drawn) · cancelled by us · service not fully delivered · other); Decline reasons (service fully delivered (drawn) · request after the deadline · other); declined / disputed request badges; quick-reply template texts ×3; reply-window expired chip; reply toast without notify; settlement detail «فاتورة نبضي الشهرية» deduction row (D5); credit-note row; `pastDue` / validation errors; Revenue period Select options; Statement-dialog disabled-format reasons; branch-manager org-wide note (§7.7).

### 12.4 Layout notes for builders
- Refund request cards: equal height **without** the fixed 367 px (content height, actions pinned to the bottom).
- Statements cards: Download pinned to the bottom in every row (EN 768 row 1 misaligned in Figma).
- AR 1440 Nabdi-invoice caption: keep «‎1,265.00 ر.س» together (`whitespace-nowrap` on the money).
- 768 Payments meta line: wrap method names in `<bdi>` (Apple Pay bidi bug).
- AR composer quick-reply label leads (rightmost), chips after it.
- Settlements «تنصرف اليوم» row highlight = `bg-primary-soft/50` (drawn `#eae2f880`).
- Every id / money / IBAN / TRF / INV is LTR (`<bdi>`), Latin digits; masked IBAN «SA•• •••• •••• •••• 4417» stays LTR as one embed.
- Dates: Hijri first everywhere (Figma lists show Hijri day + month only; add the Gregorian caption where Figma draws it: week rows, invoice meta). Reviews show Hijri day + month only, as drawn.
