# Wave 7 Figma compare (File A `WZGuyPZFRyksd2LHFG5gAY`, page 5:3 Dashboard)

**Sources:**
- **Figma side:** pulled this round (read only) into `scratchpad\w7review\fig\`: Home AR 1440 56:5028, Home AR 768 56:5989, Loading AR 59:5749, Empty AR 59:6342, Error AR 59:6790, Home EN 1440 61:6721.
- **App side:** `scratchpad\w7review\<role>-<loc>-<width>[-state].png`, captured on a freshly reset store:
  - admin AR/EN × 1440/768 × Home / loading / empty / error;
  - coordinator, doctor, accountant and receptionist AR/EN 1440;
  - coordinator AR 768;
  - admin AR 390.
- All loads returned 200 with no console errors and no MISSING_MESSAGE. There is no horizontal overflow at 1440 / 768. At 390 there is one overflow (REVIEW m6).
- Cards in a row have equal height at 1440: 563/563, 658/658 and 471/471/471 (AR); 549/549, 608/608 and 495/495/495 (EN). At 768 the Reviews + Money pair is 446/446.

**Expected differences, not listed again** (D1, D2, §1.1 of WAVE7_PLUMBING):
- Live numbers: 24 vs 48 today, 4 vs 3 awaiting, 34,685.75 vs 18,545.00, 2,464.50 vs 5,250.00, 16 vs 12 visits.
- Request, appointment and practitioner rows.
- The chart day split (same total 229, 59/26/15 vs 58/27/15).
- Refund «منيرة غ.» vs «فهد س.», service SL-2 knee MRI vs IV drip, reviews 28 h vs 43 h.

| Screen | AR 1440 | 768 | Differences vs Figma | Mark |
|---|---|---|---|---|
| Page top (greeting row) | match | round check-in button, match | — | — |
| KPI row | match (4 StatCards, icon tiles, captions) | 2 × 2, match | The awaiting caption says 3 min while the chip on the same request says 4 min. At 390 the settlement value overflows. | defect, minor (REVIEW m1, m6) |
| Awaiting | match (badge, note, 3 rows, chips red/amber, Decline outline + Accept primary rightmost) | inline buttons | At 768 the chip sits before the buttons; Figma puts it at the row end. | defect, nit (REVIEW N4) |
| 7-day chart | match (chart-1/2/3, totals on bars, «مقفل» Friday, today label primary, note, «تقرير القنوات») | match | Legend «نبضي 59%». Figma draws «%58 نبضي» (percent sign first) in the AR legend. KPIs use «96%» in both. | accepted (one % style across the portal), nit if the user wants the Figma form |
| Today's appointments | match (time · name · line · status pill, 2 outline foot buttons) | match | EN: "10:00 AM" wraps to two lines (Figma one line). The list starts with the no-show (Q8). | defect, minor (REVIEW m5); rows = accepted (Q8) |
| Home care | match (4 minis, late strip, 3 practitioners with load bars, «وزّع تلقائي» primary + «افتح التوزيع» outline) | match | — | — |
| Needs your attention | match (5 rows, tone tiles, chevrons mirrored, count badge) | full width over Reviews + Money | — | — |
| Reviews | match (4.6, outline amber stars as drawn, quote card, 3 stat rows) | match | — | — |
| Money | match | match | — | — |
| Loading 59:5749 | layout match (greeting + 4 KPI skeletons + 2 × 2 card skeletons) | — | The skeleton bars inside the cards are fewer and lighter than drawn. | accepted (shared StateSkeleton since Wave 1) |
| Empty 59:6342 | match (setup card 1 of 5, progress, 5 steps, help card with manager, quick tour, FAQ, two buttons) | — | The FAQ rows have separators (row-list rule). The two buttons grow to fill the card (F4). | accepted (final pass F4; row separators rule) |
| Error 59:6790 | match | — | The body text wraps on two lines; Figma has one. | defect, nit (REVIEW N6) |
| EN Home 61:6721 | match, mirrored | match | Same as AR, plus the m5 time wrap. | see above |
| Role views | coordinator: 4 home-care KPIs, Home care full width, Alerts (service only). Doctor: 1 KPI (quarter width), chart, today, alerts + reviews. Accountant: 2 KPIs, chart, today, alerts + money. Receptionist: 3 KPIs, awaiting + chart, today, alerts («كل شي تمام»). | — | Not drawn; they follow D3 / Q7. | accepted |
| Field `/` | redirects to `/home-care/visits` | — | Their first-day tour then dies on step 1. | defect, major (REVIEW M1) |
| Tour popover (not drawn, DS parts) | Badges · tour name · title · body · Progress «خطوة 4 من 5» · «التالي» rightmost, «رجوع», «سكّر الجولة»; beside a dialog, z above it | buttons 44 px tall below md | Keyboard can't reach it while a page dialog traps focus on the step before. | defect, minor (REVIEW m4) |
