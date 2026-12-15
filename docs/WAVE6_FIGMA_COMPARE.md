# Wave 6 Figma compare (File C `WgW8TmYfbGcn6XhGnMy2Ux`, page 2002:4 Settings / Notifications / Help)

**Sources:**
- **Figma side:**
  - AR 1440 frames pulled this round into `scratchpad\w6review\fig\`: facility 2019:55, bank 2024:4369, users 2023:2083, help 2027:6668.
  - The map's exports in `scratchpad\map6\figma\`: all 768 frames, notifications AR 1440, permissions AR/EN 1440, overlays.
- **App side:** `scratchpad\w6review\shots\<screen>-<loc>-<width>.png`, captured on a freshly reset store as admin (Sarah), plus 768 side-by-sides `cmp-*.png`.
- All 48 page shots (12 pages × AR/EN × 1440/768) loaded with status 200, no horizontal overflow and no console or hydration errors.

**Expected differences, not listed again** (lead decisions D2–D24):
- Numbers: 18,660.00 vs 18,545.00, and 2,464.50 vs 5,250.00 (D21).
- Clinic service counts and doctor lines (D7).
- Notification rows and times (D8, D16, Q42).
- No pending bank change in the seed (D14).
- The extra Help secondary «جولة سريعة» (D20).

| Screen | AR 1440 | 768 | Differences vs Figma | Mark |
|---|---|---|---|---|
| Settings side nav (all sections) | items right-aligned, icon at the start | «القسم» Select | Figma draws the nav items hugging the left edge of the card, icon after the text. The code follows RTL (start-aligned) as since Wave 1. | accepted (Wave 1 nav, RTL rule) |
| Facility info | layout match | match | None beyond the seed values. | — |
| Branches | match | match | — | — |
| Clinics | match | match (`cmp-clinics-768.png`) | Service counts 2/2/4/1/2/2/4/3 vs drawn 14/11/22/… (computed). Doctor lines from users. | accepted (D7) |
| Users | table + 4 KPI cards match | match | Figma places the head actions next to the title and the table columns in a mirrored order. The code uses the compact page-top rule (actions at the end) and RTL column order. Pager shows «1 2 3» (24 users / 8) where Figma draws «… 10». | accepted (§5b compact top; real page count) |
| Permissions | match | match | Doctor «تعديل / إلغاء» cell reads «ما يقدر». | accepted (D5) |
| Contract | match | match | — | — |
| Bank | match | match | The two cards are equal width (416/415 px); Figma has 392 methods / 440 account. The «لو تبي تغيّر الحساب» steps use body text in the foreground colour; Figma uses muted caption. | defect, nit (REVIEW N5) |
| Notification settings | match | match | sm switches are under the 44 px hit area below md. | defect, nit (REVIEW N1) |
| Booking channels | match | `cmp-channels-768.png` | The online embed box has «انسخ» at the start and the URL after it; Figma has the URL at the start and the button at the end. | defect, nit (REVIEW N4) |
| Notifications All / Unread | match (groups, tint, dots, actions, button variants) | match | The Unread count is a badge, not «· 5» text (shared TabsRow). Row times follow the Q42 rule («قبل ساعتين» where Figma draws «7:40 ص»). | N6 listed; time = accepted (D1/Q42) |
| Notifications Empty | ModuleEmpty, primary hidden | — | — | — |
| Help | match (search, chips, 6 topic cards, FAQ, tours, contact, tickets) | match | **FAQ chevrons point right in Arabic** (Figma «‹»). Chip order reversed (Figma: إضافة مستخدم first after «الأكثر بحثًا»). | defect, minor (REVIEW m6) + nit (N3) |
| Role views | — | — | Accountant: Bank and Contract read-only with tooltip; Users and Channels leave the nav. Branch admin (Turki): Bank shows no account (`bank: null`), but Notifications shows the org settlement with ••4417. | defect, major (REVIEW M4) |
| Module off (Home care, Aziziyah) | — | — | The Home care nav and every visit page redirect to `/` while 45 visits are open. | defect, major (REVIEW M3) |
