# Wave 2 map: Bookings + Cases + Pay at clinic

This is a read-only map of the Figma file and the repo, made before the Wave 2 builders start. The Figma source is file A `WZGuyPZFRyksd2LHFG5gAY`, page **Bookings** `5:2`. The rules come from `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md` (§6–7) and `docs/DESIGN_LOG.md`.

Markers used below:
- **UNSURE**: text that could not be read exactly.
- **INCONSISTENT**: a mismatch between AR and EN, between screens, or between the design and the seed or rules. The lead decides each one, and §6.3 gives a suggestion for each.

Conventions:
- Copy is written as AR / EN.
- RTL order means right to left, as drawn. In the design context, child order matches the physical order from left to right.
- Demo clock: **Sun 4 Rajab 1448 = 13 Dec 2026, 10:40**, Aziziyah branch, user Sarah Al-Otaibi (admin).

---

## 1. Frame index

### 1.1 Screens

The 1440 frames include the shell. "Content" is the main area without the shell. All 768 frames use the icon rail sidebar.

| Screen | Route | AR 1440 | AR 768 | EN 1440 | EN 768 | Content AR / EN | Height at 1440 |
|---|---|---|---|---|---|---|---|
| New requests (tab 1) | `/bookings` | 17:5726 | 17:6451 | 33:11387 | 33:12366 | 17:5975 / 33:11390 | 1065 |
| List (tab 3) | `/bookings/list` | 18:5745 | 18:6784 | 33:13105 | 33:14278 | 18:5994 / 33:13108 | 1024 |
| Calendar · Day (tab 2, default view) | `/bookings/calendar` (`?view=day`) | 21:6651 | 21:7282 | 35:13082 | 35:13986 | 21:6900 / 35:13085 | 977 |
| Calendar · Week | `/bookings/calendar?view=week` | 21:7769 | 21:8389 | 35:14621 | 35:15467 | 21:8018 / 35:14624 | 977 |
| Calendar · Month | `/bookings/calendar?view=month` | 22:7741 | 22:8514 | 35:16165 | 35:17104 | 22:7990 / 35:16168 | 920 |
| Today's check-ins (tab 4) | `/bookings/check-ins` | 23:8286 | 23:9133 | 35:17858 | 35:18857 | 23:8535 / 35:17861 | 1315 |
| Booking detail | `/bookings/:id` | 27:9003 | 27:9586 | 35:19692 | 35:20478 | 27:9252 / 35:19695 | 1195 |
| New booking (step 4 of 5) | `/bookings/new` | 29:9575 | 29:10641 | 35:21119 | 35:21997 | 29:9824 / 35:21122 | 989 |
| Case · draft | `/bookings/cases/:id` | 37:17795 | 37:18537 | 41:20130 | 41:21015 | 37:18044 / 41:20133 | 1259 |
| Case · plan sent | `/bookings/cases/:id` (status `sent`) | 37:19927 | 37:20418 | 41:21673 | 41:22437 | 37:19930 / 41:21676 | 1185 |
| Pay at clinic | `/bookings/cases/:id/pay` | 37:20988 | 37:21398 | 41:23057 | 41:23697 | 37:21237 / 41:23060 | 1024 |

The query-param form for the calendar view is a suggestion. Wave 1 `routes.js` has a single `/bookings/calendar` tab and nothing more specific.

### 1.2 States (1440 only)

| State | AR frame (content) | EN frame | Drawn on |
|---|---|---|---|
| Loading | 31:11425 (31:11674) | 35:22666 | List |
| Empty | 31:11986 (31:12235) | 35:23389 | New requests |
| Error | 31:12385 (31:12634) | 35:24022 | List |
| Case · empty plan | 38:20388 (38:20391) | 41:24200 | Case draft |
| Pay · code expired | 38:20845 (38:20848) | 41:24928 | Pay at clinic |

The sections are **Bookings · States** `31:11423` and **Bookings · Overlays** `31:10270`. The case overlays are in `38:19404`.

### 1.3 Overlays

| Overlay | AR | EN | Kind |
|---|---|---|---|
| Decline request | 31:10476 | 35:24642 | Dialog |
| Reschedule | 31:10635 | 35:24718 | Dialog, 720 wide |
| Cancel booking | 31:10986 | 35:24925 | AlertDialog |
| Check in | 31:11085 | 35:24949 | Dialog |
| No-show | 31:11224 | 35:25000 | AlertDialog |
| Open case | 38:19609 | 41:25598 | Dialog |
| Add service | 38:19747 | 41:25649 | Dialog |
| Send plan | 38:19908 | 41:25740 | Dialog |
| Record cash | 38:20006 | 41:25775 | Dialog |
| Remove service | 38:20149 | 41:25832 | AlertDialog |

### 1.4 Toasts

All toasts are 360 wide (AR height 76, EN height 68).

| Toast | AR | EN |
|---|---|---|
| Accepted | 31:11277 | 35:25024 |
| Declined | 31:11305 | 35:25050 |
| Rescheduled | 31:11327 | 35:25077 |
| Cancelled | 31:11354 | 35:25093 |
| Checked in | 31:11376 | 35:25119 |
| No-show | 31:11398 | 35:25135 |
| Booking created | 31:11420 | 35:25151 |
| Sent in | 32:11921 | 35:25167 |
| Session finished | 32:11943 | 35:25183 |
| Details sent | 32:11965 | 35:25199 |
| Case opened | 38:20202 | 41:25860 |
| Service added | 38:20224 | 41:25886 |
| Service removed | 38:20251 | 41:25902 |
| Draft saved | 38:20273 | 41:25928 |
| Plan sent | 38:20295 | 41:25944 |
| Reminder sent | 38:20317 | 41:25960 |
| New code | 38:20339 | 41:25976 |
| Cash recorded | 38:20361 | 41:25992 |
| Patient paid | 38:20383 | 41:26008 |

### 1.5 Shell on these frames (Wave 1)

- Breadcrumb:
  - «الرئيسية › الحجوزات» / Home › Bookings
  - «… › الحالة NB-C-2207» / … › Case NB-C-2207
  - «… › الدفع في العيادة» / … › Pay at clinic
- Sidebar Bookings badge **4**, Home care 3, Reviews 2, Notifications 5.
- Hospital: «مستشفى طيبة · فرع العزيزية» / Taiba Hospital · Aziziyah branch.
- Tabs row:
  - Tabs, RTL order: «الطلبات الجديدة · التقويم · القائمة · الحضور اليوم» / New requests · Calendar · List · Today's check-ins.
  - Page actions on the same row: «حجز جديد» (primary, `add` icon) and «تصدير» (outline, export icon) / New booking · Export.
- **768**: page actions collapse to one round icon-only primary button. It is `+` on the tabs, `send` on the case page and `tick-circle` on the detail page (UNSURE for detail). The secondary action (Export, Save draft, Reschedule) is not visible at 768.
  - **UNSURE** where it goes. Suggestion: an overflow `⋯`, or keep it in the page body.

---

## 2. Copy per screen (AR / EN, word for word)

Money is shown as «180.00 ر.س» in AR and «SAR 180.00» in EN.

### 2.1 New requests `/bookings`

**SLA alert**: DS `Alert`, variant info, icon `info-circle`, full width.
- Title: «ردّ خلال 15 دقيقة» / Reply within 15 minutes
- Body: «الطلب اللي ما ترد عليه في وقته نعرضه على مزوّد ثاني، عشان ما يبقى المريض معلّق.» / A request you don't answer in time goes to another provider, so the patient isn't left waiting.

**KPI row**: 4 × `StatCard`. 1440: 4 in a row. 768: 2×2. RTL order:

| # | Label | Value | Sub-line | Icon |
|---|---|---|---|---|
| 1 | بانتظار ردك / Awaiting reply | 4 | أقربها يخلص بعد 3 دقائق / Next one expires in 3 min | `timer-1` |
| 2 | نسبة القبول / Acceptance rate | 96% | delta chip **+2%** (success) + «متوسط الرد 6 دقائق» / Avg. reply 6 min | `tick-circle` |
| 3 | قبلتها اليوم / Accepted today | 11 | من 12 طلب وصل اليوم / Of 12 requests today | `calendar-tick` (**UNSURE**: a calendar-family icon) |
| 4 | اعتذرت هالأسبوع / Declined this week | 2 | أقل من الأسبوع الماضي بـ 3 / 3 fewer than last week | `close-circle` |

**Request cards**:
- Layout: grid of 2 per row at 1440 (each 552 wide), 1 per row at 768.
- Sort: least time left first. RTL reading order: Lama, Abdulrahman / Hind, Yousef.
- Card anatomy:
  - Header row: `Avatar` 40 (initials) + name (Label/strong) + meta line (Caption muted). The countdown chip sits at the end (`CountdownChip`).
  - Separator.
  - 3 icon lines: `stethoscope` service · doctor; `calendar` when; `wallet-money` price · payment.
  - Footer: 2 equal-width buttons: «قبول» primary with `tick-circle`, and «اعتذار» outline.
- **INCONSISTENT** (button order): AR draws Accept on the **left** and Decline on the right, which breaks the RTL rule (primary rightmost). EN draws Decline then Accept, which is correct. **Build: AR primary on the right.**
- Countdown chip text: AR «باقي 3:05» / EN «3:05 left».
  - Tone `destructive` when under 5 min (`countdownTone` urgentBelowSec 300).
  - Otherwise `warning`.
  - Icon `timer-1`.

| Booking | Name (AR / EN) | Initials | Meta (AR / EN) | Service · doctor (AR / EN) | When (AR / EN) | Price · payment (AR / EN) | Left |
|---|---|---|---|---|---|---|---|
| NB-B-4823 | لمى السبيعي / Lama Al-Subaie | لس / LS | 6 سنوات · عبر نبضي · مع ولي الأمر / 6 yrs · via Nabdi · with guardian | كشف أطفال · د. فهد العنزي / Paediatrics visit · Dr. Fahad Al-Anazi | اليوم، الأحد 4 رجب · 6:30 م / Today, Sun 4 Rajab · 6:30 PM | 180.00 ر.س · مدفوعة عبر نبضي / SAR 180.00 · paid via Nabdi | 3:05 (destructive) |
| NB-B-4822 | عبدالرحمن الحربي / Abdulrahman Al-Harbi | عح / AH | 47 سنة · عبر نبضي / 47 yrs · via Nabdi | كشف عظام · د. خالد المطيري / Orthopaedics visit · Dr. Khalid Al-Mutairi | بكرة، الاثنين 5 رجب · 9:30 ص / Tomorrow, Mon 5 Rajab · 9:30 AM | 200.00 ر.س · مدفوعة عبر نبضي / SAR 200.00 · paid via Nabdi | 8:15 |
| NB-B-4821 | هند الغامدي / Hind Al-Ghamdi | هغ / HG | 31 سنة · عبر نبضي / 31 yrs · via Nabdi | كشف باطنة · د. ريم الشهري / Internal medicine visit · Dr. Reem Al-Shehri | اليوم، الأحد 4 رجب · 4:00 م / Today, Sun 4 Rajab · 4:00 PM | 150.00 ر.س · مدفوعة عبر نبضي / SAR 150.00 · paid via Nabdi | 12:40 |
| NB-B-4824 | يوسف الزهراني / Yousef Al-Zahrani | يز / YZ | 28 سنة · عبر نبضي / 28 yrs · via Nabdi | تنظيف أسنان · د. نوف الدوسري / Teeth cleaning · Dr. Nouf Al-Dosari | الأربعاء 7 رجب · 11:00 ص / Wed 7 Rajab · 11:00 AM | 250.00 ر.س · الدفع في العيادة / SAR 250.00 · pay at clinic | 14:20 |

