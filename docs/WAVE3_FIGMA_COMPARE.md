# Wave 3 · Figma vs app comparison (Schedule + Services)

Figma file B `3jPeXmDynM5uXdatzI7m7Y`. App http://localhost:3400, admin. Checked 9 routes × AR/EN × 1440/768 (36 captures) and 16 overlays × AR/EN at 1440. Evidence (app `*.png`/`*.txt`, Figma `F-*.png`/`FO-*.png`, overlay text `overlays.txt`/`overlays2.json`) is in `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\review3\figma\`.

Not reported: D1–D11, the plumbing inferences, and counts computed from data (map §0.2).

## Health checks
- **Console errors and hydration warnings:** none on any of the 36 page loads or the 32 overlay opens.
- **Horizontal overflow:** none. `scrollWidth` equals `clientWidth` on every route at 1440 and 768, in both AR and EN.

## Differences

### Should-fix

1. **Change log result badges (AR copy).** `/ar/services/log`, 1440 + 768, node 2019:1748 / 2019:2342.
   | Row | Figma | App |
   |---|---|---|
   | Fluoride | «رفضه نبضي» | «رفضها نبضي» |
   | Physiotherapy | «مخفية» | «انخفت» |
   | Knee MRI | «وافق نبضي» | «اعتمدها نبضي» |
   - The EN badges match Figma ("Declined by Nabdi", "Hidden", "Approved by Nabdi").

2. **Service status and visit-type labels (EN copy).** `/en/services`, 1440 + 768, node 2023:3872 / 2023:5281.
   - Visit type badge: Figma "At clinic", app "At the clinic". The same wording is also on:
     - Service detail "Visit type" value (`/en/services/svc-derm-consult`, 2023:9000 / 2023:9745)
     - Add service sheet radio (2023:12377)
   - Teeth cleaning status: Figma "Price in review", app "Price change in review".
   - IV drip status: Figma "Pending review", app "Waiting for review".
   - The AR strings all match («بالعيادة», «تعديل سعر بالمراجعة», «بانتظار المراجعة»).

3. **Leave request status badge (EN copy).** `/en/schedule/leave`, 1440 (2016:11872) + 768 (2016:12852). Figma shows "Pending"; the app shows "Waiting for approval" on the Nouf and Mona rows. The AR «بانتظار الموافقة» matches.

4. **Holiday month name (EN copy).** `/en/schedule/leave`, Eid al-Adha card, node 2016:11872. Figma "9 to 13 Dhu al-Hijjah 1448"; app "9 to 13 Dhuʻl-Hijjah 1448".

5. **Conflict alert icon.** `/schedule/staff`, AR + EN, 1440 + 768, nodes 2007:1075 / 2016:8579 / 2007:1868 / 2016:9507. Figma uses the warning triangle (`warning-2`, map §2.2); the app uses a circle-exclamation (info-style) icon. Verified on crops.

6. **Pagination sits outside the table card.** `/services`, AR + EN, 1440 + 768, nodes 2017:54 / 2023:3872 / 2017:1282 / 2023:5281.
   - In Figma the foot row ("يعرض 9 من 32 خدمة" / "Showing 9 of 32 services" plus the pager) is the last row inside the table card, with a top border.
   - The app renders it below the card. DOM check: the foot text is outside the card element.
   - The foot text is 14px in the app against 12 regular muted in Figma.

7. **Visible switch in the services table.** `/services`, AR + EN, 1440 + 768, node 2017:839.
   - Figma (and map §2.6 DS facts) uses Switch **sm 28×16**. The app renders 36×20.
   - The switch also sits 3–4px above the row's vertical centre (DOM: switch centre 475, row centre 479). This is clearly visible next to the centred status badges, especially at 768.

8. **Rating stat card icon tile.** `/services/svc-derm-consult`, AR + EN, 1440 + 768, node 2020:2285 / 2023:9000. Figma draws the «التقييم» / "Rating" tile as `warning-soft` with an amber star (map §2.9). The app uses `bg-primary-soft text-primary` (purple).

### Nit

