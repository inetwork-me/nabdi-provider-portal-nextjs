# Wave 4 · Figma vs code, screen by screen

Figma refs: `scratchpad\map4\figma\*.png` (File B 3jPeXmDynM5uXdatzI7m7Y, page 2003:4) + toasts fetched via MCP. Code: `review4\shots\*` (full page, demo clock 4 Rajab 10:40). Side-by-sides: `cmp-*.png`.
"(D#)" = matches a lead decision in WAVE4_PLUMBING.md, listed for completeness only.

## Daily dispatch 2025:54 / 2025:1151 · EN 2037:5402 / 2037:6738
- KPIs 18 / 6 on shift / on the way 4 / late Turki 10 min → code 16 / 5 / 1 / Nawaf 12 min (D3, D4).
- Assigned list: Figma 4 rows starting with the done 8:00 visit; code drops done visits and lists 8 open rows (S11, Q1).
- Late/on-the-way swapped between Nawaf and Turki (D4); badge copy otherwise equal.
- Practitioners today: AR professions short in Figma («علاج طبيعي») vs code «أخصائي/ة علاج طبيعي» (N3); initials «من» → «مق» (initials decision); EN names truncate instead of wrapping (N4).
- Map pins: positions differ (computed districts); legend equal.
- 768: card order equal (KPIs 2×2 → awaiting → map → assigned → practitioners); primary = round icon (5b).

## Visits 2026:1105 / 2026:1942
- First page order: Figma NB-HV-4825…4806 (31 visits, page 2 shown); code newest date+time first, 4813 at top, 22 visits (D8).
- Row height 60 vs 71 px; ⋯ column narrower (N5).
- 768: code keeps a table header and ~62 px rows with three cramped lines; Figma has no header and ~80 px rows (N5). Export goes in the ⋯ next to the icon primary (D10).
- Row menu items equal: افتح الزيارة · بدّل الممارس · أرسل رابط التتبع · ألغِ الزيارة.

## Care plans 2026:2517 / 2026:3146
- Default filter «النشطة» → «كل الخطط» (D11). Done card «خلصت 28 جمادى الآخرة» → label «خلصت» + date (D12).
- Hissa «الاثنين 5 رجب» → «بكرة 5 رجب» (Figma itself mixes both for 5 Rajab; code consistent).
- Initials «عب» → «عع» (initials rule). Equal-height cards OK.

## Care plan detail 2028:3478 / 2028:4166
- Session rows: extra «· 9:30 ص» on done rows; «4 رجب» missing on today's row; upcoming caption order reversed (N1).
- Referrer «· عظام» → «· جراحة العظام» (N2).
- KPIs, goals, patient card, info note match.

## Practitioners 2026:3712 / 2026:4308
- Branch column: Turki, Hind «النسيم» in Figma → «العزيزية» in code (S4, breaks D2).
- Hind «ما عنده زيارات» → «ما عندها زيارات» (gender fix, intended).
- Status of Nawaf/Turki swapped (D4). Star outline → filled (N6). Rows 60 vs 73 px (N5).
- Row menu equal: افتح الملف · عدّل البيانات · شوف الجدول · وقّف الاستقبال.

## Visit detail 2027:2910 / 2027:3486
- Status pill «في الطريق» → «متأخر 12 دقايق» (D4). Map pins placement differs (computed).
- Patient / practitioner / Send-tracking cards, privacy note and 7-step timeline copy match word for word.
- 768: code adds a ⋯ next to the icon primary (D10, holds Cancel visit).

## Overlays
- Assign 2031:4365: same copy; code lists only practitioners offering the service (3 rows: Mona, Hind on leave, Turki busy) — connect decision. Footer AR primary rightmost / EN last.
- Auto-assign 2031:4512: equal; late note for Nawaf 12 min (D5).
- Substitute 2031:4636: equal layout/copy; ETA 10:46 vs 10:35 (computed; see S7).
- Cancel visit 2031:4975, Pause plan 2031:5031, Message 2035:5679: copy equal, order OK.
- Add session 2031:4824: equal fields; default date 29 Rajab (N13).
- New plan 2033:4807, Edit plan 2035:5307, Add practitioner 2033:4578, Edit practitioner 2035:5381: DS Select/Date Picker/Input only, Hijri date field, footers OK.
- Practitioner sheet 2033:4413: matches (areas/visits computed from data).

## Toasts (AR, via Figma MCP)
- assigned 2033:5538, auto 5560, substitute 5588, link 5610, cancelled 5632, call 2035:5911 — word for word.
- export 2035:5889 replaced by «نزّلنا الملف · 22 زيارة بملف CSV» (lead decision; file downloads at once).

## States 2034:4415 / 4951 / 5342
- Empty (search with no match) on Visits / Plans / Practitioners: DS Empty with clear-filters action. Loading and error routes exist (`loading.jsx`, `error.jsx`); not forced in this run.
- Not-found ids: bare Next.js 404, not designed (S8).