Lama is 6 years old and comes with a guardian, so the Decline copy uses the feminine forms («بلّغها», «للمريضة»).

### 2.2 List `/bookings/list`

**FilterBar**, RTL order:
- `SearchInput`, placeholder «دوّر على مريض أو رقم حجز» with a ⌘K hint / Search patient or booking no.
- `Select` «كل العيادات» / All clinics.
- Date-range trigger «هالأسبوع · 4–10 رجب» / This week · 4–10 Rajab. Use the DS date field with range; the week starts Sunday.
- `Select` «كل الحالات» / All statuses.
- Button «مسح الفلاتر» (ghost or outline, sm) / Reset filters.

**Active chips row**:
- `FilterChip` × 3: «نبضي» «أونلاين» «حضوري» / Nabdi · Online · Walk-in. These are channel chips.
- Button «مسح الكل» (sm outline) / Clear all.
- Count «24 حجز» / 24 bookings.
- **INCONSISTENT**: in EN, the Reset and Clear-all buttons still read the default "Book now". Use «Reset filters» / «Clear all».

**DataTable columns** (RTL order):
- المريض / Patient: Avatar + name + sub-line «service · channel».
- الطبيب / Doctor.
- الموعد / Time.
- الحالة / Status: Badge.
- المبلغ / Amount.
- Actions: icon button `more` (⋯). **UNSURE**: the menu items are not drawn. Suggestion: «افتح الحجز» / Open, «غيّر الموعد», «ألغِ الحجز».
- Clicking a row opens `/bookings/:id`.

**Status badges**:

| Key | AR | EN | Tone |
|---|---|---|---|
| `confirmed` | مؤكد | Confirmed | primary-soft |
| `checked-in` (in-session/done) | حضر | Checked in | success-soft |
| `waiting` | بالانتظار | Waiting | info-soft |
| `no-show` | لم يحضر | No-show | destructive-soft |
| `cancelled` | ملغي | Cancelled | muted |
| `rescheduled` | تغيّر موعده | Rescheduled | warning-soft |

**Rows**, top to bottom:

| No. | Patient (AR / EN) | Sub-line (AR / EN) | Doctor | Time | Status | Amount |
|---|---|---|---|---|---|---|
| NB-B-4821 | هند الغامدي / Hind Al-Ghamdi | كشف باطنة · عبر نبضي / Internal medicine · via Nabdi | د. ريم الشهري | الأحد 4 رجب · 4:00 م | مؤكد | 150.00 |
| NB-B-4790 | محمد القحطاني / Mohammed Al-Qahtani | مراجعة عظام · أونلاين / Orthopaedic follow-up · online | د. خالد المطيري | الأحد 4 رجب · 10:30 ص | حضر | 200.00 |
| NB-B-4795 | نورة المالكي / Noura Al-Malki | كشف أطفال · حضوري / Paediatrics · walk-in | د. فهد العنزي | الأحد 4 رجب · 11:00 ص | بالانتظار | 180.00 |
| NB-B-4772 | تركي البقمي / Turki Al-Buqami | حشو أسنان · عبر نبضي / Dental filling · via Nabdi | د. نوف الدوسري | الأحد 4 رجب · 9:00 ص | لم يحضر | 400.00 |
| NB-B-4810 | ريان الشمري / Rayan Al-Shammari | كشف باطنة · عبر نبضي | د. ريم الشهري | الاثنين 5 رجب · 10:00 ص | مؤكد | 150.00 |
| NB-B-4813 | أمل الزهراني / Amal Al-Zahrani | تنظيف أسنان · أونلاين / Teeth cleaning · online | د. نوف الدوسري | الاثنين 5 رجب · 1:00 م | مؤكد | 250.00 |
| NB-B-4801 | سلطان العمري / Sultan Al-Omari | كشف عظام · حضوري / Orthopaedics · walk-in | د. خالد المطيري | الثلاثاء 6 رجب · 9:30 ص | ملغي | 200.00 |
| NB-B-4806 | جود الحارثي / Joud Al-Harthi | تطعيم أطفال · عبر نبضي / Child vaccination · via Nabdi | د. فهد العنزي | الثلاثاء 6 رجب · 5:00 م | تغيّر موعده | 120.00 |

- Footer: «عرض 8 من 24 حجز» / Showing 8 of 24 bookings, plus a `Pager`.
- **INCONSISTENT**: the pager draws 1 2 3 … 10, but 24 rows at 8 per page is 3 pages. Compute it from the data.
- **INCONSISTENT** (list vs other screens):
  - Hind NB-B-4821 is **confirmed** here but **awaiting reply** on the Requests tab and the Day view.
  - Mohammed is «أونلاين» here but has a Nabdi badge on Check-ins and the case is «الكشف مدفوع عبر نبضي».
  - Noura is «حضوري» here but has a Nabdi badge on Check-ins.
  - Suggestion: Hind = `awaiting-reply` (shown in the list as a request, or left out of it), Mohammed = nabdi, Noura = walk-in.

### 2.3 Calendar `/bookings/calendar`

**Toolbar**: `CalendarToolbar`. RTL order: prev/next arrows + «اليوم» / Today, then the date title, then on the far side the view `Tabs` «يوم · أسبوع · شهر» / Day · Week · Month, and the group-by `Select`.
- Day: «حسب الطبيب» / By doctor.
- Week: «عيادة الأسنان» / Dental clinic.
- Month: «كل العيادات» / All clinics.
- At 768 the group-by select is not visible (**UNSURE**).

**Day** (Sun 4 Rajab):
- Title: «الأحد 4 رجب 1448 · 13 ديسمبر 2026» / Sun 4 Rajab 1448 · 13 Dec 2026. At 768 EN shows only «Sun 4 Rajab 1448».
- **INCONSISTENT**: inside AR text, Gregorian dates must use Latin month names (brief §7). Build it as «13 Dec 2026» or per the Wave 1 date helper.
- Doctor columns, RTL order. The head is name + «specialty · n حجوزات»:
  - د. ريم الشهري «الباطنة · 5 حجوزات» / Dr. Reem Al-Shehri · Internal med. · 5 bookings
  - د. خالد المطيري «العظام · 3 حجوزات» / Orthopaedics · 3 bookings
  - د. فهد العنزي «الأطفال · 4 حجوزات» / Paediatrics · 4 bookings
  - د. نوف الدوسري «الأسنان · 4 حجوزات» / Dental · 4 bookings
- 768: 3 columns + swipe. Hint from the DS `DayGrid`: «اسحب يمين ويسار عشان تشوف باقي الأطباء (د. نوف الدوسري)» / Swipe sideways to see more doctors (Dr. Nouf Al-Dosari).
- Grid 8:00–19:00, `HOUR_PX` 56, now line (destructive) at 10:40.
- A block shows name, plus «service · time» when it is 45 min or longer (e.g. «تقويم · 10:00 ص»).
- Block tones: confirmed = primary-soft; checked-in = success; waiting = info; awaiting-reply = dashed amber (warning); no-show = destructive; break «استراحة» / Break = muted.

| Doctor | Blocks (start, length, status) |
|---|---|
| Reem | Faisal Al-Dosari 9:00 30m checked-in · Maha Al-Asiri 10:00 30m confirmed (**INCONSISTENT**: she is "waiting" on Check-ins; should be `waiting`) · Break 12:00 60m · Omar Bawazir 14:00 30m confirmed · Hind Al-Ghamdi 16:00 30m awaiting-reply |
| Khalid | Mohammed Al-Qahtani 10:30 45m checked-in · Badr Al-Shahrani 11:30 45m · Break 13:00 60m · Salman Al-Qarni 15:00 45m |
| Fahad | Noura Al-Malki 11:00 30m waiting · Layan Al-Ghamdi 12:30 30m · Abdullah Al-Saedi 16:30 30m · Lama Al-Subaie ≈18:15 awaiting-reply |
| Nouf | Turki Al-Buqami 9:00 45m no-show · Rahaf Al-Sulami 10:00 60m confirmed «تقويم · 10:00 ص» (**INCONSISTENT**: she is "in session" on Check-ins) · Majed Al-Rashidi 13:00 45m · Dana Al-Faifi 17:00 45m |

**INCONSISTENT** (Day view):
- Reem's head says 5 bookings, but 4 patient blocks are drawn. Compute the head from the data.
- Lama's block sits at about 18:15, but her request says 6:30 PM. Use 18:30.

**Legend**: `CalendarLegend` «مؤكد · حضر · بالانتظار · بانتظار ردك · لم يحضر» / Confirmed · Checked in · Waiting · Awaiting reply · No-show.

**Week** (group: Dental clinic):
- Title: «من 4 إلى 10 رجب 1448 · 13 إلى 19 ديسمبر» (the same Latin-month note applies).
- Column head: «الأحد 4 · 4 حجوزات».
- Friday column: «مغلق» / Closed, a muted full-height block (`closedWeekdays [5]`).

| Day | Blocks |
|---|---|
| Sun 4 | = Nouf's day: Turki 9:00 no-show · Rahaf 10:00 60m · Majed 13:00 · Dana 17:00 |
| Mon 5 | Turki Al-Otaibi 10:00 · Amal Al-Zahrani 13:00 |
| Tue 6 | Khalid Al-Sahli 9:00 · Reem Al-Qurashi 11:00 · Saud Al-Marri 16:00 |
| Wed 7 | Yousef Al-Zahrani 11:00 awaiting-reply · Haifa Al-Omari 14:00 60m |
| Thu 8 | Naif Al-Harbi 9:00 · Shahad Al-Balawi 12:00 |
| Fri 9 | Closed |
| Sat 10 | Waad Al-Juhani 10:00 60m · Iyad Al-Thubaiti 15:00 |

The week has 15 bookings in total.

**Month** (group: All clinics):
- Title: «رجب 1448 · ديسمبر 2026 إلى يناير 2027» / Rajab 1448 · Dec 2026 – Jan 2027.
- Weeks start Sunday. Outside days are 26–29 Jumada II (6–9 Dec) and 1 Sha'ban (9 Jan). 1 Rajab = Thu 10 Dec.
- `MonthGrid` cell: Hijri day + Gregorian small, «n حجز» / n bookings, and a load bar.
  - Load bar is amber when the count is 16 or more (`nearFullAt 16`, `capacity 28`).
  - Awaiting chip «n بانتظار ردك» / n awaiting.
  - Fridays «مغلق».
