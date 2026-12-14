# Wave 5 Figma compare (File C 2002:2 Finance, 2002:3 Reviews)

The Figma side is the existing exports in `scratchpad\map5\figma\`. The app side is `review5\shots\<screen>-<loc>-<width>.png`, captured on a freshly reset store, plus `ov-*.png` for overlays, `role-*.png` for role views and `crop-*.png` for close-ups.
Number differences that come from lead decisions D3/D5/D6/D7/D11/D12 (18,660 vs 18,545; held 35,490 vs 6,840; collecting 2,464.50 vs 5,250; rating dist 960/210/52/32/30 vs 892/241/78/41/32; seed names) are expected and not listed again.

| Screen | AR 1440 | 768 | Differences vs Figma |
|---|---|---|---|
| Settlements | match | match (2×2 KPIs, stacked bank/collection, week list rows) | The collecting row's net leaves out the 1,265.00 invoice (S7). The bank holder is «شركة طيبة للخدمات الطبية» (D8). The collecting KPI subtitle wraps to 2 lines (cards stay equal height). |
| Settlement detail 6–12 Dec | match | ok | KPI «العمولة والرسوم» is 2,580.00 (D3). «حساب الصافي» shows the currency on the left of the number (Q1). The sent step reads 8:05 (D2). |
| Invoices | layout match | ok | Invoice ids not in primary/link colour (N6). Row order breaks by date: INV-02407 (4 Rajab) sits under 02408 (1 Rajab) (S2). «البريد» where Figma has «بريد» in the sent column. |
| Invoice detail | layout match | 768: send icon + ⋯ at the page top (Figma: send icon only) | The Send block pre-checks channels already used (N1). Currency side differs (Q1). Seller VAT/CR from org (D8). |
| Payments & refunds | match | ok | Invoice ids not in link colour (N6). Request cards are shorter because the content is (fine). |
| Statements | match | ok | Format badges are in the order Excel·PDF (N2). The revenue cards add period Selects (N3). |
| Statement dialog | ok | — | Hijri dates are numeric `01/06/1448 هـ` (S13). The dialog is wider than the drawn 512. |
| Refund / Approve / Decline / Send / Issue dialogs | copy present AR+EN, Arabic primary rightmost, English primary last | — | Copy reads Saudi and has no «تم». The approve body computes the provider cost (135.00 for Munira). |
| Reviews All | match (outline amber stars, filled from the start, as drawn) | ok | By-practitioner names/values come from the seed. RV-1044 under review shows Report disabled. |
| Reviews Awaiting | match (info banner, «باقي 43 ساعة للرد», refund link note) | ok | Quick-reply chip order reversed and label at the start (N4). The textarea shows a resize grip (N5). The composer shows a placeholder where Figma draws text typed in. |
| Reviews Reported | present | ok | Not compared in detail. |
| Role views | — | — | Receptionist: Refund and «حمّل كشف» disabled with a tooltip. Doctor: Reviews has 2 tabs and Report is disabled with a tooltip. Collecting week: «عندي ملاحظة» disabled with an explaining tooltip. |