9. **Pending review card actions.** `/ar/services/pending`, 1440 + 768, node 2018:1187 / 2018:1835. In Figma AR the action pairs («عدّل الطلب» · «اسحب الطلب», «عدّل وأرسل من جديد» · «احذفها») sit on the **right** (start side) of each card. The app puts them on the left. EN matches Figma (right). See also Figma ambiguity A1.

10. **Staff schedules legend order (AR).** `/ar/schedule/staff`, 1440, node 2007:1075.
    - Figma AR, right to left: «تعارض · إجازة · مسائي · صباحي».
    - App, right to left: «صباحي · مسائي · إجازة · تعارض».
    - EN matches. See ambiguity A2.

11. **Staff schedules legend position (AR 768).** `/ar/schedule/staff`, 768, node 2007:1868. Figma AR puts the legend row **above** the week toolbar; the app puts it below, as in EN. The map flags this AR/EN inconsistency.

12. **Staff grid chips at 768.** `/schedule/staff`, AR + EN, 768, node 2007:1868 / 2016:9507.
    - Chip cells are about 76px tall (row about 89px) against about 48px (row about 65px) in Figma.
    - «إجازة مرضية» / "Sick leave" wraps to 2 lines; Figma keeps it on one.

13. **Staff column width (EN 1440).** `/en/schedule/staff`, node 2016:8579. The app's staff column is about 210px against 220 in Figma. "Mona Al-Qahtani" and "Abdullah Al-Harbi" wrap to 2 lines in the app but fit on one line in Figma.

14. **Specialty capitalisation (EN).** `/en/schedule/staff` and `/en/schedule/leave` role lines show "Internal Medicine" and "Obstetrics & Gynecology". Figma uses sentence case ("Internal medicine"). The strings come from `data/seed/clinics.json`, so this may be accepted seed wording.

15. **Working days table rows.** `/schedule`, AR + EN, 1440, node 2005:55 / 2016:6925.
    - The Open switch sits at the start edge of its 48px cell. Figma puts it at the end edge, next to the From select.
    - The Friday closed row is about 60px tall against about 45–48px in Figma.

16. **Rules "No-shows" helper text size.** `/schedule/rules`, AR + EN, 1440, node 2008:2507 / 2016:10236. «بعدها الموعد يتحرر لمريض ثاني» / "The slot is then released to another patient" renders at 14px; Figma uses 12 regular muted.

17. **Holidays head button alignment.** `/schedule/leave`, AR + EN, 1440 + 768, node 2011:2300 / 2016:11872. In Figma «أضف عطلة» / "Add holiday" (Outline sm) is centred on the title + subtitle block. In the app it lines up with the subtitle line and is pushed down (title y1305, button y1321–1365 at 768).

18. **Leave table actions (EN 1440).** `/en/schedule/leave`, node 2016:11872. Figma starts the action buttons right after the Status column. The app pushes them to the far right edge of the card. See ambiguity A3 for the button order.

19. **Search icon in filter inputs.** `/services` and `/services/log`, AR + EN, node 2017:838 / 2019:2211. Figma shows the Input with placeholder only, no search icon (map §2.6). The app adds a leading magnifier icon.

20. **Table density.** `/services` and `/services/log`, AR + EN, 1440, nodes 2017:839 / 2019:2212.
    - Cell inline padding is 12px against px20 in Figma (EN "Service" text starts at x301 instead of 309).
    - Log rows are 60px tall against about 49px in Figma.
    - Column widths differ from the drawn When 190 / Change 260 / By 170 / Result 150 and Visit type 130 / Duration 110 / Price 130 / Status 170.

21. **Change log service names (AR).** `/ar/services/log`, node 2019:1748. Service names render at font-weight 400; Figma uses Label sm medium.

22. **Service detail "When it can be booked" doctor name.** `/services/svc-derm-consult`, AR + EN, 1440, node 2020:2285 / 2023:9000. Names render at about 14px; Figma uses about 16 medium («د. سلطان النفيعي» / "Dr. Sultan Al-Nufaie").

23. **Service detail recent changes, second item.** AR + EN, node 2020:2285 / 2023:9000. Figma caption: «12 جمادى الآخرة · سارة العتيبي» / "12 Jumada II · Sarah Al-Otaibi". The app appends « · طبّق على طول» / " · applied at once".