- Footnote: «الشريط تحت الرقم يوضّح زحمة اليوم · البرتقالي يعني قرّب يمتلي» / The bar shows how full the day is · amber means nearly full.

| Rajab day | Bookings (awaiting) |
|---|---|
| 1 | 14 |
| 2 | closed |
| 3 | 11 |
| 4 (today) | 18 (+2 awaiting) |
| 5 | 9 (+1) |
| 6 | 12 |
| 7 | 15 (+1) |
| 8 | 11 |
| 9 | closed |
| 10 | 6 |
| 11 | 16 (+1) |
| 12 | 13 |
| 13 | 14 |
| 14 | 10 |
| 15 | 12 |
| 16 | closed |
| 17 | 4 |
| 18 | 9 |
| 19 | 7 |
| 20 | 5 |
| 21 | 6 |
| 22 | 3 |
| 23 | closed |
| 24 | 2 |
| 25 | 4 |
| 26 | 3 |
| 27 | 1 |
| 28 | — |
| 29 | — |
| 30 | closed |

**INCONSISTENT**: the month shows 5 awaiting chips (4 + 5 + 7 + 11 Rajab), but there are 4 requests and the sidebar shows 4. The 11 Rajab chip matches notification «سلمى الشهري · الأحد 11 رجب 4:30 م» from Wave 1. See §6.3.

### 2.4 Today's check-ins `/bookings/check-ins`

**KPI row**: 4 × `StatCard`, RTL order:

| Label | Value | Sub-line |
|---|---|---|
| متوقع اليوم / Expected today | 24 | منهم 15 من نبضي / 15 via Nabdi |
| حضروا / Checked in | 14 | 58% من حجوزات اليوم / 58% of today |
| متوسط الانتظار / Avg. wait | 12 د / 12 min | أقل من أمس بـ 3 دقائق / 3 min less than yesterday |
| لم يحضروا / No-shows | 1 | المريض يقدر يعترض / Patient can dispute |

**Action bar**:
- Hint (Caption muted): «بعد 15 دقيقة من الموعد تقدر تسجّل المريض «لم يحضر»، ويوصله إشعار يقدر يعترض منه» / 15 min after the slot you can mark a no-show; the patient is notified and can dispute it.
- Buttons: «سجّل حضور برمز المريض» (primary, `scan-barcode`) / Check in with patient code → Check-in dialog. «افتح حالة» (outline, `add`) / Open case → Open-case dialog.

**Board**:
- 3 columns at 1440 (RTL order). At 768 the columns stack vertically.
- Column head: title + count `Badge` (secondary) + sub-line.
- Card: Avatar + name + meta line, then a channel badge (نبضي = Nabdi outline/primary-soft, أونلاين = Online info, حضوري = Walk-in secondary) + time chip, then the button row. At 768 the buttons are full width.

| Column | Head (AR / EN) | Count drawn / badge |
|---|---|---|
| 1 | «متوقع يوصلون» «اللي موعدهم اليوم وما وصلوا» / Expected · Booked today, not here yet | 4 / **5** |
| 2 | «بالانتظار» «وصلوا وينتظرون الطبيب» / Waiting · Here, waiting for the doctor | 3 / 3 |
| 3 | «عند الطبيب» «داخل العيادة الحين» / In session · With the doctor now | 2 / 2 |

| Column | Patient | Meta (AR / EN) | Channel | Chip (AR / EN, tone) | Buttons |
|---|---|---|---|---|---|
| Expected | سلطان الحربي / Sultan Al-Harbi | 10:20 ص · د. خالد المطيري / 10:20 AM · Dr. Khalid Al-Mutairi | Nabdi | متأخر 20 دقيقة / 20 min late (destructive) | «سجّل حضوره» primary / Check in + «لم يحضر» outline / No-show |
| Expected | غادة الشمري / Ghada Al-Shammari | 11:00 ص · د. ريم الشهري | Online | بعد 20 دقيقة / In 20 min (info) | Check in |
| Expected | بدر الشهراني / Badr Al-Shahrani | 11:30 ص · د. خالد المطيري | Walk-in | — | Check in |
| Expected | ليان الغامدي / Layan Al-Ghamdi | 12:30 م · د. فهد العنزي | Nabdi | — | Check in |
| Waiting | مها العسيري / Maha Al-Asiri | موعدها 10:00 ص · د. ريم الشهري / Booked 10:00 AM · Dr. Reem Al-Shehri | Nabdi | تنتظر من 25 دقيقة / Waiting 25 min (warning) | «دخّلها للطبيب» primary / Send in |
| Waiting | نورة المالكي / Noura Al-Malki | موعدها 11:00 ص · د. فهد العنزي | Nabdi (**INCONSISTENT**, see §2.2) | تنتظر من 8 دقائق / Waiting 8 min (info) | Send in |
| Waiting | سارة الزهراني / Sarah Al-Zahrani | حضور مباشر · د. ريم الشهري / Walk-in · Dr. Reem Al-Shehri | Walk-in | تنتظر من 5 دقائق / Waiting 5 min (info) | Send in |
| In session | محمد القحطاني / Mohammed Al-Qahtani | د. خالد المطيري · غرفة 4 / Dr. Khalid Al-Mutairi · Room 4 | Nabdi | من 8 دقائق / 8 min in (success) | «الحالة» primary (`document-text`) / Case → `/bookings/cases/NB-C-2207` + «خلصت الجلسة» outline / Finish session |
| In session | رهف السلمي / Rahaf Al-Sulami | د. نوف الدوسري · غرفة 2 / Dr. Nouf Al-Dosari · Room 2 | Online | من 35 دقيقة / 35 min in (success) | Finish session (outline, full width) |

Notes on the board:
- Wait-chip tone: warning when 20 min or more (UNSURE threshold; 25 = warning, 8 and 5 = info).
- Noura (11:00) waiting since 10:32 means she arrived early. That is fine.
- **INCONSISTENT**: Sultan at 10:20 with Khalid overlaps Mohammed at 10:30 with Khalid, and he is not in the Day view. Ghada with Reem at 11:00 is not in the Day view either. Seed them so the Day view and the board agree, e.g. Sultan with another doctor, Ghada in Reem's free 11:00 slot.
- The "Expected" badge says 5 but 4 cards are drawn. Compute it from the data. Omar Bawazir at 14:00 is a natural 5th card (confirmed, today, not arrived).

### 2.5 Booking detail `/bookings/:id` (drawn for Omar Bawazir)

- Page actions: «سجّل حضوره» primary `tick-circle` / Check in, and «غيّر الموعد» outline `calendar` / Reschedule.
- Status row: badges «مؤكد» (primary-soft) / Confirmed and «نبضي» (outline) / Nabdi, then the id `NB-B-4821` (Caption, LTR).
- **INCONSISTENT**: NB-B-4821 is Hind's request id everywhere else. Give Omar his own id (suggestion **NB-B-4818**) and use it in the route and toasts.

**Main column**

«تفاصيل الحجز» / Booking details: a key-value grid, 3 columns.

| Key (AR / EN) | Value (AR / EN) |
|---|---|
| الخدمة / Service | مراجعة باطنة · 30 دقيقة / Internal med. follow-up · 30 min |
| الطبيب / Doctor | د. ريم الشهري / Dr. Reem Al-Shehri |
| الموعد / Time | الأحد 4 رجب 1448 · 2:00 م / Sun 4 Rajab 1448 · 2:00 PM, with sub-line «13 ديسمبر 2026» (Latin-month note applies) / 13 Dec 2026 |
| العيادة / Clinic | الباطنة · الدور الثاني / Internal medicine · 2nd floor |
| طريقة الحجز / Booked through | تطبيق نبضي / Nabdi app |
| وقت الطلب / Requested | 2 رجب 1448 · 9:12 م / 2 Rajab 1448 · 9:12 PM |

- Muted note box «ملاحظة المريض» / Patient note: «أبغى أراجع نتيجة تحليل السكر التراكمي، وعندي صداع خفيف من أسبوع.» / I want to go over my HbA1c result, and I've had a mild headache for a week.
- Card actions (sm outline): «ألغِ الحجز» `close-circle` / Cancel booking → Cancel alert. «اطبع» `printer` / Print → `window.print`.

«سجل الحجز» / Booking activity: `VisitTimeline` with dots (grey for the first, primary for the rest).

| Event (AR / EN) | When |
|---|---|
| طلب المريض الحجز من تطبيق نبضي / Patient requested via the Nabdi app | 2 رجب · 9:12 م |
| قبلت سارة العتيبي الحجز / Sarah Al-Otaibi accepted the booking | 2 رجب · 9:20 م |
| انرسل التأكيد برسالة نصية وواتساب وتطبيق نبضي / Confirmation sent by SMS, WhatsApp and the Nabdi app | 2 رجب · 9:20 م |
| انرسل تذكير قبل الموعد بيوم / Reminder sent one day before | 3 رجب · 2:00 م |

**Side column** (380 wide)

«المريض» / Patient:
- عمر باوزير (عب / OB), «34 سنة · ذكر · رقم الملف 208114» / 34 yrs · Male · File 208114.
- `call` icon line «+966 5• ••• 4821» (masked, LTR).
- `sms` icon line «ما فيه بريد مسجّل» / No email on file.
- `clock` line «3 زيارات قبل · آخرها 12 جمادى الأولى» / 3 past visits · last 12 Jumada I.
- Button «افتح ملف المريض» (sm outline, full width) / Open patient file. **UNSURE** target: there is no patient module in v1. Suggestion: disabled with a tooltip, or a toast «قريب».

«الدفع» / Payment:
- Badge «يدفع في العيادة» (warning) / Pay at clinic.
- سعر الخدمة / Service price: 250 ر.س / SAR 250.
- «التأمين · بوبا (يتحمّل 80%)» / Insurance · Bupa (covers 80%): −200 ر.س.
- Separator.
- «على المريض» / Patient pays: **50 ر.س** / SAR 50.
- These amounts have no decimals here, while everywhere else uses .00. Suggestion: use .00 consistently via the money helper.

«أرسل للمريض» / Send to patient: `SendToPatient`.
- Sub-line «نعرض الطرق اللي عندنا بياناتها في ملفه» / Only channels with contact details in their file.
- Checkbox rows:
  - رسالة نصية / SMS (masked number under it, checked).
  - واتساب / WhatsApp (masked number, checked).
  - البريد / Email: disabled, «ما عندنا بريده في الملف» / No email in their file.
  - تطبيق نبضي / Nabdi app «يوصله إشعار في التطبيق» / Gets an in-app notification (checked).
- Buttons: «أرسل التفاصيل» primary `send-2` / Send details → toast «أرسلنا التفاصيل». «اطبعها» outline `printer` / Print.
- **INCONSISTENT** (privacy): the detail page shows a masked phone, while the Case page says contacts never show. DESIGN_LOG allows a masked number on the booking detail, so keep the masked number only (never the full number) and never show it on cases.

**INCONSISTENT** (insurance): Omar is a Nabdi booking with pay-at-clinic and insurance. Nabdi commission is on the 250.00 gross or on the 50.00 paid? Not specified. Suggestion: commission on the gross 250.00, billed monthly, per `breakdown(25000, {channel:'nabdi', payment:'clinic'})`.

### 2.6 New booking `/bookings/new` (only step 4 is drawn)

- `Stepper` (5 steps): «المريض · الخدمة · الطبيب · الموعد · التأكيد» / Patient · Service · Doctor · Time · Confirm. Steps 1–3 are done (tick), 4 is current.
- **Main card** «وش الوقت المناسب؟» / Which time works?
  - Info `Alert` «الأوقات المحجوزة والإجازات مقفلة تلقائيًا» / Booked times and leave days are locked automatically.
  - `TimeSlotPicker`: title «اختر الوقت مع د. ريم الشهري» / Pick a time with Dr. Reem Al-Shehri, sub-line «رجب 1448هـ» / Rajab 1448 AH, with prev/next arrows.
  - `DayChip` × 7, each showing weekday, Hijri day and Gregorian day: Sun 4/13, Mon 5/14 (selected), Tue 6/15, Wed 7/16, Thu 8/17, Fri 9/18 (disabled), Sat 10/19.
  - «الصباح» `sun-1` / Morning: 9:00, 9:30, 10:00 (booked, disabled), 10:30, 11:00, 11:30.
  - «المساء» `moon` / Evening: 4:00, 4:30 (selected), 5:00, 5:30 (booked), 6:00, 6:30.
  - Footer line «الاثنين 5 رجب · 4:30 م» / Mon 5 Rajab · 4:30 PM.
- **Side card** «ملخص الحجز» / Booking summary:
  - Avatar OB, «عمر باوزير», «رقم الملف 208114» / File 208114.
  - Rows: الخدمة «مراجعة باطنة · 30 دقيقة» · الطبيب «د. ريم الشهري» · الموعد «الاثنين 5 رجب · 4:30 م» · السعر «250 ر.س».
  - `Select` «طريقة الحجز» / Booked through, value «حضوري» / Walk-in. Options: نبضي / أونلاين / حضوري.
  - `Textarea` «ملاحظة للطبيب (اختياري)» / Note for the doctor (optional), placeholder «اكتب أي شي يحتاج الطبيب يعرفه» / Anything the doctor should know.
- **Footer** (under the main card): «رجوع» outline with arrow / Back, and «كمّل للتأكيد» primary with arrow at the end / Continue to confirm. AR order: primary rightmost.
- **DS gap / design gap**: steps 1 (patient search), 2 (service), 3 (doctor) and 5 (confirm) are not drawn. See §8.
- Finish → toast «انحجز الموعد» → `/bookings/:newId`.
- **INCONSISTENT**: this is a new booking for Omar on Mon 5 Rajab 4:30 PM, the same slot the Reschedule dialog picks for him. Use them as two separate demo paths; don't seed both.

### 2.7 Case `/bookings/cases/NB-C-2207`: draft

Layout at 1440:
- Main column (2/3): Doctor's notes, then Treatment plan.
- Side column: What you'll earn, Patient, Where do we send the plan?, Paying here instead?
- At 768 it is one column: notes (textareas stacked), plan, then earn + patient side by side, then send + pay side by side.

- Page actions: «احفظ مسودة» outline / Save draft. «أرسل الخطة للمريض» primary `send` / Send plan to patient.
- Status row: «مسودة» (secondary) / Draft, «الكشف مدفوع عبر نبضي» (success) / Consultation paid via Nabdi, and the id `NB-C-2207`.

«ملاحظات الطبيب» / Doctor's notes: 2 × `Textarea`, side by side.
- «الشكوى» / Complaint: «ألم في الركبة اليمين من 3 أسابيع، يزيد مع الدرج والجلوس الطويل.» / Right knee pain for 3 weeks, worse on stairs and after long sitting.
- «التشخيص» / Diagnosis: «التهاب خفيف في وتر الرضفة، ونحتاج رنين نتأكد ما فيه تمزق.» / Mild patellar tendinitis; MRI to rule out a tear.

«خطة العلاج» / Treatment plan:
- Header button «أضف خدمة» outline sm `add` / Add service → Add-service dialog.
- Sub-line «الخدمات والأسعار من قائمتك المعتمدة في نبضي، وتقدر تعدّل السعر داخل الحد المسموح.» / Services and prices come from your approved Nabdi list; you can adjust a price within its allowed range.
- Table columns: «الخدمة» / Service · «الجلسات» (88) / Sessions · «سعر الجلسة» (180) / Unit price · «الإجمالي» (120) / Subtotal · remove (40, icon button `trash` outline).
- Sessions and unit price are inline `Input`s. The hint under the price is «المسموح من X إلى Y» / Allowed X to Y.

| Service (AR / EN) | Sub-line (AR / EN) | Sessions | Unit | Allowed | Subtotal |
|---|---|---|---|---|---|
| جلسة علاج طبيعي للركبة / Knee physiotherapy session | علاج طبيعي · 45 دقيقة / Physiotherapy · 45 min | 8 | 180 | 160–200 | 1,440.00 |
| رنين مغناطيسي للركبة / Knee MRI | أشعة · مرة وحدة / Imaging · once | 1 | 850 | 800–900 | 850.00 |
| مراجعة عظام / Orthopaedic follow-up | د. خالد المطيري · 20 دقيقة / Dr. Khalid Al-Mutairi · 20 min | 2 | 150 | 140–170 | 300.00 |

- Total row (muted bg): «إجمالي الخطة · 11 جلسة وخدمة» / Plan total · 11 sessions & services, **2,590.00 ر.س**.

«وش بيوصلك» / What you'll earn (side): `SummaryBox` rows.

| Row (AR / EN) | Amount |
|---|---|
| إجمالي الخطة / Plan total | 2,590.00 |
| عمولة نبضي (10%) / Nabdi commission (10%) | −259.00 |
| رسوم بوابة الدفع (2.5%) / Payment gateway fees (2.5%) | −64.75 |
| **الصافي لك / Your net** (primary colour) | **2,266.25** |

- Note: «ينزل في تسويتك الأسبوعية، كل جلسة بعد ما يأكدها المريض برمزه.» / Paid in your weekly settlement, each session once the patient confirms it with their code.
- Copy check: «يأكدها» is probably a typo for «يأكّدها/يؤكدها». **UNSURE**; keep as drawn unless the lead fixes it.

«المريض» / Patient:
- محمد القحطاني (مق / MQ) «41 سنة · ذكر · رقم الملف 211507» / 41 yrs · Male · File 211507.
- Muted note with `shield-tick`: «بيانات تواصل المريض ما تظهر لك، والإرسال يصير عن طريق نبضي.» / The patient's contact details stay hidden; everything is sent through Nabdi.
- **No phone or email lines** on the case.

«وين نرسل الخطة؟» / Where do we send the plan? (Checkbox rows):
- تطبيق نبضي «يوافق ويدفع من التطبيق» / Nabdi app · Approves and pays in the app (checked).
- رسالة نصية «فيه رقم جوال في ملفه» / SMS · Mobile number on file (checked).
- واتساب «فيه رقم جوال في ملفه» / WhatsApp · Mobile number on file (checked).
- البريد «ما عنده بريد في ملفه» / Email · No email on file (disabled).

«يبي يدفع هنا؟» / Paying here instead?:
- «اعرض له رمز الدفع يمسحه بجواله، أو سجّل الدفع كاش.» / Show a payment code to scan with their phone, or record cash.
- Button «ادفع في العيادة» outline sm full-width, icon `scan` (QR) / Pay at clinic → `/bookings/cases/NB-C-2207/pay`.

### 2.8 Case: plan sent (status `sent`)

- Page actions: «عدّل الخطة» outline / Edit plan, and «ذكّر المريض» primary `notification` / Remind patient → toast «أرسلنا تذكير للمريض».
- Status row: «بانتظار موافقة المريض» (warning) / Awaiting patient approval, and «الكشف مدفوع عبر نبضي» (success).
- The notes textareas and the plan inputs are **disabled**. There is no remove column and no Add-service button.
- Plan sub-line becomes «الخطة مقفلة لين يرد المريض. لو تبي تعدّل، المريض يستلم نسخة جديدة.» / The plan is locked until the patient replies. Editing sends them a new version.
- The send card is replaced by «وين وصلت الخطة؟» / Where is the plan? (timeline):

| Event (AR / EN) | Sub-line | Dot |
|---|---|---|
| انرسلت الخطة / Plan sent | 10:41 ص · تطبيق نبضي ورسالة نصية وواتساب / 10:41 AM · Nabdi app, SMS and WhatsApp | primary |
| فتحها المريض في التطبيق / Patient opened it in the app | 10:44 ص | primary |
| بانتظار موافقته والدفع / Waiting for approval and payment | نذكّره تلقائيًا بعد ساعتين / Auto-reminder in 2 hours | amber |

- **INCONSISTENT**: 10:41 and 10:44 are after the demo clock (10:40). Stamp `sentAt` at the moment of sending, and show "opened" only after a simulated event (or seed it as `now + 3 min`).
- «عدّل الخطة» goes back to the draft state with `version + 1`. On send, the toast and the timeline say it is a new version.

### 2.9 Pay at clinic `/bookings/cases/NB-C-2207/pay`

There are no page actions on this page. Layout: payment code card on the main side, summary on the side (420).

«رمز الدفع» / Payment code (`PaymentCodeCard`):
- Expiry chip (warning, `clock`) «ينتهي بعد 9:42» / Expires in 9:42.
- «خلّ المريض يمسح الرمز بكاميرا جواله، ويدفع من صفحة نبضي الآمنة.» / Have the patient scan it with their phone camera and pay on Nabdi's secure page.
- QR 234 px.
- Amount «2,590.00 ر.س» (Heading 2).
- «رقم الدفع» / Payment no. **NB-P-5531**.
- Waiting pill with `Spinner`: «ننتظر المريض يدفع… الصفحة تتحدّث لحالها» / Waiting for the patient to pay… this page updates itself.
- Methods line: «مدى · بطاقات ائتمانية · Apple Pay · تمارا» / mada · credit cards · Apple Pay · Tamara.
- Buttons: «رمز جديد» outline `refresh` / New code, and «اطبع الرمز» outline `printer` / Print code.

«وش بيدفع» / What they're paying:

| Row (AR / EN) | Amount |
|---|---|
| جلسة علاج طبيعي للركبة × 8 / Knee physiotherapy × 8 | 1,440.00 |
| رنين مغناطيسي للركبة × 1 / Knee MRI × 1 | 850.00 |
| مراجعة عظام × 2 / Orthopaedic follow-up × 2 | 300.00 |
| **الإجمالي شامل الضريبة / Total incl. VAT** | **2,590.00** |

The EN rows shorten "Knee physiotherapy session" to "Knee physiotherapy". That is fine as drawn.