24. **Service detail current crumb (EN 768).** `/en/services/svc-derm-consult`, node 2023:9745. The app truncates the current crumb to "Dermatology c…". Figma shows the full "Dermatology consultation" (it overflows the header in Figma, as the map notes).

25. **Tablet control sizes (all 768 routes, AR + EN).**
    - Selects, inputs, outline buttons, the week toolbar and the round primary FAB render at 44px. Figma 768 frames keep 36 (FAB 36, Outline sm 32).
    - Rows grow to match: Working days rows are 69px against 61.
    - This is likely the app-wide tablet touch-size rule from earlier waves. Confirm it is intended.

26. **Add/edit shift sheet spacing.** `/schedule/staff` sheet, AR + EN, node 2013:3881 / 2016:17162. Shift-type radio rows are spaced about 46px apart against about 32px in Figma.

27. **Review leave dialog weights.** node 2013:4213 / 2016:17285 (visual only, not DOM-verified).
    - Key/value values («ظرف عائلي», «2 رجب · من التطبيق») and the question «وش نسوي بالمواعيد لو وافقت؟» look regular weight; Figma uses medium.
    - Affected-row times use body size; Figma uses a 12px muted caption.

## Figma ambiguity

- **A1. Pending card actions side (AR).** Figma AR 1440 and 768 put the card actions on the right (start); EN puts them on the right (end). So the AR frame was not mirrored, and the map says "end-aligned". Decide whether AR follows Figma literally (right) or the mirror (left, as built).
- **A2. Staff legend order (AR).** It is drawn in LTR order in the AR frame (Morning leftmost), so it reads backwards for an Arabic reader. The app reads right to left. Decide which wins.
- **A3. EN leave row button order.** Figma 2016:11872 draws "Approve" (primary) **before** "Decline"; the map calls this correct. The app renders "Decline · Approve" (primary last), which follows the stated "English: primary last" rule. Figma and the rule conflict.
- **A4. Card title alignment in Figma AR.** Several AR card titles are left-aligned: «ملخص الأسبوع» (2005:55), «السعر وكم يوصلك» and «متى تنحجز» (2020:2285), and every card title in 2020:2862. Others on the same frames are right-aligned. The app right-aligns all of them, which is treated as correct.
- **A5. Breadcrumb on 3-level pages at AR 768.**
  - Figma 2012:3661 and 2020:2862 show the full crumb.
  - The app collapses it («الرئيسية › ⋯ › …»), per map §1.3's "use Collapsed for both (Wave 1 rule)".
  - Only EN 768 is collapsed in Figma.
- **A6. Date Field display.** Figma overlays (Add shift 2013:3881, Add holiday, Add leave, Special hours) draw the long Hijri form inside the field («الثلاثاء 6 رجب 1448»). The app shows `04/07/1448 هـ` in the field, with the long form as a helper line below in Add shift. The map notes that the DS Date Field says dd/mm/yyyy.
- **A7. Copy last week range.**
  - Figma: «27 جمادى الآخرة إلى 3 رجب».
  - App: «26 جمادى الآخرة إلى 3 رجب» / "26 Jumada II to 3 Rajab".
  - The map flags that this depends on the Umm al-Qura length of Jumada II 1448. Verify the app's calendar result.
- **A8. Doctor page time slots.** Figma overrides the Time Slot to h26 and shows Booked without strikethrough. The app uses the DS slot (about 40px tall). The map flags the Figma frame as off-spec.
- **A9. Initials pattern.** Figma AR initials are inconsistent («ري» for Rim, «فع» for Fahad). The app uses first + last letter everywhere («رش»).
- **A10. Leave table column heads.** In Figma AR 1440 (2011:2300) the column heads are misaligned with their columns (for example «النوع» at x717 while the type badges sit at about x833). The app aligns heads with cells.
- **A11. Sheet docking side.** Figma draws the sheets standalone. The app docks them on the left in AR and the right in EN. The map's border-side note (3.1) is unresolved.
- **A12. Fluoride dates.**
  - Figma: «28 جمادى الآخرة», with no year and no "Sent" time.
  - App: «28 جمادى الآخرة 1448» and «28 جمادى الآخرة · 12:00 م».
  - The map flags the Figma inconsistency. The app's 12:00 PM time is invented.