«دفع كاش؟» / Paying cash?:
- «سجّل المبلغ اللي استلمته. عمولة نبضي تنضاف على فاتورتك الشهرية.» / Record the amount you received. Nabdi's commission is added to your monthly invoice.
- Button «سجّل دفع كاش» outline full-width `money` / Record a cash payment → Record-cash dialog.

Button «رجوع للحالة» outline full-width with arrow (`arrow-right` in AR, `arrow-left` in EN) / Back to case.

**Code expired state** (38:20848 / 41:24928):
- The chip becomes destructive «انتهى الرمز» / Code expired.
- The QR is greyed out (muted).
- The pill text becomes «انتهت صلاحية الرمز بعد 10 دقائق. سوّ رمز جديد للمريض.» / The code expired after 10 minutes. Make a new one for the patient. There is no spinner.
- «رمز جديد» becomes **primary**. Print stays outline.

---

## 3. Overlays and toasts

All dialogs use `ResponsiveDialog` (a Dialog at desktop size). Alerts use `AlertDialog`, which has no ×.

Footer order:
- AR: the button group sits at the visual left (dialog end) with the **primary on the right of the pair**.
- EN: right-aligned, primary last.
- That follows the rule, so it is not flagged.

Toasts: `notify.success` (green `tick-circle`), `notify.info` (blue info), `notify.warning` (amber `warning-2`). Each toast has a title + body.

### 3.1 Bookings dialogs

| Overlay | Trigger | Title (AR / EN) | Body / fields | Footer (secondary · primary) | On confirm |
|---|---|---|---|---|---|
| **Decline** | «اعتذار» on a request card | ترفض طلب لمى السبيعي؟ / Decline Lama Al-Subaie's request? | Desc «نبلّغها بالسبب ونقترح عليها أوقات ثانية متاحة.» / We'll tell her why and suggest other open times. Label «وش السبب؟» / What's the reason? `RadioGroup`: ما فيه وقت متاح عند الطبيب / No free time with the doctor (default) · الطبيب في إجازة / Doctor on leave · الخدمة ما تتوفر في هالفرع / Service not offered at this branch · سبب ثاني / Another reason. Label «ملاحظة للمريضة» / Note to patient, `Textarea` placeholder «اكتب لها كلمة (اختياري)» / Add a note for her (optional). | «تراجع» / Go back · «ارفض الطلب» **destructive** / Decline request | request → `declined` (reason, note); toast **info** «رفضت الطلب» «بلّغنا المريضة بالسبب واقترحنا أوقات ثانية.» / Request declined · We told her why and suggested other times. The card leaves the list, badge −1. |
| **Accept** (no dialog) | «قبول» | — | — | — | request → `accepted`, booking → `confirmed`; toast success «قبلت الحجز» «أرسلنا التأكيد للمريض.» / Booking accepted · We sent the confirmation to the patient. Badge −1. |
| **Reschedule** (720) | «غيّر الموعد» (detail page action or list ⋯) | غيّر موعد عمر باوزير / Reschedule Omar Bawazir | Desc «اختر يوم ووقت جديد، ونرسل له الموعد بالطرق المتوفرة في ملفه.» / Pick a new day and time; we'll send it through the contacts in his file. Muted box «الموعد الحالي: الأحد 4 رجب · 2:00 م» / Current: Sun 4 Rajab · 2:00 PM. `TimeSlotPicker` title «د. ريم الشهري», sub «رجب 1448هـ» / Rajab 1448 AH; the same days and slots as New booking, Mon 5 at 4:30 selected. `Checkbox` row «بلّغ المريض بالموعد الجديد» / Tell the patient about the new time, sub «رسالة نصية وواتساب وتطبيق نبضي (ما عنده بريد)» / SMS, WhatsApp and Nabdi app (no email on file), checked. | «تراجع» · «احفظ الموعد الجديد» / Save new time | booking `startsAt` updated, status `rescheduled`, activity row; toast success «تغيّر الموعد» «الموعد الجديد الاثنين 5 رجب · 4:30 م.» / Booking rescheduled · New time: Mon 5 Rajab · 4:30 PM. |
| **Cancel** (alert) | «ألغِ الحجز» on detail | تلغي حجز عمر باوزير؟ / Cancel Omar Bawazir's booking? | «موعده الأحد 4 رجب 2:00 م. نبلّغه بالإلغاء وينفتح الوقت لغيره.» / His slot is Sun 4 Rajab, 2:00 PM. We'll tell him and free the slot. | «لا، خلّه» / No, keep it · «إيه، ألغِ الحجز» **destructive** / Yes, cancel it | status `cancelled`; toast **warning** «انلغى الحجز» «بلّغنا المريض وانفتح الوقت.» / Booking cancelled · We told the patient and freed the slot. Stay on detail. |
| **Check in** | «سجّل حضوره» (detail / card) or «سجّل حضور برمز المريض» | سجّل حضور المريض / Check in a patient | «امسح رمز الحجز من جوال المريض أو اكتبه.» / Scan the booking code on the patient's phone or type it. Scan area (muted box, `scan-barcode` 48 in primary) «وجّه الكاميرا على الرمز» / Point the camera at the code. Separator «أو» / or. Label «رمز الحجز (6 أرقام)» / Booking code (6 digits), `OtpField` length 6 (demo shows 482916). | «تراجع» · «سجّل الحضور» / Check in | booking → `waiting` (`checkedInAt`); toast success «سجّلنا حضور عمر باوزير» «صار في قائمة الانتظار عند د. ريم.» / Omar Bawazir checked in · He's now waiting for Dr. Reem. From a card the code can be prefilled or skipped (**UNSURE**: the design always shows the code step). |
| **No-show** (alert) | «لم يحضر» on an Expected card (only after 15 min) | تسجّل سلطان الحربي «لم يحضر»؟ / Mark Sultan Al-Harbi as a no-show? | «مرّت 20 دقيقة على موعده. يوصله إشعار ويقدر يعترض خلال 48 ساعة.» / 20 min have passed since his slot. He's notified and can dispute within 48 hours. | «لا، ننتظره» / No, wait · «إيه، سجّله لم يحضر» **primary** (not destructive) / Yes, mark no-show | status `no-show`, `disputeUntil = now+48h`; toast **warning** «سجّلناه لم يحضر» «يقدر يعترض خلال 48 ساعة.» / Marked as no-show · He can dispute within 48 hours. KPI No-shows +1. |
| **Send in** (no dialog) | «دخّلها للطبيب» | — | — | — | → `in-session` (`room` from the doctor, `sessionStartedAt`); toast success «دخلت مها العسيري عند الطبيب» «صارت في «عند الطبيب» مع د. ريم.» / Maha Al-Asiri sent in · She's now in session with Dr. Reem. |
| **Finish session** (no dialog) | «خلصت الجلسة» | — | — | — | → `done`; toast success «خلصت الجلسة» «انقفل موعد محمد القحطاني وراح للفوترة.» / EN title drawn as "Finish session" (**INCONSISTENT**: the button label was reused; use **"Session finished"**) · Mohammed Al-Qahtani's visit closed and sent to billing. |
| **Send details** (no dialog) | «أرسل التفاصيل» on detail | — | — | — | activity row; toast success «أرسلنا التفاصيل» «وصلت لعمر باوزير برسالة نصية وواتساب ونبضي.» / Details sent · Sent to Omar Bawazir by SMS, WhatsApp and Nabdi. Body lists the **checked** channels. |
| **Booking created** | «كمّل للتأكيد» → step 5 confirm | — | — | — | toast success «انحجز الموعد» «أرسلنا التفاصيل لعمر باوزير.» / Booking created · We sent the details to Omar Bawazir. → detail. |

### 3.2 Case dialogs

| Overlay | Trigger | Title (AR / EN) | Body / fields | Footer | On confirm |
|---|---|---|---|---|---|
| **Open case** | «افتح حالة» (Check-ins bar) | افتح حالة للمريض / Open a case | «امسح رمز المريض من تطبيق نبضي عشان تبدأ الحالة. الكشف مدفوع مسبقًا.» / Scan the patient's Nabdi code to start the case. The consultation is prepaid. Scan area «وجّه الكاميرا على رمز المريض» / Point the camera at the patient's code; «أو» / or; «رمز المريض (6 أرقام)» / Patient code (6 digits), `OtpField` 482916. | «تراجع» · «افتح الحالة» / Open case | create case (draft) → `/bookings/cases/:id`; toast success «انفتحت الحالة» «ابدأ خطة العلاج لمحمد القحطاني.» / Case opened · Start Mohammed Al-Qahtani's treatment plan. The receptionist (`open-case-only`) can do this; only the doctor edits or sends. |
| **Add service** | «أضف خدمة» | أضف خدمة للخطة / Add a service to the plan | «من خدماتك المعتمدة في نبضي.» / From your approved Nabdi services. `SearchInput` value «علاج طبيعي» / physiotherapy. `RadioGroup` rows (title + «duration · price»): جلسة علاج طبيعي للركبة «45 دقيقة · 180 ر.س» / Knee physiotherapy session «45 min · SAR 180» (selected) · جلسة علاج طبيعي للظهر «45 دقيقة · 180 ر.س» / Back physiotherapy session · تأهيل بعد العمليات «60 دقيقة · 240 ر.س» / Post-surgery rehab «60 min · SAR 240». Separator. 2 inputs side by side: «عدد الجلسات» / Sessions = 8; «سعر الجلسة (ر.س)» / Price per session (SAR) = 180, hint «المسموح من 160 إلى 200» / Allowed 160 to 200. Row «الإجمالي» / Subtotal **1,440.00 ر.س**. | «تراجع» · «أضف للخطة» / Add to plan | add line; toast success «انضافت الخدمة» «جلسة علاج طبيعي للركبة × 8» / Service added · Knee physiotherapy × 8. A price outside the range gives an inline error and the primary is disabled. |
| **Remove service** (alert) | `trash` on a plan row | تشيل الرنين المغناطيسي من الخطة؟ / Remove the knee MRI from the plan? | «ينقص إجمالي الخطة 850.00 ر.س.» / The plan total drops by SAR 850.00. | «لا، خلّه» / No, keep it · «إيه، شيلها» **destructive** / Yes, remove it | remove; toast **info** «انشالت الخدمة» «تحدّث إجمالي الخطة.» / Service removed · The plan total is updated. |
| **Save draft** (no dialog) | «احفظ مسودة» | — | — | — | toast success «انحفظت المسودة» «تقدر ترجع لها من صفحة الحالة.» / Draft saved · Pick it up again from the case page. |
| **Send plan** | «أرسل الخطة للمريض» (disabled when the plan is empty) | نرسل الخطة لمحمد؟ / Send the plan to Mohammed? | «يوافق ويدفع من تطبيق نبضي. بعد الإرسال أي تعديل يوصله كنسخة جديدة.» / He approves and pays in the Nabdi app. Any later edit reaches him as a new version. Rows: «إجمالي الخطة» / Plan total 2,590.00 · «الصافي لك» / Your net **2,266.25** (primary). Caption «نرسلها عبر تطبيق نبضي ورسالة نصية وواتساب.» / Sent via the Nabdi app, SMS and WhatsApp. The channel list is built from the checked channels. | «تراجع» · «أرسل الخطة» / Send plan | status `sent`, `sentAt`, channels; toast success «انرسلت الخطة» «نبلّغك أول ما يوافق المريض ويدفع.» / Plan sent · We'll tell you once the patient approves and pays. Stays on the case, now in the plan-sent state. |
| **Remind** (no dialog) | «ذكّر المريض» | — | — | — | toast **info** «أرسلنا تذكير للمريض» «عبر تطبيق نبضي ورسالة نصية.» / Reminder sent · Via the Nabdi app and SMS. (**INCONSISTENT**: the plan went by app + SMS + WhatsApp; the reminder lists 2 channels. Suggestion: build the body from the plan's channels.) |
| **New code** (no dialog) | «رمز جديد» | — | — | — | new NB-P number? (**UNSURE**; suggestion: keep NB-P-5531 and set a new token + `issuedAt`); toast **info** «سوّينا رمز جديد» «الرمز القديم ما عاد يشتغل.» / New code ready · The old code no longer works. |
| **Record cash** | «سجّل دفع كاش» | سجّل دفع كاش / Record a cash payment | Desc «الحالة NB-C-2207 · محمد القحطاني» / Case NB-C-2207 · Mohammed Al-Qahtani. `CurrencyInput` «المبلغ المستلم (ر.س)» / Amount received (SAR) = 2,590.00. `Select` «استلمه» / Received by = سارة العتيبي / Sarah Al-Otaibi (options: staff of the branch with pay-at-clinic access). Info `Alert` «عمولة نبضي 259.00 ر.س تنضاف على فاتورتك الشهرية» / Nabdi's SAR 259.00 commission is added to your monthly invoice. | «تراجع» · «سجّل الدفع» / Record payment | payment `cash`, case `paid`; toast success «انسجّل الدفع الكاش» «2,590.00 ر.س · استلمته سارة العتيبي» / Cash payment recorded · SAR 2,590.00 · received by Sarah Al-Otaibi → back to the case (status Paid). |
| **Patient paid** (event) | Pay page polling detects payment | — | — | — | toast success «دفع المريض» «وصل 2,590.00 ر.س عبر مدى. الخطة صارت فعّالة.» / Patient paid · SAR 2,590.00 received via mada. The plan is active. → case. (**INCONSISTENT**: DESIGN_LOG says invoice INV-1448-02415 for this case was paid **with Tamara**. Pick one; suggestion: build the toast from `payment.method`, and seed Tamara.) |

The **Paid** state of the case is **not drawn**. Suggestion:
- Badge success «مدفوعة» / Paid.
- Plan locked.
- The "Where is the plan?" timeline gets a 4th row «دفع المريض · 2,590.00 ر.س عبر …».
- The pay card is hidden.

---

## 4. States

| Screen | Loading | Empty | Error |
|---|---|---|---|
| New requests | 4 card skeletons in the 2-col grid + KPI skeletons (suggestion; Wave 1 generic = 8 list rows) | **Drawn**: icon `calendar-tick` in a primary-soft circle, «ما فيه طلبات جديدة» / No new requests, «أي حجز يجيك من نبضي يطلع هنا وتقدر تقبله خلال 15 دقيقة.» / Bookings from Nabdi land here. You have 15 minutes to accept., primary «افتح التقويم» / Open calendar → `/bookings/calendar`. KPI row and SLA alert hidden in the drawn frame (only the card shows). | Generic |
| List | **Drawn**: 8 rows (avatar circle + 2 bars + right bar) in one card | Not drawn. Suggestion: «ما فيه حجوزات بهالفلاتر» + «مسح الفلاتر» | **Drawn**: `warning-2` destructive-soft circle, «ما قدرنا نجيب الحجوزات» / We couldn't load bookings, «فيه مشكلة في الاتصال. تأكد من النت وجرّب مرة ثانية.» / There's a connection problem. Check your internet and try again., outline «جرّب مرة ثانية» `refresh` / Try again only (`errorRetryOnly`) |
| Calendar | Grid with skeleton blocks (suggestion) | Empty grid; no blocks (valid state) | Generic |
| Check-ins | 3 column skeletons | Per column: muted caption «ما فيه أحد» (**not drawn**, suggestion) | Generic |
| Detail | Card skeletons | n/a: unknown id → Wave 1 not-found | Generic |
| New booking | Slots skeleton | No slots that day: «ما فيه أوقات فاضية هاليوم» (**not drawn**) | Generic |
| Case | Card skeletons | **Drawn (empty plan)**: inside the plan card a dashed box: icon `clipboard-text` (primary-soft circle), «ما أضفت خدمات للحين» / No services yet, «أضف الخدمات اللي يحتاجها المريض، ونحسب لك الإجمالي والصافي.» / Add the services the patient needs and we'll work out the total and your net., primary «أضف خدمة» / Add service. The header «أضف خدمة» button is hidden. Earnings rows all **0.00 ر.س** (no minus sign). «أرسل الخطة للمريض» **disabled**. Notes still filled. | Generic |
| Pay | Card skeleton | n/a | **Drawn (code expired)**, see §2.9 |

Generic error = Wave 1's (`errorRetryOnly` for bookings).

---

## 5. Behaviour and rules

### 5.1 Timers (`src/lib/domain/timers.js`)

**Reply window, 15 min**:
- `replySecondsLeft(createdAt, now)`.
- Chip is destructive under 5 min (`countdownTone`).
- At 0 the request → `expired`, leaves the tab, badge −1. The copy says it goes to another provider (no toast drawn).
- Seed `createdAt` so the drawn values appear at 10:40:00:

| Request | createdAt |
|---|---|
| Lama | 10:28:05 (3:05 left) |
| Abdulrahman | 10:33:15 (8:15) |
| Hind | 10:37:40 (12:40) |
| Yousef | 10:39:20 (14:20) |

- KPI «أقربها يخلص بعد 3 دقائق» = floor(min seconds left / 60).

**No-show after 15 min**:
- `canMarkNoShow({startsAt, checkedInAt}, now)`.
- Before that, the «لم يحضر» button is not shown (the design shows it only on the late card).
- The «متأخر n دقيقة» chip shows when now > startsAt. «بعد n دقيقة» shows when the slot is within 30 min (**UNSURE** threshold).
- Dispute window: 48 h.

**Payment code, 10 min**:
- `paymentCodeExpiry(issuedAt)`. Countdown «ينتهي بعد m:ss».
- At expiry → expired state. «رمز جديد» resets `issuedAt`.
- Seed `issuedAt` 10:39:42 for 9:42.

**Plan auto-reminder**: 2 h after `sentAt` (copy only; no job needed).

**Demo clock**: `settings.now` is fixed at 10:40. For countdowns to move, the client should tick from `now + (Date.now() − pageLoad)`. The server keeps its fixed `now` for rules. The lead decides how.

### 5.2 Prices (`pricing.js`)

- Plan lines carry their own **allowed range from the approved Nabdi list** (160–200, 800–900, 140–170). This is **not** ±15% of the list price:
  - 180 ±15% = 153–207, which does not match.
  - Store `min`/`max` per service and use `withinPlanRange`.
- `allowedRange` (±15%) stays for Services' price-change requests (Wave 4).
- Inline price input: outside the range → `aria-invalid` + destructive hint «المسموح من X إلى Y», and Add or Send is blocked.

### 5.3 Money (halalas, `commission.js`, `@/lib/money`)

- All amounts are integers in halalas. Prices include VAT 15%.
  - Plan 2,590.00 = 259000. VAT `vatFromGross(259000)` = 33783 (337.83), matching DESIGN_LOG INV-1448-02415.
- **Case paid online through Nabdi** (QR / app): `breakdown(259000, {channel:'nabdi', payment:'online'})` → commission 25900, paymentFee 6475, earn **226625** (2,266.25). This is what the earnings card and the Send dialog show.
- **Case paid cash** (Record cash): `breakdown(259000, {channel:'nabdi', payment:'clinic'})` → commission 25900 `billedMonthly: true`, paymentFee 0, earn 233100.
  - **INCONSISTENT**: the earnings card always shows the 2.5% fee. After a cash payment the case should show the fee as 0 and the commission «على فاتورتك الشهرية». This is not drawn; suggestion only.
- Requests and bookings: `priceHalalas`, `channel` (nabdi | online | walkin), `payment` (online | clinic). Commission is 10% only for Nabdi; online and walk-in are 0%.
- Payments feed Finance (Wave 5): the online one feeds the weekly settlement per confirmed session; the cash one feeds `monthlyInvoice` via `splitForSettlement`. Keep the `payments` rows in a shape Finance can read.

### 5.4 Privacy (brief §7.10)

- No patient phone or email stored in provider-facing records. `patients` keep a **channel mask** only: `{ sms: true, whatsapp: true, email: false, app: true, phoneMasked: '+966 5• ••• 4821' }`.
- The detail page may show `phoneMasked`. The case page shows no contact lines, only the shield note.
- SendToPatient lists all 4 channels and disables the ones that are missing.

### 5.5 Dates

- Hijri first: «الأحد 4 رجب 1448 · 2:00 م». Gregorian second, small, Latin digits and Latin months.
- Weeks start **Sunday**. Friday is closed (`closedWeekdays [5]`) for this demo branch.
- Times: «ص/م» in AR, AM/PM in EN. Ids and amounts are LTR (`ltr()`).

### 5.6 Role-only actions (`roles.js` FLOWS)

A disabled button gets a tooltip naming the roles (Wave 1 pattern).

| Action | Flow key | Full access | Note |
|---|---|---|---|
| Accept / Decline | `reply-request` | admin, receptionist | |
| New booking | `new-booking` | admin, receptionist | |
| Reschedule / Cancel | `reschedule-cancel` | admin, receptionist | |
| Check in / Send in / Finish session | `check-in` | admin, receptionist | Send in / Finish are not in FLOWS; suggestion = `check-in` |
| No-show | `no-show` | admin, receptionist, doctor | |
| Open case | `case-plan` | doctor; receptionist `open-case-only` | **admin = none** |
| Edit notes / plan, Add / remove service, Save draft, Send plan, Remind, Edit plan | `case-plan` | doctor only | |
| Pay at clinic page, New code, Record cash | `pay-at-clinic` | admin, receptionist, accountant | doctor = none, so the «ادفع في العيادة» button is disabled for a doctor |

**INCONSISTENT** (roles vs the drawn session): the case frames show **Sarah (admin)** with send/save enabled, but `case-plan` gives admin no access.
- For the acceptance test, use `?as=doctor` (dev cookie; check that it signs in **Dr. Khalid**, the case doctor) for the plan.
- Then `?as=receptionist` or the admin for Pay.
- Or the lead adds admin to `case-plan` in agreement with the user. Don't change it silently.

### 5.7 Cross-module links

- Sidebar badge `bookings` = count of `requests` with `status:'awaiting-reply'` and `branchId` (`counts.js`). It must read **4** after seeding, and go down on accept, decline or expire.
- Dashboard (Wave 1) KPIs and «طلبات بانتظار ردك» list should read the same collections. See §6.2.
- Notifications (Wave 1 seed) mention requests. Keep their ids pointing at real `requests` rows.
- Finish session «راح للفوترة» and paid cases feed Finance (Wave 5). The invoice for NB-C-2207 is INV-1448-02415.
- A calendar block or list row opens `/bookings/:id`. The case's «ادفع في العيادة» opens the pay page, and «رجوع للحالة» returns. The Check-ins «الحالة» button opens the case.

---

## 6. Seed data

### 6.1 Counts shown vs claimed

| Where | Shown | Claimed |
|---|---|---|
| Sidebar badge | 4 | `demoCounts.bookings` 4 |
| Requests cards | 4 | KPI 4 ✓ |
| Month awaiting chips | 5 | **INCONSISTENT** |
| Today: Day view blocks | 16 patients (+2 breaks) | heads say 5+3+4+4 = 16 (Reem drawn 4, Fahad drawn 4 incl. awaiting Lama, so the heads count awaiting) |
| Today: Check-ins expected | 24 | board shows 9 cards |
| Today: Month cell 4 Rajab | 18 | — |
| Dashboard (Wave 1) | 48 today, 3 awaiting | **INCONSISTENT** with 4 |
| List | 8 rows | «24 حجز», pager 10 pages |
| Week (Dental) | 15 | — |
| Check-ins KPIs | 14 checked in, 1 no-show, 15 via Nabdi | board: 3 waiting + 2 in session + 1 done (Faisal) = 6 drawn |

### 6.2 Seed the lead must write

Write `data/seed/patients.json`, `requests.json`, `bookings.json`, `cases.json` and `payments.json`. The rows below are the minimum to match the frames.

**Doctors (gap)**: Figma names vs seed `users.json`.

| Figma | Seed | Fix (lead decides) |
|---|---|---|
| د. ريم الشهري / Dr. **Reem** Al-Shehri, **internal medicine** | u-rim «د. ريم الشهري» / Dr. **Rim** Al-Shehri, clinic **cl-az-derm** | EN spelling + clinic differ. Suggestion: u-rim EN → "Reem", clinic → cl-az-int (check that Wave 1 screens don't rely on derm). Note u-reem «ريم الجهني» is an accountant, a name clash in EN only. |
| د. نوف الدوسري / Dr. Nouf **Al-Dosari**, dental | u-nouf «د. نوف **الشهري**» | Suggestion: rename seed to الدوسري (or Figma copy follows the seed) |
| د. فهد العنزي / Dr. Fahad Al-Anazi, paediatrics | — (peds = u-faisal-o د. فيصل العمري) | add `u-fahad` (doctor, aziziyah, cl-az-peds), or map to u-faisal-o and rename the copy |
| د. خالد المطيري, ortho | u-khalid ✓ | — |

**Patients** (no contacts; `channels` mask only):

| Name | Age, sex | File | Channels |
|---|---|---|---|
| عمر باوزير / Omar Bawazir | 34 M | 208114 | sms, whatsapp, app, no email; phoneMasked «+966 5• ••• 4821»; 3 past visits, last 12 Jumada I 1448 |
| محمد القحطاني / Mohammed Al-Qahtani | 41 M | 211507 | sms, whatsapp, app, no email |

Others, file numbers invented: Lama Al-Subaie 6 F (guardian), Abdulrahman Al-Harbi 47 M, Hind Al-Ghamdi 31 F, Yousef Al-Zahrani 28 M, Noura Al-Malki, Turki Al-Buqami, Rayan Al-Shammari, Amal Al-Zahrani, Sultan Al-Omari, Joud Al-Harthi, Faisal Al-Dosari, Maha Al-Asiri, Badr Al-Shahrani, Salman Al-Qarni, Layan Al-Ghamdi, Abdullah Al-Saedi, Rahaf Al-Sulami, Majed Al-Rashidi, Dana Al-Faifi, Sultan Al-Harbi, Ghada Al-Shammari, Sarah Al-Zahrani, plus the 12 Week-view names. All need AR + EN names, as in §2.

**Requests** (`awaiting-reply`, branch aziziyah): NB-B-4821 Hind, 4822 Abdulrahman, 4823 Lama, 4824 Yousef, with `createdAt` per §5.1 and the services, prices and payment from §2.1.
- Optional history rows, to back KPI 11 accepted / 12 today, 2 declined this week, 96%: the KPIs can be computed or seeded as stats (lead decides).

**Bookings, today**:

| Id | Patient | Doctor | Time | Status | Channel | Price |
|---|---|---|---|---|---|---|
| NB-B-4818 (suggested) | Omar Bawazir | Reem | 14:00 | confirmed | nabdi | 250, pay clinic, insurance Bupa 80% |
| NB-B-4790 | Mohammed | Khalid | 10:30 | in-session, room 4 | nabdi | 200 |
| NB-B-4795 | Noura | Fahad | 11:00 | waiting since 10:32 | **walkin or nabdi** (decide) | 180 |
| NB-B-4772 | Turki Al-Buqami | Nouf | 9:00 | no-show | nabdi | 400 |
| — | Faisal Al-Dosari | Reem | 9:00 | done | — | — |
| — | Maha Al-Asiri | Reem | 10:00 | waiting since 10:15 | nabdi | — |
| — | Rahaf Al-Sulami | Nouf | 10:00 60m | in-session since 10:05, room 2 | online | — |
| — | Sultan Al-Harbi | (non-Khalid suggested) | 10:20 | confirmed, late | nabdi | — |
| — | Ghada Al-Shammari | Reem | 11:00 | confirmed | online | — |
| — | Badr | Khalid | 11:30 | confirmed | walkin | — |
| — | Layan | Fahad | 12:30 | confirmed | nabdi | — |
| — | Sarah Al-Zahrani | Reem | walk-in | waiting since 10:35 | walkin | — |
| — | Majed Al-Rashidi | Nouf | 13:00 | confirmed | — | — |
| — | Salman Al-Qarni | Khalid | 15:00 | confirmed | — | — |
| — | Abdullah Al-Saedi | Fahad | 16:30 | confirmed | — | — |
| — | Dana Al-Faifi | Nouf | 17:00 | confirmed | — | — |

- Breaks: Reem 12:00–13:00, Khalid 13:00–14:00. These should come from Schedule (Wave 3); for now `breaks` in the seed.
- Also the list rows for 5–6 Rajab (4810, 4813, 4801, 4806) and the Week-view dental rows (Rajab 5–10).

**Case**: NB-C-2207, `bookingId` NB-B-4790, patient Mohammed, doctor u-khalid, status `draft`, notes, and the 3 lines with `min`/`max`, channels app/sms/whatsapp.

**Payment code**: NB-P-5531, amount 259000, `issuedAt` 10:39:42 (created when the pay page opens, if none is live).

**Room numbers**: Khalid room 4, Nouf room 2 (store on the doctor's schedule, or on the booking).

### 6.3 Gaps and fixes (suggestions for the lead)

1. **Awaiting = 4 everywhere**:
   - Drop the 11 Rajab month chip, or make Salma's Wave 1 notification point to a request that has already been accepted.
   - The Dashboard "3 awaiting" must read the collection, giving 4.
2. **Today's totals**: pick one number. Suggestion: seed so the `bookings` count for today at Aziziyah = 24 (Check-ins "Expected today"), and the Month cell for 4 Rajab is computed (24, not 18).
   - The Day view shows 4 doctors only (By doctor, the 4 doctors with bookings in the drawn clinics). Its heads are computed.
   - The Dashboard 48 is either all branches or recomputed (Wave 1 lead decides).
3. Omar gets his own id (NB-B-4818). Hind stays NB-B-4821 and is **not** confirmed in the list.
4. Channel conflicts: Mohammed = nabdi (case says paid via Nabdi). Noura: pick one.
5. Maha = waiting and Rahaf = in-session in the Day view tones too.
6. Lama's block at 18:30.
7. The case "sent" timestamps use the live clock.
8. EN strings: "Book now" → Reset filters / Clear all; the Finish toast title → "Session finished".
9. Paid method: Tamara (log) vs mada (toast). Build from data.
10. `ids.js` `DOC_PREFIXES` has no NB-B / NB-C / NB-P. Add a small `nextBookingNo()` (format `NB-B-####`, no Hijri year) instead of reusing `nextDocNo`.

---

## 7. Flow chains

1. **Reply to a request** (Requests):
   - «قبول» → toast Accepted → card gone, badge 4→3, KPI awaiting 3, the booking appears confirmed in List, Day and Month.
   - Or «اعتذار» → Decline dialog → «ارفض الطلب» → toast info → card gone, badge −1, KPI declined +1.
   - Or timeout → expired, card gone.
   - Empty state when 0 remain.
2. **New booking**: «حجز جديد» → `/bookings/new` → steps 1 → 5 → toast «انحجز الموعد» → `/bookings/:id`.
3. **Reschedule / cancel**:
   - Detail «غيّر الموعد» → dialog → «احفظ الموعد الجديد» → toast, detail updates, activity row added.
   - Detail «ألغِ الحجز» → alert → toast warning, status ملغي.
4. **Check in**:
   - Card or detail «سجّل حضوره» → Check-in dialog (code) → toast → card moves Expected → Waiting.
   - «دخّلها للطبيب» → toast → In session.
   - «خلصت الجلسة» → toast → removed from the board (done).
5. **No-show**: available 15 min after the slot → «لم يحضر» → alert → toast warning → card removed, KPI +1, List status لم يحضر.
6. **Case**:
   - Check-ins «افتح حالة» → Open-case dialog → toast → case draft (or «الحالة» on an in-session card goes to the existing case).
   - Add services (dialog), adjust prices within the range, remove (alert) → «احفظ مسودة».
   - → «أرسل الخطة للمريض» → Send dialog → toast → plan-sent state → «ذكّر المريض» → toast.
7. **Pay at clinic**:
   - Case «ادفع في العيادة» → pay page (code, 10-min countdown).
   - Either expiry → «رمز جديد» → toast; or the patient pays (simulate: a dev button, or auto after N s; lead decides) → toast Patient paid → case Paid.
   - Or «سجّل دفع كاش» → dialog → toast → case Paid, monthly-invoice commission.

**End-to-end acceptance test** (brief "Done when": Request → accept → check-in → case → plan sent → paid). Start from `POST /api/dev/reset`.

1. As admin (Sarah), on `/bookings`: the badge shows 4. Accept **Hind NB-B-4821**. Toast «قبلت الحجز». Badge 3. Hind is confirmed at 16:00 in List and Day.
2. `/bookings/check-ins` → Hind is in Expected → «سجّل حضوره» → code 482916 → toast «سجّلنا حضور هند الغامدي». She moves to Waiting → «دخّلها للطبيب» → In session.
3. Switch to the case doctor (`?as=doctor`; Hind's doctor is Reem, so the doctor login must be Reem, or run the test on Mohammed/Khalid). On In session, «الحالة» or «افتح حالة» → case draft → add a service, check the price range → «أرسل الخطة للمريض» → confirm → toast «انرسلت الخطة», status «بانتظار موافقة المريض».
4. As admin or receptionist: «ادفع في العيادة» → pay page shows the code, amount and 10-min countdown → «سجّل دفع كاش» → «سجّل الدفع» → toast → case Paid.
   - Check: the payment row has commission 10% `billedMonthly`, fee 0.
   - For the QR path: earn 2,266.25 for 2,590.00.
5. Reload: everything persists (JSON store). Reset restores the seed.

**Simplest seeded path for the test**: NB-B-4790 Mohammed is already in session with case NB-C-2207 (draft). Steps 3–4 then run on the seeded case with Dr. Khalid.

---

## 8. DS gaps

These are compositions the builders make from DS parts. None is a new DS primitive unless noted.

1. **Request card**: Card + Avatar + `CountdownChip` + icon lines + 2 buttons. Compose in `components/portal` (`request-card.jsx`).
2. **Check-in board column + patient card**: a kanban column (head + count badge + sub) and a card with channel badge + time chip + buttons. Compose.
3. **Wait / late chips** («متأخر 20 دقيقة», «تنتظر من 25 دقيقة», «من 8 دقائق»): Badge with a clock icon in tones. Check whether `CountdownChip` can render count-up text; otherwise compose with Badge.
4. **Scan area placeholder** («وجّه الكاميرا على الرمز»): a muted box with `scan-barcode` icon. No camera; compose. Used by the Check-in and Open-case dialogs, so make it one shared component.
5. **Plan table with editable cells**: `DataTable` (or `Table`) with inline `Input`s, a per-row range hint and error, a delete icon button, and a total row. Compose in `components/portal/plan-table.jsx`.
6. **Payment code**: `PaymentCodeCard` exists. Check it has the expired state (chip destructive, QR muted, pill text, «رمز جديد» primary) and the waiting pill with `Spinner`. If not, extend it (note it in DS_CHANGES.md).
7. **Booking activity / plan timeline**: `VisitTimeline` covers both. It needs an amber "pending" dot for the last plan row. Check the step tone support.
8. **Key-value grid** (detail «تفاصيل الحجز», 3 columns, label over value, optional sub-line): compose, or use the Wave 1 `summary-box` if it supports a grid.
9. **Dashed "empty plan" box** inside a card: the DS Empty state (icon, title, body, action) inside a dashed border container.
10. **New booking steps 1, 2, 3 and 5 are not designed**. Suggestion:
    - Step 1: patient `SearchInput` + result list (ListRow + Avatar + file no.), with «مريض جديد» shown as disabled, since no patient module.
    - Step 2: service `RadioGroup` (as in the Add-service dialog).
    - Step 3: doctor `RadioGroup` with avatar + next free slot.
    - Step 5: summary + SendToPatient + «أكّد الحجز».
    - Report these choices to the user.
11. **Booking-detail "Patient file" target**: no module exists. Disabled + tooltip.
12. **List row ⋯ menu**: `DropdownMenu`. The items are not drawn.
13. **Paid case state** is not drawn (see §3.2).

---

## 9. Builder split

### 9.1 Lead first (shared plumbing, before the builders start)

1. **Seed + store**: `data/seed/{patients,requests,bookings,cases,payments}.json` (+ doctor fixes from §6.2). Add them to `COLLECTIONS` in `src/lib/server/repo.js`. Make sure `dev/reset` copies them.
2. **Domain** (pure, `src/lib/domain/bookings.js`):
   - Status enums + tone maps (§2.2).
   - `listBadgeStatus(booking)`.
   - `boardColumn(booking, now)`.
   - `lateMinutes`, `waitingMinutes`.
   - `planTotals(lines)` using `sumBreakdowns`.
   - `nextBookingNo`, `nextCaseNo`, `nextPaymentNo`.
   - A channel-label map shared with Wave 1 (`CHANNELS`).
3. **Server actions**: `src/app/api/actions/bookings/<action>/route.js`. Each one checks `can(role, flow)`, writes under `withStoreLock`, appends an `activity` entry and returns the updated row(s):
   - `accept`, `decline` {reason, note}, `expire` (or lazy on read), `create`, `reschedule` {startsAt, notify}, `cancel`, `check-in` {code}, `send-in`, `finish`, `no-show`, `send-details` {channels}
   - `case-open` {code | bookingId}, `case-save` {notes, lines, channels}, `case-send`, `case-remind`, `case-edit` (version+1)
   - `pay-code-new`, `pay-cash` {amount, receivedBy}, `pay-simulate` (dev: patient paid {method})
4. **i18n**: extend `messages/{ar,en}/bookings.json` with sub-objects. Each builder owns its keys to avoid merge conflicts:
   - A: `requests`, `list`, `checkIns`, `detail`, `dialogs.decline|reschedule|cancel|checkIn|noShow`, `toasts.*` (bookings)
   - B: `calendar`, `newBooking`
   - C: `case`, `plan`, `pay`, `dialogs.openCase|addService|sendPlan|recordCash|removeService`, `toasts.*` (case)
   - Common: `status`, `channel`.
5. **Routes**: replace the `ModulePage` placeholders with page shells that import each builder's view. The `routes.js` actions keep their flow keys.
6. **Shared components** stubs with fixed paths:
   - `components/portal/scan-code-dialog-body.jsx` (scan area + OTP, used by A and C)
   - `components/portal/status-badge.jsx` (booking status)
   - `components/portal/channel-badge.jsx`

### 9.2 Builders (parallel)

| Builder | Owns | Depends on |
|---|---|---|
| **A: Requests + List + Check-ins + Detail** | `/bookings`, `/bookings/list`, `/bookings/check-ins`, `/bookings/:id`; dialogs Decline, Reschedule, Cancel, Check in, No-show; toasts Accepted … Details sent; request card, board column/card, KV grid; states for these tabs | lead plumbing; imports `OpenCaseDialog` from C (Check-ins bar) |
| **B: Calendar + New booking** | `/bookings/calendar` (day/week/month, group-by, view switch, block click → detail), `/bookings/new` (5 steps, step 4 as drawn, steps 1–3 and 5 composed per §8.10); toast Booking created | lead plumbing; existing `booking-calendar/*`, `TimeSlotPicker`, `Stepper` |
| **C: Cases + Pay** | `/bookings/cases/:id` (draft, empty, sent, paid), `/bookings/cases/:id/pay` (live, expired); dialogs Open case (exported), Add service, Remove service, Send plan, Record cash; case toasts; plan table; earnings box | lead plumbing; `PaymentCodeCard`, `SendToPatient`, `commission.js`, `pricing.withinPlanRange` |

The Reschedule dialog uses `TimeSlotPicker` like B's step 4. A owns the dialog; B can reuse a shared `slot-picker-for-doctor.jsx` if the lead puts it in the plumbing.

### 9.3 Collection schemas

All money is in halalas. All times are ISO with `+03:00`. All records carry `branchId`.

```js
// patients.json, never phone/email
{ id: 'p-208114', fileNo: '208114', name: { ar: 'عمر باوزير', en: 'Omar Bawazir' }, initials: { ar: 'عب', en: 'OB' },
  age: 34, sex: 'm', guardian: false,
  channels: { sms: true, whatsapp: true, email: false, app: true }, phoneMasked: '+966 5• ••• 4821',
  visits: { count: 3, lastHijri: '1448-05-12' }, insurance: { name: { ar: 'بوبا', en: 'Bupa' }, coverPct: 80 } | null }

// requests.json (counts.js reads status 'awaiting-reply')
{ id: 'NB-B-4823', branchId: 'aziziyah', patientId, doctorId, clinicId,
  service: { ar: 'كشف أطفال', en: 'Paediatrics visit' }, durationMin: 30,
  startsAt: '2026-12-13T18:30:00+03:00', priceHalalas: 18000, channel: 'nabdi', payment: 'online' | 'clinic',
  createdAt: '2026-12-13T10:28:05+03:00',
  status: 'awaiting-reply' | 'accepted' | 'declined' | 'expired',
  decline: { reason: 'no-slot' | 'doctor-leave' | 'not-offered' | 'other', note } | null, repliedBy: userId | null, repliedAt }

// bookings.json
{ id: 'NB-B-4818', branchId, requestId: null | 'NB-B-48xx', patientId, doctorId, clinicId,
  service: { ar, en }, durationMin, startsAt, priceHalalas, channel: 'nabdi'|'online'|'walkin', payment: 'online'|'clinic',
  status: 'confirmed'|'waiting'|'in-session'|'done'|'no-show'|'cancelled'|'rescheduled',
  checkInCode: '482916', checkedInAt, sessionStartedAt, finishedAt, room: '4' | null,
  noShowAt, disputeUntil, cancelledAt, rescheduledFrom: startsAt | null,
  note: { patient: '…' | null, doctor: '…' | null }, caseId: 'NB-C-2207' | null,
  activity: [{ at, type: 'requested'|'accepted'|'confirmation-sent'|'reminder-sent'|'rescheduled'|'cancelled'|'checked-in'|'sent-in'|'finished'|'no-show'|'details-sent', by: userId|null, channels?: [] }] }

// cases.json
{ id: 'NB-C-2207', branchId, bookingId: 'NB-B-4790', patientId, doctorId, openedAt, openedBy,
  consultationPaidVia: 'nabdi', status: 'draft' | 'sent' | 'paid', version: 1,
  notes: { complaint, diagnosis },
  lines: [{ id, serviceId, name: { ar, en }, sub: { ar, en }, qty: 8, priceHalalas: 18000, minHalalas: 16000, maxHalalas: 20000 }],
  channels: { app: true, sms: true, whatsapp: true, email: false },
  timeline: [{ at, type: 'sent'|'opened'|'reminded'|'paid', channels?: [] }],
  sentAt, paidAt, paymentId }

// payments.json (shape Finance can read)
{ id: 'NB-P-5531', branchId, caseId, amountHalalas: 259000, channel: 'nabdi',
  payment: 'online' | 'clinic', method: 'mada'|'card'|'applepay'|'tamara'|'cash',
  code: { token, issuedAt } | null, status: 'pending' | 'paid' | 'expired',
  receivedBy: userId | null, paidAt, invoiceId: 'INV-1448-02415' | null,
  breakdown: { commission, paymentFee, earn, billedMonthly } }   // from commission.breakdown at payment time

// approved services for Add-service (read-only, until Wave 4 Services owns it)
// serviceCatalog: { id, clinicId, name:{ar,en}, durationMin, priceHalalas, minHalalas, maxHalalas, kind: 'session'|'once' }
```

The `serviceCatalog` can live in `data/seed/services.json` if Wave 4 will own it. Agree on the shape with the Wave 4 plan.
