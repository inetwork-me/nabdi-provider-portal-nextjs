# Wave 3 map · Schedule & availability + Services & prices (Figma file B `3jPeXmDynM5uXdatzI7m7Y`)

Read-only map for coding Wave 3. Builders code from this. **Figma wins** over every doc. Where this map says **UNSURE** or **INCONSISTENT**, follow the "Lead decision needed" list in §0 (the lead settles them in `WAVE3_PLUMBING.md`, as in Wave 2).

Sources read: brief `CODE_CHAT_PROVIDER_PORTAL_V1_BUILD.md` (§5c routes, §6d rules, §8 Wave 3 row) · `docs/DESIGN_LOG.md` (Wave 3/4 decisions, flow → roles, file B ids) · Figma pages Schedule 2003:2 and Services 2003:3 (every AR and EN frame, overlay and toast, via `get_design_context` on the Content nodes + 768 screenshots + prototype links) · code at `6649fe5` (`routes.js`, `next.config.mjs`, `roles.js`, `pricing.js`, `lib/server/bookings.js`, create/reschedule actions, `scripts/seed/core.mjs`, `data/seed/*.json`, `WAVE1_MAP.md` §2.3–2.4 / §3 / §4, `WAVE2_PLUMBING.md`).

How the copy was read: the Figma extraction was split over five read-only passes (Schedule tabs · Schedule leave/doctor/states · Schedule overlays · Services screens · Services overlays). Their output is merged word for word into §2–§4. **One gap:** the Figma per-seat MCP limit stopped the read of the three EN Schedule *state* frames (2016:15129 / 2016:15903 / 2016:16538). Their EN copy is filled in §4 from `WAVE1_MAP.md` §3, which was read from those frames in Wave 1. Re-check them in Figma before the screenshot pass.

Conventions used in this file:
- AR «…» / EN "…". Times and money are written exactly as drawn.
- Icons are Iconsax names (`Icon/add` → `add`).
- "Default" = primary purple Button, "Outline" = secondary. Ghost text buttons are never used.
- Today in the demo = **Sun 4 Rajab 1448 / 13 Dec 2026**, clock 10:40.

---

## 0. Summary and the lead's decisions

### 0.1 Counts
| | Screens (AR+EN × 1440+768) | States (AR+EN, 1440) | Overlays (AR+EN) | Toasts (AR+EN) |
|---|---|---|---|---|
| Schedule | 5 × 4 = 20 frames | 3 × 2 | 9 × 2 (1 sheet, 7 dialogs, 1 alert) | 9 × 2 |
| Services | 4 × 4 = 16 frames | 3 × 2 | 7 × 2 (1 sheet, 2 dialogs, 3 alerts, 1 menu) | 6 × 2 |

### 0.2 Biggest problems (details in §2–§6)
1. **File B's doctor identities contradict file A and the Wave 2 seed.** Schedule labels the doctors as Rim = Dermatology («جلدية», consultant dermatologist, 15-min slots, morning shifts only), Fahad = Internal medicine, Nouf = Pediatrics, Khalid = Dentistry. File A (built and approved in Wave 2) and the seed have **Rim = internal medicine** (`cl-az-int`, EN "Reem"), **Fahad = paediatrics**, **Nouf = dental**, **Khalid = orthopaedics**.
   - **Recommendation:** keep the seed identities. Show the role/department from the user's clinic specialty, not the Figma literal, and log it as a known difference (§6.4).
   - The follow-on oddities go away with this: Rim's bookings "moved to a paediatrician", and Nouf's paediatric patients moved to a dermatologist.
2. **«فرع الملز» / Malaz branch** appears in the Schedule conflict (Khalid, Tue 6 Rajab), in Rim's profile ("Aziziyah · Malaz (Thu)") and in the Dermatology service branches. It is **not one of the three seeded branches** (Al Aziziyah, Al Naseem, Al Sharaie); it only exists as the demo value in Settings' Add-branch sheet.
   - **Recommendation:** use **Al Naseem** wherever Figma says Malaz. Khalid already works at Aziziyah + Naseem. Record it as a deviation and ask the user.
3. **Seed vs Schedule clashes (existing bookings):**
   - Dr. Fahad is on approved **sick leave today** (4 Rajab, "4 bookings moved"), but the Wave 2 seed has him with 7 bookings/requests today: 2 done, 1 waiting (checked in), 3 confirmed and the awaiting request NB-B-4823.
   - Rim's Figma shift is morning only (8 AM–4 PM), but she has seeded bookings at 2:00 PM (Omar NB-B-4818), 4:00 PM (Hind request NB-B-4821) and Mon 5:30 PM.
   - The 1:00 PM break (30 min) hits NB-B-4568 and NB-B-4813 (Nouf, 1:00 PM).
   - The Saturday 4–10 PM hours exclude NB-B-4589 (Nouf, Sat 3:00 PM).
   - **Rule from Figma:** «التغيير يطبّق على المواعيد الجديدة، والمحجوزة تبقى زي ما هي». So existing bookings are **never moved or invalidated by schedule edits**; only new offers follow the schedule. The full list is in §6.5. The lead seeds Fahad's leave so it doesn't break the Wave 2 demo (options in §6.5).
4. **Services prices in file B differ from file A / the seed:**
   - Teeth cleaning: A and the seed say 250.00; B says **350.00** (price change in review to 450.00).
   - Pediatrics consultation: seed 180.00 / 30 min; B says **200.00 / 20 min**.
   - Knee MRI: seed 30 min; B says **45 min**.
   - Bookings keep their stored price, so B can own the list price without touching Wave 2 bookings. The case-plan min/max ranges must then be re-based (§9.3).
5. **The slot engine contradicts itself in Figma.** Dr. Rim's "today's slots" use a 15-min step (Dermatology override), with **no buffer and 4 slots per hour**, against "buffer 5 min" and "capacity 3 per hour per doctor".
   - **Recommendation (§5.3):**
     - step = clinic override if any, else branch slot length + buffer (20 + 5 = 25);
     - capacity per hour caps the slots that can be **taken** per clock hour;
     - the Doctor page is computed from data, so it won't reproduce Figma's illustrative slot list anyway.
6. **Numbers that don't add up in Figma:**
   - Working days summary «194 موعد» (computed 190 with breaks / 196 without).
   - Staff grid footer "228 hours this week" (computed 254).
   - Services pager "9 of 32" with pages 1…10, page 2 active.
   - Change log "Knee MRI 750 → 850 (+13.3%) · Approved by Nabdi" (under 15% → should be "Applied at once").
   - The 12 Jumada II duration change on the Service detail is missing from the 30-day Change log.
   - **Compute every count from data** (as in Wave 2), so these fix themselves.
7. **Copy defects:**
   - AR toast «انسخ الأسبوع» is an imperative → use «انتسخ الأسبوع» (the same passive pattern the Reviews wave used: «انتسخ الرابط»).
   - EN "Per hour" (Special hours) → "Bookings per hour".
   - AR reason «أضفنا فحص بالمنظار» vs EN "dermatoscope exam".
   - Price-change sender «عبدالله الحربي» is a **receptionist** in the staff grid, but `edit-service` is admin-only (coordinator: home services). Keep him as the historical sender in seed rows only.
8. **DS gaps** (§8): multi-select for Branches (Add service sheet), a time-of-day picker (drawn as Select), a mini status timeline (pending cards), compare tiles, holiday cards, reminder chips, the leave-row table. All of these can be built from DS parts. The only true gaps are the multi-select and the Hijri long-date display in Date Field.

### 0.3 Lead decisions needed (put them in `WAVE3_PLUMBING.md`)
| # | Decision | Recommendation |
|---|---|---|
| D1 | Doctor specialties on Schedule pages | Derive from the user's clinic specialty (seed wins); list it as a Figma difference |
| D2 | Malaz branch | Substitute Al Naseem; ask the user |
| D3 | Staff not in the seed: Abdullah Al-Harbi «عبدالله الحربي» (Reception, staff grid + Services sender); Dr. Sultan Al-Nufaie «د. سلطان النفيعي» (Dermatology, Sat 4–10 PM, Service detail) | Swap **filled** users so the total stays 24: `u-yousef` → `u-abdullah-h` (receptionist, Aziziyah); `u-asma` (2nd accountant) → `u-sultan` (doctor, `cl-az-derm`, Aziziyah). Neither filled user is referenced by Wave 2 seeds (checked `bookings.mjs`) |
| D4 | Fahad's sick leave today vs his 7 Wave 2 items today (done 4577 8:30, done 4578 9:00, confirmed 4563 10:20, waiting 4795 11:00, confirmed 4566 12:30, confirmed 4570 4:30 PM, request 4823 6:30 PM) | **Option A:** the leave is approved for today as a partial day «from 12:00» (a `fromTime` on the leave), and its future bookings move to Dr. Faisal Al-Omari (same clinic `cl-az-peds`). That moves 4566 + 4570 = 2. The request 4823 stays with Fahad, because Wave 2's Dashboard/Requests copy names him. The row then reads «2 مواعيد انتقلت», computed and not the drawn 4. **Option B (recommended, simplest):** seed Fahad's sick leave on **Mon 5 Rajab / 14 Dec** with «ما فيه مواعيد». He has no Wave 2 items that day; his next is Tue 6 Rajab, 5:00 PM. The staff-grid chip then moves from Sunday to Monday. Either way the count is computed and the difference from Figma is logged |
| D5 | Slot step / buffer / capacity semantics | §5.3 |
| D6 | Existing bookings outside the new hours | Keep them (Figma rule); flag them in the Doctor page / calendar only through their existing status. No migration |
| D7 | Services: list price / duration of the 9 drawn rows | File B wins for the catalog; stored booking prices are untouched; re-base case-plan min/max (§9.3) |
| D8 | Category vs clinic | Add `category` (6 Figma categories) next to `clinicId` and `group` (Wave 2 search uses `group`) |
| D9 | Leave "let the patient pick" / "cancel and refund" outcomes | No copy is drawn for them (only "move to Dr. Rim"). Write AR/EN in the same tone and list it for the user (§3 notes) |
| D10 | Reply-by date for Nabdi review | Seed rows store the drawn date literally (6 Rajab / 7 Rajab, which disagree with any single rule); new requests use `addWorkingDays(sentAt, 2)` with Sun–Thu working days (§5.6) |
| D11 | Booking channels on Booking rules vs Settings › Booking channels | One source: the branch's `channelsOff` (Wave 1) |

---

## 1. Frame index

Routes follow `routes.js` (Wave 1). Brief aliases in `next.config.mjs`: `/schedule/working-days` → `/schedule`, `/schedule/doctors/:id` → `/schedule/staff/:id`. Brief §5c routes `/schedule/staff`, `/schedule/rules`, `/schedule/leave`, `/services/pending`, `/services/log` and `/services/[id]` already exist as page skeletons.

### 1.1 Schedule & availability (page 2003:2)
| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 | Route | Shows |
|---|---|---|---|---|---|---|
| Working days | 2005:55 (Content 2005:508) | 2005:2939 | 2016:6925 (2016:6928) | 2016:7843 | `/schedule` | Branch Select; 7-row week table (open Switch, from/to/break Selects, capacity Input); side: week summary + special hours |
| Staff schedules | 2007:1075 (2007:1324) | 2007:1868 | 2016:8579 (2016:8582) | 2016:9507 | `/schedule/staff` | Week toolbar 4–10 Rajab, legend, conflict alert, staff × Sun–Sat grid with shift chips, footer totals |
| Booking rules | 2008:2507 (2008:2756) | 2008:3279 | 2016:10236 (2016:10239) | 2016:11110 | `/schedule/rules` | 6 equal cards in 3 rows × 2 |
| Leave & holidays | 2011:2300 (2011:2549) | 2011:3149 | 2016:11872 (2016:11875) | 2016:12852 | `/schedule/leave` | 4 stats, leave requests table (Approve/Decline/Details), public holidays 1448 (3 cards) |
| Doctor schedule (Dr. Rim) | 2012:2994 (2012:3243) | 2012:3661 | 2016:13652 (2016:13655) | 2016:14458 | `/schedule/staff/[id]` (alias `/schedule/doctors/[id]`) | 4 stats, profile, leave card, weekly shifts, today's slots |
| State · Loading | 2013:5340 (2013:5589) | — | 2016:15126 (2016:15129) | — | any Schedule tab | Skeleton (7 table rows) |
| State · Empty | 2013:5964 (2013:6213) | — | 2016:15900 (2016:15903) | — | Staff schedules | «ما فيه دوامات هالأسبوع» |
| State · Error | 2013:6372 (2013:6621) | — | 2016:16535 (2016:16538) | — | Working days | «ما قدرنا نجيب ساعات العمل» |

Overlays (section 2013:3601):
| Overlay | AR | EN | Container | Opened from |
|---|---|---|---|---|
| Sheet · Add / edit shift | 2013:3881 | 2016:17162 | Sheet 400 | Staff «أضف دوام», empty grid cell, Doctor «عدّل الدوام» (768 round button) |
| Dialog · Review leave | 2013:4213 | 2016:17285 | Dialog 512 | Leave row «وافق» |
| Dialog · Decline leave | 2013:4382 | 2016:17371 | Dialog sm 400 | Leave row «ارفض», Review leave «ارفض» |
| Dialog · Add holiday | 2013:4486 | 2016:17408 | Dialog 512 | Leave tab «أضف عطلة» |
| Dialog · Resolve conflict | 2013:4664 | 2016:17521 | Dialog 512 | Staff conflict alert / conflict chip; Add shift save when it conflicts |
| Dialog · Special hours | 2013:4784 | 2016:17578 | Dialog 512 | Working days «أضف فترة» / «عدّل» |
| Dialog · Clinic slot length | 2013:4936 | 2016:17666 | Dialog sm 400 | Booking rules «أضف عيادة» / override row |
| Alert · Copy last week | 2013:5063 | 2016:17712 | Alert Dialog (440 drawn → use sm 400) | Staff «انسخ الأسبوع اللي قبل», Empty state action |
| Dialog · Add leave | 2015:4997 | 2016:17886 | Dialog 512 | Leave «أضف إجازة», Doctor «أضف إجازة» |

Toasts: hours 2013:5176 / 2016:17736 · shift 2013:5198 / 2016:17763 · rules 2013:5220 / 2016:17779 · approved 2013:5242 / 2016:17795 · declined 2013:5270 / 2016:17811 · holiday 2013:5292 / 2016:17838 · conflict 2013:5314 / 2016:17854 · copied 2013:5336 / 2016:17870 · leave added 2015:5118 / 2016:17968.

### 1.2 Services & prices (page 2003:3)
| Screen | AR 1440 | AR 768 | EN 1440 | EN 768 | Route | Shows |
|---|---|---|---|---|---|---|
| My services | 2017:54 (Content 2017:507) | 2017:1282 | 2023:3872 (2023:3875) | 2023:5281 | `/services` | 4 stats, filters, 9-row table, rule note |
| Pending review | 2018:1187 (2018:1436) | 2018:1835 | 2023:6249 (2023:6252) | 2023:7044 | `/services/pending` | Review note + 3 equal request cards |
| Change log | 2019:1748 (2019:1997) | 2019:2342 | 2023:7693 (2023:7696) | 2023:8435 | `/services/log` | Filters + 7-row log table |
| Service detail (Dermatology consultation) | 2020:2285 (2020:2534) | 2020:2862 | 2023:9000 (2023:9003) | 2023:9745 | `/services/[id]` | 4 stats, details, who offers it + channels, price breakdown, recent changes |
| State · Loading | 2022:3011 (2022:3260) | — | 2023:10392 (2023:10395) | — | any Services tab | 8 skeleton rows |
| State · Empty | 2022:3590 (2022:3839) | — | 2023:11135 (2023:11138) | — | My services | «لسا ما أضفت خدمات» |
| State · Error | 2022:3971 (2022:4220) | — | 2023:11758 (2023:11761) | — | My services | «ما قدرنا نجيب خدماتك» |

Overlays (section 2021:2845):
| Overlay | AR | EN | Container | Opened from |
|---|---|---|---|---|
| Sheet · Add service | 2021:3127 | 2023:12377 | Sheet 400 | «أضف خدمة» (every tab), Empty «أضف أول خدمة», pending card «عدّل الطلب» / «عدّل وأرسل من جديد» |
| Dialog · Edit price (within 15%) | 2021:3553 | 2023:12501 | Dialog 512 | Row menu «عدّل السعر», detail «عدّل السعر» |
| Dialog · Edit price (over limit → review) | 2021:3675 | 2023:12557 | Dialog 512 | Same dialog once the new price is outside the range |
| Alert · Hide service | 2021:3859 | 2023:12619 | Alert Dialog | Row menu «اخفِ الخدمة», Visible Switch → off, detail «اخفِ الخدمة» |
| Alert · Withdraw | 2021:3917 | 2023:12643 | Alert Dialog (destructive) | Pending card «اسحب الطلب» |
| Alert · Delete | 2021:3963 | 2023:12671 | Alert Dialog (destructive) | Declined card «احذفها» |
| Menu · Service row | 2021:4257 | 2023:12695 | Dropdown Menu | Table row ⋯ |

Toasts: sent 2021:4413 / 2023:12762 · price 2021:4435 / 2023:12789 · review 2021:4463 / 2023:12805 · hidden 2021:4485 / 2023:12832 · withdrawn 2021:4507 / 2023:12848 · deleted 2021:4529 / 2023:12864.

### 1.3 Page tops in code (Wave 1 `routes.js`) vs Figma: what must change
| Route | routes.js today | Figma | Change |
|---|---|---|---|
| `/schedule` | primary «احفظ التغييرات» compactIcon tick-circle, flow `working-days` | Same; the button shows the `tick-circle` icon at 1440 too | Add `icon: 'tick-circle'`. The action must submit the page form (client state), so the route action needs an `onClick`/form id, not an href |
| `/schedule/staff` | secondary «انسخ الأسبوع اللي قبل» (copy) + primary «أضف دوام» (add) | Same; 768 drops Copy last week (primary only, by rule) | OK. Wire both to overlays |
| `/schedule/rules` | primary «احفظ القواعد» | Same | Add the `tick-circle` icon if drawn (A says yes); submit the form |
| `/schedule/leave` | secondary «أضف عطلة» (calendar) + primary «أضف إجازة» (add, need any) | Same; secondary icon likely `calendar-1` (UNSURE) | Icon `calendar-1`. «أضف عطلة» is admin-only (`leave-holidays` full) |
| `/schedule/staff/:id` | secondary «أضف إجازة» (no icon) + primary «عدّل الدوام» (edit-2) | Secondary carries a calendar icon (`calendar-1`, UNSURE) | Add the icon. The crumb = staff name (`crumbLabel`). EN 768 header overflows → use the Collapsed crumb rule |
| `/services` | export «صدّر القائمة» + primary «أضف خدمة» | Same (`export` icon on the export) | Add `icon: 'export'` |
| `/services/pending` | primary only | Same | OK |
| `/services/log` | export «صدّر السجل» + primary | Same | Add `icon: 'export'` |
| `/services/:id` | secondary «اخفِ الخدمة» (eye-slash) + primary «عدّل الخدمة» (edit-2) | Same; at 768 Hide is dropped (primary only) | OK. EN 768 crumb Collapsed (Home › … › Dermatology consultation), AR full: use Collapsed for both (Wave 1 rule) |

---

## 2. Screens, word for word (AR + EN)

> **Map corrections to flags inside the extracts:**
> - Commission and payment fee taken on the VAT-inclusive price (250.00 → 218.75; 260.00 → 227.50) is the **brief's own rule** (§6b worked example), not an UNSURE item. "12.5%" in §3.11 is simply 10% + 2.5%.
> - Doctor specialties and «فرع الملز» inside the extracts are Figma literals; build with D1/D2 (§0.3).
> - The AR "copied" toast uses «انتسخ الأسبوع» (fix of the drawn «انسخ الأسبوع»).
>
> Merged from the read-only Figma passes. Section numbers inside a block that say "see 2.x" refer to that pass's own numbering: Schedule tabs = 2.1–2.3 here; Leave = 2.4, Doctor = 2.5; Services My services = 2.6, Pending = 2.7, Log = 2.8, Detail = 2.9. Overlays: Schedule 3.1–3.9, Services 3.10–3.22. States are in §4.


Source: get_design_context on Content nodes (AR + EN 1440), get_screenshot on 768 frames, get_interaction_context on AR 1440 frames. Read-only extraction.

Shared for all three tabs:
- Breadcrumb (Header, already mapped): «الرئيسية › الجدول والتوفر» / "Home › Schedule & availability". Clicking the crumb goes to Working days (2005:55).
- Header Language Switch: AR frame opens the matching EN frame (2005:55 → 2016:6925, 2007:1075 → 2016:8579, 2008:2507 → 2016:10236).
- Page Content: padding 32, vertical gap 24. The **Tabs row** is justify-between. In AR the Tabs sit on the right and Page actions on the left. In EN the Tabs sit on the left and Page actions on the right.
- **Tabs** = DS `Tabs` (Segmented, glass track): bg `#ffffff8c`, border `#ffffffcc`, p-3, gap 4, radius-lg. Each trigger is `Tab Trigger` (h29, px12, text 14 medium). The active trigger has bg `#ffffffeb`, shadow-sm and its label in `--primary`.
  - Order. AR, right to left: أيام العمل · جداول الطاقم · قواعد المواعيد · الإجازات والعطل. EN, left to right: Working days · Staff schedules · Booking rules · Leave & holidays.
  - Prototype: Tab 1 → 2005:55, Tab 2 → 2007:1075, Tab 3 → 2008:2507, Tab 4 (Leave & holidays) → 2011:2300.
- Branch select = DS `Select` (default h36, Filled) with the value «فرع العزيزية» / "Aziziyah branch". It is 220 wide on Working days and Booking rules, and 180 wide on Staff schedules.
- Switch on/off direction: see the INCONSISTENT note in 2.3.

---

### 2.1 Schedule › Working days (أيام العمل)

Frames: AR 1440 `2005:55` (Content `2005:508`) · AR 768 `2005:2939` · EN 1440 `2016:6925` (Content `2016:6928`) · EN 768 `2016:7843`

**Tabs row + page actions**
| # | AR | EN | DS | Variant | Icon (Iconsax) | Opens |
|---|---|---|---|---|---|---|
| 1 | احفظ التغييرات | Save changes | Button | Default (primary), size default 36 | `tick-circle` (AR: icon after the label; EN: icon before it) | OPEN_OVERLAY `2013:5176`, the saved toast: «انحفظت ساعات العمل» / sub «تطبّق على المواعيد الجديدة» (AR toast read from screenshot; EN toast not checked) |

Active tab: Working days.
768: the primary button turns into an icon-only round 40px button (tick-circle) with no label. The tabs stay.

**Branch row** (gap 12; AR: hint on the left of the select; EN: select first, then hint)
- Select: «فرع العزيزية» / "Aziziyah branch" (Select, Filled, w220)
- Hint, muted-foreground 14: «كل فرع له أيامه وساعاته وسعته» / "Each branch has its own days, hours and capacity"

**Body**: two columns, gap 16.
- Week card: flex-1.
- Side column: fixed **340** wide, two cards stacked with gap 16. AR: side column on the left, week card on the right. EN: week card on the left, side column on the right.
- The side column and the week card do **not** have equal height. Each column is as tall as its own content (items-start).

#### Week card (Card: bg card, border, radius-xl 14, shadow-sm, no padding, overflow clip)
Head row: bg `--muted`, px20 py12, gap 12, labels in 12 medium muted-foreground.

Column widths: Day 96 · Open 48 · From flex-1 · To flex-1 · Break flex-1 · Capacity 88.

| Column | AR | EN |
|---|---|---|
| Day | اليوم | Day |
| Open | مفتوح | Open |
| From | من | From |
| To | إلى | To |
| Break | استراحة نص ساعة | 30-min break |
| Capacity | السعة بالساعة | Per hour |

Day rows have a border-top, px20 py12 and gap 12.
- Open = `Switch` size sm (28×16).
- From, To and Break = `Select` (Filled, full cell width).
- Capacity = `Input` (Filled).

| Day AR / EN | Open | From AR / EN | To AR / EN | Break AR / EN | Capacity |
|---|---|---|---|---|---|
| الأحد / Sunday | on | 8:00 ص / 8:00 AM | 10:00 م / 10:00 PM | 1:00 م / 1:00 PM | 3 |
| الاثنين / Monday | on | 8:00 ص / 8:00 AM | 10:00 م / 10:00 PM | 1:00 م / 1:00 PM | 3 |
| الثلاثاء / Tuesday | on | 8:00 ص / 8:00 AM | 10:00 م / 10:00 PM | 1:00 م / 1:00 PM | 3 |
| الأربعاء / Wednesday | on | 8:00 ص / 8:00 AM | 10:00 م / 10:00 PM | 1:00 م / 1:00 PM | 3 |
| الخميس / Thursday | on | 8:00 ص / 8:00 AM | 4:00 م / 4:00 PM | بدون استراحة / No break | 2 |
| الجمعة / Friday | **off** | (closed row) | | | |
| السبت / Saturday | on | 4:00 م / 4:00 PM | 10:00 م / 10:00 PM | بدون استراحة / No break | 2 |

- Friday row: the whole row is bg `--muted` and the day label is in muted-foreground. Instead of the From/To/Break/Capacity cells it shows one flex-1 text cell in 14 regular muted: «مغلق · ما نستقبل مواعيد» / "Closed · no bookings". The switch is unchecked.
- The Break select holds the start time of the 30-minute break, or «بدون استراحة» / "No break".
- Week foot (border-top, px20 py12, 12 regular muted; AR aligned right): «السعة = كم حجز نقبل في الساعة الوحدة لكل طبيب» / "Capacity = bookings accepted per hour, per doctor"

#### Side card 1: Summary card (Card, p24, gap 12)
- Head (18 semibold): «ملخص الأسبوع» / "Week summary"
- Rows are label + value, justify-between (layer name "Money row"). Label: 14 regular muted. Value: 14 medium foreground.

| Label AR | Value AR | Label EN | Value EN |
|---|---|---|---|
| أيام مفتوحة | 6 أيام | Open days | 6 days |
| ساعات العمل | 68 ساعة | Open hours | 68 hours |
| مواعيد متاحة تقريبًا | 194 موعد | Approx. bookable slots | 194 slots |

- `Alert`, info tone (layer "Apply note"): bg `--info-soft`, border `--info`, radius-xl, px16 py12, icon `info-circle`, text 14 medium `--info-soft-foreground`. Text: «التغيير يطبّق على المواعيد الجديدة، والمحجوزة تبقى زي ما هي.» / "Changes apply to new bookings; existing ones stay as they are."

#### Side card 2: Special hours card (Card, p24, gap 12)
- Head is justify-between with the title «ساعات خاصة» / "Special hours" (18 semibold) and a button on the opposite side.
  - Button «أضف فترة» / "Add period": Outline sm (32), icon `add`. Opens OPEN_OVERLAY `2013:4784` (Special hours sheet).
- Period row «Period · Ramadan»: bg `--muted`, radius-lg, px14 py12, justify-between.
  - Title (14 medium): «ساعات رمضان» / "Ramadan hours"
  - Sub (12 regular muted): «من 1 رمضان · كل يوم من 8:00 م إلى 2:00 ص» / "From 1 Ramadan · daily 8:00 PM to 2:00 AM"
  - Button «عدّل» / "Edit": Outline sm, no icon. Opens OPEN_OVERLAY `2013:4784` (same Special hours sheet).

**768 (AR `2005:2939`, EN `2016:7843`)**
- Everything stacks into one column in this order: Week card → Week summary card → Special hours card.
- Summary and Special hours become full-width cards.
- In the week table the **Break column is dropped**. The From and To heads merge into one head, «الساعات» / "Hours". Each row then shows `[from Select] «إلى»/"To" [to Select]`, with a small muted «إلى» / "To" word between the two selects.
- Columns: Day · Open · Hours (from – To – to) · Per hour (capacity input). The capacity head stays «السعة بالساعة» / "Per hour".
- Friday stays as the muted row «مغلق · ما نستقبل مواعيد» / "Closed · no bookings".
- The Save button becomes an icon-only round button (tick-circle).
- The branch hint stays next to the select.

**Prototype (AR 1440)**: Primary → toast 2013:5176 · Add period → 2013:4784 · Edit period (node 2005:2924) → 2013:4784 · tabs as listed above.

**Checks**
- Hours: Sun–Wed run 8–22, which is 14 h minus the 0.5 h break = 13.5 h × 4 = 54. Thursday 8–16 = 8. Saturday 16–22 = 6. Total **68**, which matches «68 ساعة».
- Slots: 13.5 h × 3 × 4 = 162, plus 8 × 2 = 16, plus 6 × 2 = 12, giving **190**. Without the break deduction it is 14 × 3 × 4 = 168 + 16 + 12 = **196**. The design shows **194** with the word "approx." (تقريبًا), which matches neither. **INCONSISTENT (minor)**: the hours use the break deduction but the slot count does not match either method.
- The capacity is "per doctor", but the slots count reads as a branch total. **UNSURE** what multiplier (number of doctors) was meant.

---

### 2.2 Schedule › Staff schedules (جداول الطاقم)

Frames: AR 1440 `2007:1075` (Content `2007:1324`) · AR 768 `2007:1868` · EN 1440 `2016:8579` (Content `2016:8582`) · EN 768 `2016:9507`

**Page actions** (layer "Page actions", gap 8). The primary button is outermost: rightmost in AR (as the RTL rule requires) and rightmost in EN as well.

| # | AR | EN | DS | Variant | Icon | Opens |
|---|---|---|---|---|---|---|
| 1 (secondary) | انسخ الأسبوع اللي قبل | Copy last week | Button | Outline, size default 36 (layer "Secondary") | `copy` (**UNSURE** name: icon layer is "Icon start" with asset 41d20f…, which looks like a copy glyph) | OPEN_OVERLAY `2013:5063` (Copy week alert) |
| 2 (primary) | أضف دوام | Add shift | Button | Default (primary) 36 | `add` | OPEN_OVERLAY `2013:3881` (Sheet · Add shift) |

Order on screen: AR, left to right: [انسخ الأسبوع اللي قبل][أضف دوام] … tabs. EN: tabs … [Copy last week][Add shift].
768: only an icon-only round primary "+" button remains. **Copy last week is hidden at 768.**

**Toolbar** (justify-between, gap 12)
- Toolbar start:
  - AR order, right to left: Prev week (icon button 32) · week label · Next week (icon button 32) · «هالأسبوع» (Button Outline sm) · Branch Select (w180).
  - EN order, left to right: Prev week · "4–10 Rajab 1448" · Next week · "This week" (Outline sm) · Branch Select "Aziziyah branch".
  - Week label (16 medium): «من 4 إلى 10 رجب 1448» / "4–10 Rajab 1448"
  - Prev and Next are icon-only buttons (Outline 32×32). Each has an icon layer named "Icon" with a chevron. The assets are mirrored between AR and EN: AR Prev uses the same asset as EN Next.
    - Icon names were not exposed. They are likely `arrow-left-2` / `arrow-right-2` (**UNSURE**).
    - No prototype links on Prev, Next or "This week".
- Legend (12 regular muted, 8px dots, gap 12):

| AR | EN | Dot token |
|---|---|---|
| صباحي | Morning | `--primary` |
| مسائي | Evening | `--info` |
| إجازة | Leave | `--warning` |
| تعارض | Conflict | `--destructive` |

- Legend placement: AR at the far left; EN at the far right.
- At 768 the legend moves to its own row. In AR it sits **above** the toolbar (directly under the tabs). In EN it sits **below** the toolbar. **INCONSISTENT** (AR 768 vs EN 768 order).

**Conflict alert**: `Alert`, warning tone. bg `--warning-soft`, border `--warning`, radius-xl, full width, icon `warning-2`, text 14 medium `--warning-soft-foreground`. The whole alert is clickable (OPEN_OVERLAY `2013:4664`, Resolve conflict).
- AR: «فيه تعارض: د. خالد المطيري عنده دوام بفرع الملز يوم الثلاثاء 6 رجب بنفس الوقت.»
- EN: "Conflict: Dr. Khalid Al-Mutairi has a shift at Malaz branch on Tue 6 Rajab at the same time."

**Schedule grid** (Card, radius-xl, shadow-sm, overflow clip, full width)
- Grid head: bg `--muted`.
  - Staff column: fixed 220, px16, label «الطاقم» / "Staff".
  - 7 day columns, flex-1, centred. Each has 3 lines: day name (12 medium muted), Hijri date (14 medium foreground), Gregorian date (12 regular muted, Inter in both languages).
  - **Sunday (today) column head is tinted `--primary-soft`**, with the day name and Hijri date in `--primary`.
  - Friday head cell has bg `--muted` (same as the row; it is visually flat).
  - AR column order, right to left: Staff, Sun … Sat. EN, left to right: Staff, Sun … Sat.

| Day AR | Hijri AR | Day EN | Hijri EN | Gregorian |
|---|---|---|---|---|
| الأحد | 4 رجب | Sunday | 4 Rajab | 13 Dec |
| الاثنين | 5 رجب | Monday | 5 Rajab | 14 Dec |
| الثلاثاء | 6 رجب | Tuesday | 6 Rajab | 15 Dec |
| الأربعاء | 7 رجب | Wednesday | 7 Rajab | 16 Dec |
| الخميس | 8 رجب | Thursday | 8 Rajab | 17 Dec |
| الجمعة | 9 رجب | Friday | 9 Rajab | 18 Dec |
| السبت | 10 رجب | Saturday | 10 Rajab | 19 Dec |

- Note: the Sunday column is tinted as "today", although the real calendar date 2026-12-14 is a Monday. This is demo data only. Coders should tint the actual current day.

**Staff cell** (220 wide, px16 py10; link; layer "Staff cell")
- Avatar 40, circle, bg `--primary-soft`, initials 14 medium `--primary`.
- Name: 16 medium.
- Role: 12 regular muted.
- AR: avatar on the right of the text. EN: avatar on the left.
- Prototype: **every** staff cell goes to NAVIGATE_TO `2012:2994`, Dr. Rim's staff schedule detail page («د. ريم الشهري», with KPIs, weekly hours, leaves and today's slots). All six rows point to the same Rim frame (prototype shortcut).

**Shift chip** (button, radius-md, px8 py6, fills the cell; cell padding px6 py8)
- Line 1: label, 12 medium.
- Line 2: time, 12 regular.
- Chip types:
  - Morning: bg `--primary-soft`, text `--primary`.
  - Evening: bg `--info-soft`, text `--info-soft-foreground`.
  - Leave: bg `--warning-soft`, text `--warning-soft-foreground`.
  - Conflict: bg `--destructive-soft` + 1px border `--destructive`, text `--destructive-soft-foreground`, with a 12px `warning-2` icon beside the label. AR: icon on the left of the label. EN: icon after the label.
- Closed cell (Friday): bg `--muted`, centred «مغلق» / "Closed", 12 muted. Not a chip and not clickable.
- Off cell: dashed 1px `--border` box, radius 8, centred «راحة» / "Day off", 12 muted. Not clickable.
- Prototype:
  - Every Morning or Evening chip → OPEN_OVERLAY `2013:3881` (Sheet · Add shift, used as the edit-shift sheet).
  - The Leave chip (Fahad, Sun) → `2013:4213` (Review leave).
  - The Conflict chip (Khalid, Tue) → `2013:4664` (Resolve conflict).

Time format: AR «8:00 ص إلى 4:00 م». EN "8 AM–4 PM" (compact, no minutes, en-dash).

Grid rows. Each cell is shown as AR label · AR time / EN label · EN time.

| Staff AR (role) | Staff EN (role) | Avatar AR / EN | Sun | Mon | Tue | Wed | Thu | Fri | Sat |
|---|---|---|---|---|---|---|---|---|---|
| د. ريم الشهري (جلدية) | Dr. Rim Al-Shehri (Dermatology) | ري / RS | صباحي · 8:00 ص إلى 4:00 م / Morning · 8 AM–4 PM | same | same | same | same | مغلق / Closed | راحة / Day off (dashed) |
| د. فهد العنزي (باطنية) | Dr. Fahad Al-Anazi (Internal medicine) | فع / FA | إجازة مرضية · يوم كامل / Sick leave · Full day (warning) | مسائي · 2:00 م إلى 10:00 م / Evening · 2 PM–10 PM | same evening 2–10 | same evening 2–10 | صباحي · 8:00 ص إلى 4:00 م / Morning · 8 AM–4 PM | مغلق / Closed | مسائي · 4:00 م إلى 10:00 م / Evening · 4 PM–10 PM |
| د. نوف الدوسري (أطفال) | Dr. Nouf Al-Dosari (Pediatrics) | نو / NA | صباحي 8–4 / Morning 8 AM–4 PM | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | مغلق / Closed | مسائي · 4:00 م إلى 10:00 م / Evening · 4 PM–10 PM |
| د. خالد المطيري (أسنان) | Dr. Khalid Al-Mutairi (Dentistry) | خم / KM | مسائي · 2:00 م إلى 10:00 م / Evening · 2 PM–10 PM | مسائي 2–10 | **تعارض · دوام بفرع الملز / Conflict · Shift at Malaz** (destructive) | مسائي 2–10 | صباحي · 8:00 ص إلى 4:00 م / Morning 8 AM–4 PM | مغلق / Closed | مسائي · 4:00 م إلى 10:00 م / Evening · 4 PM–10 PM |
| منى القحطاني (تمريض) | Mona Al-Qahtani (Nursing) | من / MQ | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | مغلق / Closed | مسائي 4–10 |
| عبدالله الحربي (استقبال) | Abdullah Al-Harbi (Reception) | عح / AH | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | صباحي 8–4 | مغلق / Closed | مسائي 4–10 |

("صباحي 8–4" = «صباحي» + «8:00 ص إلى 4:00 م» / "Morning" + "8 AM–4 PM"; "مسائي 4–10" = «مسائي» + «4:00 م إلى 10:00 م» / "Evening" + "4 PM–10 PM".)
- The Abdullah row's AR text was read from the screenshot because the code output was truncated. The values match the EN code.

**Grid foot** (12 regular muted, px of row; text read from the screenshots because the code output was truncated):
- AR: «6 من الطاقم · 228 ساعة هالأسبوع · إجازة وحدة · تعارض واحد»
- EN: "6 staff · 228 hours this week · 1 leave · 1 conflict"

**Hours check.** **INCONSISTENT**: the shifts as drawn add up to **254 h**, not 228.
- Rim: 5 × 8 = 40
- Fahad: 3 × 8 + 8 + 6 = 38
- Nouf: 40 + 6 = 46
- Khalid: 3 × 8 + 8 + 6 = 38 (excluding the conflicting Malaz shift)
- Mona: 46
- Abdullah: 46
- Total: 40 + 38 + 46 + 38 + 46 + 46 = 254. It is 262 if Khalid's Tuesday is counted. Deducting a 0.5 h break per shift does not give 228 either.

**Other data observations**
- Rim is the only person with no Saturday shift ("Day off"), while the branch is open on Saturday evening. This is fine.
- Shifts are within branch hours (Working days: Sun–Wed 8–22, Thu 8–16, Sat 16–22).

**768 (AR `2007:1868`, EN `2016:9507`)**
- Tabs row: tabs plus an icon-only round primary "+" (Add shift). **No Copy last week.**
- Legend on its own row: AR above the toolbar, EN below it (**INCONSISTENT**, see above).
- Toolbar on one row: AR (right to left) Prev · label · Next · هالأسبوع · Select. EN: Prev · label · Next · This week · Select.
- The conflict alert wraps to 2 lines in EN.
- Grid:
  - The staff column narrows, **avatars are dropped**, and names wrap to 2 lines in EN.
  - Day heads show only the day name and Hijri date; the **Gregorian line is dropped**.
  - Chips show **only the label** (صباحي / مسائي / إجازة مرضية / تعارض and Morning / Evening / Sick leave / Conflict). **Times and second lines are dropped.**
  - The Sunday head is still tinted.
  - Friday column «مغلق» / "Closed". Rim Saturday «راحة» / "Day off" dashed.
- The foot is the same as at 1440.

**Prototype (AR 1440)**
- Secondary → 2013:5063 (Copy week alert)
- Primary → 2013:3881 (Add shift)
- Conflict alert → 2013:4664
- 29 shift chips: Morning or Evening → 2013:3881; Fahad Sun leave → 2013:4213; Khalid Tue conflict → 2013:4664
- 6 staff cells → 2012:2994
- Breadcrumb / "Schedule & availability" → 2005:55
- Tabs as listed in the shared section

Overlays not wired from these three frames (2013:4382 Decline leave, 2013:4486 Add holiday, 2015:4997 Add leave) presumably belong to Leave & holidays or come from inside other overlays.

---

### 2.3 Schedule › Booking rules (قواعد المواعيد)

Frames: AR 1440 `2008:2507` (Content `2008:2756`) · AR 768 `2008:3279` · EN 1440 `2016:10236` (Content `2016:10239`) · EN 768 `2016:11110`

**Page actions**
| AR | EN | DS | Variant | Icon | Opens |
|---|---|---|---|---|---|
| احفظ القواعد | Save rules | Button | Default (primary) 36 | `tick-circle` | OPEN_OVERLAY `2013:5220`, a toast: «انحفظت القواعد» / sub «فرع العزيزية» (AR read from screenshot) |

768: icon-only round button (tick-circle).

**Branch row**
- Select «فرع العزيزية» / "Aziziyah branch" (w220).
- Hint (14 regular muted): «القواعد تطبّق على كل حجوزات الفرع، من التطبيق والموقع والاستقبال» / "Rules apply to every booking at this branch: app, website and front desk"
- At EN 768 the hint runs off the right edge and is clipped ("…and front d"). It needs wrapping (**design bug at 768 EN**).

**Rules grid**: 3 rows of 2 cards. Gap 16 between rows and between cards. Each card is flex-1.
- **Equal height is enforced by fixed heights per row: 407 / 349 / 333**, each with a flex Spacer at the bottom. In code, use stretch (equal-height rows) rather than fixed px.
- Card: bg card, border, radius-xl 14, shadow-sm, p24, gap 16. The head has a title (18 semibold) and a description (14 regular muted) with gap 4.
- Field = label (14 medium) above the control, gap 6. "Field pair" = 2 fields side by side, gap 12, each flex-1.
- Choice rows use the DS **`Choice Row`** component: label (14 medium) + description (14 regular muted) + control, gap 12. Following the DS rule, the Switch trails and the Radio leads.
  - AR: switch on the far left, text on the right.
  - EN: text left, switch right.
  - Radio: AR on the right, before the text. EN on the left.
- Switch = DS `Switch` size **default (36×20)**.

Card placement (reading order; AR: first card on the right):

| Row | AR right / first | AR left / second | EN left / first | EN right / second |
|---|---|---|---|---|
| 1 | مدة الموعد | نافذة الحجز | Slot length | Booking window |
| 2 | عدم الحضور | سياسة الإلغاء | No-shows | Cancellation policy |
| 3 | قنوات الحجز | تأكيد الحجز | Booking channels | Confirming bookings |

#### Card «مدة الموعد» / "Slot length"
- Description: «كم ياخذ الموعد الواحد وكم فاصل بين كل موعد والثاني» / "How long one booking takes and the gap between bookings"
- Field pair (reading order):
  1. «مدة الموعد» / "Slot length": Select «20 دقيقة» / "20 min"
  2. «فاصل بين المواعيد» / "Buffer": Select «5 دقايق» / "5 min"
- Sub-label (14 medium): «مدة مختلفة لبعض العيادات» / "Different length for some clinics"
- Override rows: bg `--muted`, radius-lg, px12 py10, justify-between. Each has the clinic name (14 regular), then at the opposite end `Badge` (Secondary, Soft: bg muted, border, 12 medium muted) and a «عدّل» / "Edit" button (Outline sm).
  - Order at the end: AR = [Edit][Badge] reading from the left, so the Badge sits nearer the name. EN = [Badge][Edit].
  - «عيادة الأسنان» / "Dental clinic": Badge «40 دقيقة» / "40 min"
  - «عيادة الجلدية» / "Dermatology clinic": Badge «15 دقيقة» / "15 min"
- Button «أضف عيادة» / "Add clinic": Outline sm, icon `add`. Aligned to the start: right in AR, left in EN.
- Prototype: both Edit buttons (2008:2908, 2008:2926) and Add clinic (2008:2937) → OPEN_OVERLAY `2013:4936` (Clinic slot sheet).

#### Card «نافذة الحجز» / "Booking window"
- Description: «متى يقدر المريض يحجز، ومتى يتقفل الحجز» / "How far ahead patients can book, and when booking closes"
- Field pair (reading order):
  1. «يحجز قبلها بـ» / "Book up to": Select «30 يوم» / "30 days ahead"
  2. «أقل وقت قبل الموعد» / "Minimum notice": Select «ساعتين» / "2 hours"
- Choice Row + Switch **on**: «نقبل حجز نفس اليوم» / "Allow same-day bookings". Description: «لو فيه مكان فاضي بعد ساعتين أو أكثر» / "When a slot is free 2 or more hours ahead"
- Choice Row + Switch **on**: «قائمة انتظار» / "Waitlist". Description: «نبلّغ أول واحد بالقائمة لو انلغى موعد» / "Notify the first patient on the list when a booking is cancelled"

#### Card «عدم الحضور» / "No-shows"
- Description: «وش يصير لو المريض ما جا» / "What happens when a patient does not show up"
- Field (full width): «نعتبره ما حضر بعد» / "Mark as no-show after"
  - Select «15 دقيقة من الموعد» / "15 min after start"
  - Helper (12 regular muted): «بعدها الموعد يتحرر لمريض ثاني» / "The slot is then released to another patient"
- Choice Row + Switch **on**, label only with no description: «نحرر الموعد تلقائي» / "Release the slot automatically"
- Choice Row + Switch **off**: «نوقف الحجز الأونلاين بعد 3 مرات غياب» / "Block online booking after 3 no-shows". Description: «يقدر يحجز من الاستقبال بس» / "Front desk can still book them"

#### Card «سياسة الإلغاء» / "Cancellation policy"
- Description: «المريض يشوفها قبل ما يأكد الحجز» / "Patients see this before they confirm"
- Field pair (reading order):
  1. «إلغاء مجاني لين» / "Free cancellation until": Select «6 ساعات قبل» / "6 hours before"
  2. «رسوم الإلغاء المتأخر (ر.س)» / "Late cancellation fee (SAR)": `Input` value «50» / "50"
     - Drawn as a plain Input with the currency in the label. It is not an Input Group/Currency.
- Field (full width): «نص السياسة» / "Policy text"
  - `Textarea` (h96, Filled): «تقدر تلغي أو تغيّر موعدك مجانًا لين 6 ساعات قبله. بعدها ناخذ 50 ريال رسوم.» / "You can cancel or change for free until 6 hours before. After that a SAR 50 fee applies."

#### Card «قنوات الحجز» / "Booking channels"
- Description: «من وين نستقبل الحجوزات في هالفرع» / "Where this branch accepts bookings from"
- Choice Row + Switch **on**: «احجز عبر نبضي» / "Book through Nabdi". Description: «تطبيق نبضي وموقعه» / "Nabdi app and website"
- Choice Row + Switch **on**: «الحجز أونلاين» / "Online booking". Description: «موقع المنشأة ورابط الحجز» / "Your website and booking link"
- Choice Row + Switch **on**: «حضور بدون موعد» / "Walk-ins". Description: «الاستقبال يسجله بنفس اليوم» / "Front desk adds them on the day"

#### Card «تأكيد الحجز» / "Confirming bookings"
- Description: «نأكد الحجز على طول أو نراجعه أول» / "Confirm right away or review first"
- Radio group (DS `Radio` 16, Choice Row):
  - **selected**: «تأكيد تلقائي» / "Confirm automatically". Description: «الحجز يتأكد لو الوقت فاضي» / "Confirmed when the slot is free"
  - unselected: «نراجعه أول» / "Review first". Description: «يطلع بالطلبات الجديدة وعندنا 30 دقيقة نرد» / "Shows in New requests; we have 30 min to reply"
- Sub-label (14 medium): «التذكير قبل الموعد» / "Reminder before the visit"
- Reminder chips: a custom chip (composition, not the Badge component). bg `--info-soft`, radius-full, px10 py4, 12 medium `--info-soft-foreground`, icon 14. Reading order:
  1. «قبل يوم · رسالة نصية» / "1 day before · SMS", icon `sms`
  2. «قبل ساعتين · واتساب» / "2 hours before · WhatsApp", icon `message`
  - The chips are not interactive. There is no "add reminder" control (**UNSURE** whether editing reminders was intended).

**768 (AR `2008:3279`, EN `2016:11110`)**
- One column with full-width cards, in this order: Slot length → Booking window → No-shows → Cancellation policy → Booking channels → Confirming bookings. This is the reading order of the 1440 grid.
- Field pairs stay side by side inside cards.
- The Save button becomes an icon-only round button.
- The EN branch hint is clipped (see above).

**Prototype (AR 1440)**: Primary → 2013:5220 (toast) · Edit override ×2 and Add override → 2013:4936 · Breadcrumb → 2005:55 · Tabs.

**INCONSISTENT: Switch direction in Arabic**
- Working days AR uses `Switch Dir=RTL` (size sm). When on, the thumb sits on the left, which is correct per the DS note.
- Booking rules AR uses `Switch Dir=LTR` (size default) for all 7 switches. When on, the thumb sits on the right, at both 1440 and 768.
- Per the DS Switch rule (in RTL, On has the thumb on the left), Booking rules AR should use Dir=RTL. Coders should render the Switch RTL-aware in both places.

**INCONSISTENT: Switch size between tabs**
- Working days uses sm (28×16) inside the table.
- Booking rules uses default (36×20) in Choice Rows.
- This is probably intentional (dense table versus form), so it is noted only.

---

#### Data seen (Schedule tabs)

**Branch**: فرع العزيزية / Aziziyah branch. The other branch mentioned is فرع الملز / Malaz branch (conflict).

**Working days (Aziziyah)**
| Day | Open | From–To | Break | Capacity/h/doctor |
|---|---|---|---|---|
| Sun | yes | 8:00 AM–10:00 PM | 1:00 PM (30 min) | 3 |
| Mon | yes | 8:00 AM–10:00 PM | 1:00 PM | 3 |
| Tue | yes | 8:00 AM–10:00 PM | 1:00 PM | 3 |
| Wed | yes | 8:00 AM–10:00 PM | 1:00 PM | 3 |
| Thu | yes | 8:00 AM–4:00 PM | No break | 2 |
| Fri | **closed** | | | |
| Sat | yes | 4:00 PM–10:00 PM | No break | 2 |

- Summary: 6 open days · 68 hours · 194 approx. slots (computed 190 or 196; see 2.1).
- Special hours: Ramadan hours, from 1 Ramadan, daily 8:00 PM–2:00 AM («من 1 رمضان · كل يوم من 8:00 م إلى 2:00 ص»).

**Week shown**: 4–10 Rajab 1448 = 13–19 Dec (Sun–Sat). "Today" tint is on Sunday 4 Rajab / 13 Dec.

**Staff (6)**
| AR | EN | Role AR / EN | Initials AR / EN | Week |
|---|---|---|---|---|
| د. ريم الشهري | Dr. Rim Al-Shehri | جلدية / Dermatology | ري / RS | Sun–Thu Morning 8–4; Fri closed; Sat Day off |
| د. فهد العنزي | Dr. Fahad Al-Anazi | باطنية / Internal medicine | فع / FA | Sun Sick leave (full day); Mon–Wed Evening 2–10; Thu Morning 8–4; Fri closed; Sat Evening 4–10 |
| د. نوف الدوسري | Dr. Nouf Al-Dosari | أطفال / Pediatrics | نو / NA | Sun–Thu Morning 8–4; Fri closed; Sat Evening 4–10 |
| د. خالد المطيري | Dr. Khalid Al-Mutairi | أسنان / Dentistry | خم / KM | Sun, Mon, Wed Evening 2–10; Tue CONFLICT (shift at Malaz); Thu Morning 8–4; Fri closed; Sat Evening 4–10 |
| منى القحطاني | Mona Al-Qahtani | تمريض / Nursing | من / MQ | Sun–Thu Morning 8–4; Fri closed; Sat Evening 4–10 |
| عبدالله الحربي | Abdullah Al-Harbi | استقبال / Reception | عح / AH | Sun–Thu Morning 8–4; Fri closed; Sat Evening 4–10 |

- Shift types: Morning 8:00 AM–4:00 PM. Evening 2:00 PM–10:00 PM on weekdays, and 4:00 PM–10:00 PM on Saturday. Both evening variants are labelled «مسائي» / "Evening".
- Foot: 6 staff · 228 hours this week (computed **254**) · 1 leave · 1 conflict.
- Doctor and staff name prefix: «د.» / "Dr." for doctors only. Mona and Abdullah have no prefix.

**Booking rules (Aziziyah)**
- Slot length 20 min, buffer 5 min.
- Overrides: Dental clinic 40 min; Dermatology clinic 15 min.
- Book up to 30 days ahead; minimum notice 2 hours.
- Same-day bookings ON; waitlist ON.
- No-show after 15 min after start; auto-release ON; block online after 3 no-shows OFF.
- Free cancellation until 6 hours before; late fee SAR 50; policy text as quoted in 2.3.
- Channels: Book through Nabdi ON; Online booking ON; Walk-ins ON.
- Confirmation: Confirm automatically (selected); Review first (30 min to reply, shows in New requests).
- Reminders: 1 day before · SMS; 2 hours before · WhatsApp.

**Overlays referenced**
| Node | Purpose |
|---|---|
| 2013:5176 | Toast «انحفظت ساعات العمل / تطبّق على المواعيد الجديدة» |
| 2013:5220 | Toast «انحفظت القواعد / فرع العزيزية» |
| 2013:4784 | Special hours |
| 2013:3881 | Add shift |
| 2013:5063 | Copy week alert |
| 2013:4664 | Resolve conflict |
| 2013:4213 | Review leave |
| 2013:4936 | Clinic slot |
| 2012:2994 | Staff detail page (Dr. Rim) |
| 2011:2300 | Leave & holidays tab |



Source: Figma MCP `get_design_context` on the Content nodes, plus `get_screenshot` on the 768 frames and `get_interaction_context` on the AR frames. Read-only.
Demo today = Sun 4 Rajab 1448 = 13 Dec 2026 (1 Rajab = Thu 10 Dec 2026).

**EXTRACTION GAP:** The Figma MCP rate limit ("tool call limit for your Full seat") was hit before the 3 EN state Content nodes could be read (2016:15129, 2016:15903, 2016:16538). EN copy for Loading, Empty and Error is **NOT EXTRACTED**. The EN Leave and EN Doctor 1440 screens were read in full.

Conventions: AR rows are listed in reading order, right to left. "Code order" means physical left to right as drawn.

---

### 2.4 Schedule › Leave & holidays

Frames: AR 1440 `2011:2300` (Content `2011:2549`) · AR 768 `2011:3149` · EN 1440 `2016:11872` (Content `2016:11875`) · EN 768 `2016:12852`

#### Tabs row (1440)
- **Tabs** (DS Tabs, Segmented glass track: `#ffffff8c` fill, white border, p-3, radius-lg). 4 Tab Triggers, each h29. The active trigger has a white fill and its label is in `primary`.
  - AR (right to left): `أيام العمل` · `جداول الطاقم` · `قواعد المواعيد` · **`الإجازات والعطل`** (active, leftmost)
  - EN (left to right): `Working days` · `Staff schedules` · `Booking rules` · **`Leave & holidays`** (active, rightmost)
- **Page actions.** AR sits at the left; EN sits at the right. 8px gap, both buttons size default (h36).

| Order | AR | EN | Variant | Icon |
|---|---|---|---|---|
| secondary | `أضف عطلة` | `Add holiday` | Outline ("Secondary") | layer "Icon start". It is the same asset as the Next-holiday stat icon, so most likely `calendar-1` (**UNSURE**: layer not named) |
| primary | `أضف إجازة` | `Add leave` | Default ("Primary") | `add` (same asset as `Icon/add` elsewhere) |

  - AR: the primary is rightmost (`أضف إجازة` to the right of `أضف عطلة`), which is correct. EN: secondary first, then primary.
- 768: the Tabs row keeps all 4 tabs. The page actions collapse to **one round primary icon button `+`**, which opens Add leave. **Add holiday is dropped from the page actions at 768** but is still in the Holidays head.

#### Stat row: 4 × Stat Card (DS "Stat Card"), equal height (self-stretch), gap 16
AR order, right to left. EN order, left to right. Same sequence in both.

| # | Label AR / EN | Value AR / EN | Sub-line AR / EN | Icon (Iconsax) |
|---|---|---|---|---|
| 1 | `طلبات بانتظارك` / `Waiting for you` | `2` / `2` | `ردّ عليها قبل 11 رجب` / `Reply before 11 Rajab` | `timer-1` |
| 2 | `إجازات هالشهر` / `Leave this month` | `4` / `4` | `3 أطباء وممرضة` / `3 doctors, 1 nurse` | `calendar-2` |
| 3 | `مواعيد متأثرة` / `Bookings affected` | `6` / `6` | `تحتاج نقل لو وافقت` / `Need moving if approved` | `calendar-tick` |
| 4 | `العطلة الجاية` / `Next holiday` | `15 رمضان` / `15 Ramadan` | `يوم التأسيس` / `Founding Day` | `calendar-1` |

- The Stat Card icon tile is 36px `primary-soft` with an 18px icon. The value uses Heading 2. The sub-line is plain caption text; no delta badge is used.
- Icon names are inferred from the component descriptions present in the node (timer-1, calendar-2, calendar-tick, calendar-1) matched to the drawn glyphs.
- Checks: 2 = the 2 pending rows ✓. 4 = 4 rows this month: Nouf, Rim and Fahad are doctors and Mona is a nurse ✓. 6 = Nouf's "6 bookings affected" ✓. "Reply before 11 Rajab" matches the start of Nouf's leave ✓.
- 768: a 2×2 grid. AR row 1 (R→L) is Waiting, Leave this month; row 2 is Bookings affected, Next holiday. EN uses the same order L→R.

#### Leave requests card (Card + table composition: header row, muted column-head row, 4 rows with border-t, no footer)
- Head: title `طلبات الإجازة` / `Leave requests` (Title 18). **Select** (DS Select, w170, Filled) shows `كل الحالات` / `All statuses`. AR: title right, select left. EN: title left, select right.
- Column heads (Label xs, muted, on `muted` bg):

| Col | AR | EN | AR width | EN width |
|---|---|---|---|---|
| staff | `الموظف` | `Staff` | 250 | 250 |
| type | `النوع` | `Type` | 130 | 120 |
| period | `الفترة` | `Period` | 190 | 150 |
| bookings | `المواعيد` | `Bookings` | 170 | 150 |
| status | `الحالة` | `Status` | 150 | 100 |
| actions | (no head) | (no head) | flex | flex |

  **INCONSISTENT:** the column widths differ between AR and EN.

- Rows. The staff cell is an Avatar (Initials, 40, primary-soft) plus name (Label 16) and department (caption muted). Type is a Badge Secondary Soft. Status is a Badge Soft. Actions are Buttons sm (h32).

| Staff AR / EN | Dept AR / EN | Avatar AR / EN | Type AR / EN | Period AR / EN (line 1) | Gregorian (line 2, both) | Bookings AR / EN (tone) | Status AR / EN (Badge) | Row actions AR (R→L) / EN (L→R) |
|---|---|---|---|---|---|---|---|---|
| `د. نوف الدوسري` / `Dr. Nouf Al-Dosari` | `أطفال` / `Pediatrics` | `نو` / `NA` | `إجازة سنوية` / `Annual leave` | `من 11 إلى 13 رجب` / `11 to 13 Rajab` | `20–22 Dec 2026` | `6 مواعيد تتأثر` / `6 bookings affected` (**warning-soft-foreground** amber text) | `بانتظار الموافقة` / `Pending` (Warning) | `وافق` Default + `ارفض` Outline / `Approve` Default + `Decline` Outline |
| `منى القحطاني` / `Mona Al-Qahtani` | `تمريض` / `Nursing` | `من` / `MQ` | `إجازة اضطرارية` / `Emergency leave` | `25 رجب` / `25 Rajab` | `3 Jan 2027` | `ما فيه مواعيد` / `No bookings` (muted) | `بانتظار الموافقة` / `Pending` (Warning) | `وافق` + `ارفض` / `Approve` + `Decline` |
| `د. ريم الشهري` / `Dr. Rim Al-Shehri` | `جلدية` / `Dermatology` | `ري` / `RS` | `إجازة سنوية` / `Annual leave` | `من 18 إلى 22 رجب` / `18 to 22 Rajab` | `27–31 Dec 2026` | `9 مواعيد انتقلت` / `9 bookings moved` (muted) | `موافق عليها` / `Approved` (Success) | `التفاصيل` / `Details` (Outline) |
| `د. فهد العنزي` / `Dr. Fahad Al-Anazi` | `باطنية` / `Internal medicine` | `فع` / `FA` | `إجازة مرضية` / `Sick leave` | `4 رجب` / `4 Rajab` | `13 Dec 2026` | `4 مواعيد انتقلت` / `4 bookings moved` (muted) | `موافق عليها` / `Approved` (Success) | `التفاصيل` / `Details` (Outline) |

  - AR button pairs put the primary `وافق` rightmost ✓. EN puts the primary first ✓. The actions column is flex; in AR it is at the far left and in EN at the far right.
  - Date checks: 11 Rajab = Sun 20 Dec ✓, 13 Rajab = Tue 22 Dec ✓, 25 Rajab = Sun 3 Jan 2027 ✓, 18–22 Rajab = Sun 27 – Thu 31 Dec ✓, 4 Rajab = Sun 13 Dec (today) ✓.
  - **INCONSISTENT (AR initials pattern):** `نو` and `من` are the first two letters of the first name, `ري` also comes from the first name, but `فع` is first-name + last-name (ف + ع). EN consistently uses first+last initials (NA, MQ, RS, FA).
  - The Gregorian line sometimes uses an IBM Plex Arabic style and sometimes Inter (EN/Caption) inside the AR frame; only the font differs, the copy is the same.
- 768 (AR & EN): the table becomes stacked rows with no column-head row. Each row has three parts:
  - The person block on the start side.
  - A middle stacked block: type badge, then Hijri period, then Gregorian, then the bookings line (Nouf's stays amber).
  - On the end side: the status badge above the row actions (AR `وافق` right of `ارفض`; EN `Approve` then `Decline`; or `التفاصيل` / `Details`).
  - **INCONSISTENT (minor):** the middle block's x position shifts between pending rows and approved rows, because the actions width changes. This happens in both AR and EN at 768.

#### Holidays head
- Text block. Title `العطل الرسمية 1448` / `Public holidays 1448` (Heading 4, 20). Sub `الحجز يتقفل تلقائي في أيام الإغلاق، والمواعيد المتأثرة نبلغ أصحابها` / `Booking closes on closed days; affected patients are told`.
- Button `أضف عطلة` / `Add holiday`: Outline sm with icon `add` (layer `Icon/add`). AR: button at the left, text at the right. EN: text left, button right.
  - **NOTE / duplicate:** at 1440 "Add holiday" appears twice, once in the page actions and once here.

#### Holidays grid: 3 cards (Card composition, p24, gap12, **fixed h209**, equal height, `Spacer` pushes the foot down)
Order is the same in AR (R→L) and EN (L→R): Founding Day, Eid al-Fitr, Eid al-Adha.

| Name AR / EN | Icon | Hijri AR / EN | Gregorian | Badge AR / EN (tone) | Foot text AR / EN | Foot button |
|---|---|---|---|---|---|---|
| `يوم التأسيس` / `Founding Day` | `calendar-1` (20) | `15 رمضان 1448` / `15 Ramadan 1448` | `22 Feb 2027` | `مغلق` / `Closed` (Destructive Soft) | `كل الفروع` / `All branches` | `عدّل` / `Edit` (Outline sm) |
| `عيد الفطر` / `Eid al-Fitr` | `moon` (20) | `من 1 إلى 4 شوال 1448` / `1 to 4 Shawwal 1448` | `9–12 Mar 2027` | `مغلق · الطوارئ شغالة` / `Closed · ER open` (Destructive Soft) | `كل الفروع` / `All branches` | `عدّل` / `Edit` |
| `عيد الأضحى` / `Eid al-Adha` | `moon` (20) | `من 9 إلى 13 ذو الحجة 1448` / `9 to 13 Dhu al-Hijjah 1448` | `15–19 May 2027` | `ساعات مختصرة` / `Short hours` (Warning Soft) | `كل الفروع` / `All branches` | `عدّل` / `Edit` |

- Card top: name and icon on one side, badge on the other. AR has the name at the right and the badge at the left; EN mirrors this.
- Card foot: AR has the button at the left and the text at the right; EN has the text left and the button right.
- Date checks: Hijri/Gregorian pairs are plausible for Umm al-Qura (1 Ramadan ≈ 8 Feb 2027, 1 Shawwal ≈ 9 Mar, 1 Dhu al-Hijjah ≈ 7 May), but they were not verified against the official table (**UNSURE ±1 day**). Weekdays: 22 Feb 2027 is a Monday; 9–12 Mar are Tue–Fri; 15–19 May are Sat–Wed.
- The "Next holiday = 15 Ramadan · Founding Day" stat matches the first card ✓.
- 768: one card per row, full width, in the same order.

#### Prototype (AR 1440; 768 mirrors it with 768 targets)
| Element | Action |
|---|---|
| Page action Secondary `أضف عطلة` | Open overlay **Add holiday 2013:4486** |
| Page action Primary `أضف إجازة` | Open overlay **Add leave 2015:4997** |
| Tab `أيام العمل` | Navigate 2005:55 (768: 2005:2939) |
| Tab `جداول الطاقم` | Navigate 2007:1075 (768: 2007:1868) |
| Tab `قواعد المواعيد` | Navigate 2008:2507 (768: 2008:3279) |
| `وافق` (Nouf, Mona) | Open overlay **Review leave 2013:4213** |
| `ارفض` (Nouf, Mona) | Open overlay **Decline leave 2013:4382** |
| `التفاصيل` Rim | Navigate Doctor schedule 2012:2994 (768: 2012:3661) |
| `التفاصيل` Fahad | Navigate **2012:2994, which is Dr. Rim's page**. **INCONSISTENT:** Fahad's Details opens Rim's detail page; no Fahad page exists |
| Holidays head `أضف عطلة` | Open overlay Add holiday 2013:4486 |
| 3 × `عدّل` | Open overlay Add holiday 2013:4486 (the same sheet is reused for edit) |
| 768 round `+` | Open overlay Add leave 2015:4997 |
| 768 Breadcrumb / sidebar "Schedule & availability" | Navigate 2005:2939 |
| 768 Language Switch | EN 768 2016:12852 |

- The Select `كل الحالات` has no prototype link.

#### Header (768)
- AR crumb: `الرئيسية` › `الجدول والتوفر`
- EN crumb: `Home` › `Schedule & availability`
- The tab name is not part of the crumb.

---

### 2.5 Schedule › Doctor schedule (Dr. Rim detail page)

Frames: AR 1440 `2012:2994` (Content `2012:3243`, Header `2012:3208`) · AR 768 `2012:3661` (Header `2012:3835`) · EN 1440 `2016:13652` (Content `2016:13655`, Header `2016:13654`) · EN 768 `2016:14458` (Header `2016:14460`)

#### Header crumbs (Portal Header → Breadcrumb)
- AR (R→L): `الرئيسية` › `الجدول والتوفر` › **`د. ريم الشهري`** (current page, Label sm foreground; the links are Body sm muted)
- EN (L→R): `Home` › `Schedule & availability` › **`Dr. Rim Al-Shehri`**
- The rest of the header is shared:
  - AR: `تستقبل حجوزات` pill + Switch On, Search placeholder `دوّر على مريض، حجز أو فاتورة` + ⌘K, Language Switch `English`, bell with unread dot, account `سع`.
  - EN: `Accepting bookings`, `Search patients or bookings`, `العربية`, account `SA`.
  - **INCONSISTENT:** the AR search placeholder mentions invoices ("أو فاتورة") but the EN one does not.
- 768: the Search field is hidden in both languages. The AR crumbs fit.
  - **INCONSISTENT (EN 768):** the 3-level crumb plus the pill push the header past 704px. The Language Switch is clipped and the bell and account avatar are off-frame.

#### Tabs row / page actions
- There is **no Tabs component** on this detail page; the row holds only the page actions. AR puts them at the left; EN puts them at the right (justify-end).

| Order | AR | EN | Variant | Icon |
|---|---|---|---|---|
| secondary | `أضف إجازة` | `Add leave` | Outline (default h36) | same asset as Leave page "Add holiday" → likely `calendar-1` (**UNSURE**) |
| primary | `عدّل الدوام` | `Edit shifts` | Default (h36) | `edit-2` (EN layer named `Icon/edit-2`) |

  - AR has the primary rightmost ✓.
  - **INCONSISTENT:** on the Leave page, "Add leave" uses the `add` icon and is the primary button. Here it uses the holiday/calendar icon and is the secondary button.
- 768: only a **round primary icon button with `edit-2`**, which opens Add shift sheet. **Add leave is dropped at 768.**

#### Stat row: 4 × Stat Card, equal height
Order is the same in AR (R→L) and EN (L→R).

| # | Label AR / EN | Value | Sub-line AR / EN | Icon |
|---|---|---|---|---|
| 1 | `ساعات هالأسبوع` / `Hours this week` | `40` | `5 أيام دوام` / `5 working days` | `clock` |
| 2 | `مواعيد محجوزة` / `Booked` | `52` | `من 160 موعد متاح` / `of 160 open slots` | `calendar-tick` |
| 3 | `نسبة الامتلاء` / `Fill rate` | `33%` | `أعلى يوم: الأحد` / `Busiest: Sunday` | `chart` |
| 4 | `إجازتها الجاية` / `Next leave` | `18 رجب` / `18 Rajab` | `5 أيام · موافق عليها` / `5 days · approved` | `calendar-1` |

- Checks:
  - 5 days × 8h (8:00–4:00) = 40 ✓
  - 5 × 32 slots of 15 min = 160 ✓
  - 12+11+10+9+10 = 52 ✓
  - 52/160 = 32.5% → 33% ✓
  - Sunday (12) is the highest day ✓
  - 18–22 Rajab = 5 days ✓
- 768: 2×2 grid. AR row 1 (R→L) is Hours, Booked; row 2 is Fill rate, Next leave. EN uses the same order L→R.

#### Body layout (1440)
- Side column w340 holds the Profile card, then the Leave card. The main column is flex and holds Weekly shifts, then Today slots.
- AR: side column on the **left**, main on the right. EN: main on the left, side column on the **right**. In both, the side column sits at the end side.
- The side and main columns are **not equal height**; they stack independently.
- 768 single column order: Stats → Profile card → Weekly shifts → Today slots → Leave card (the Leave card moves to the bottom).

#### Profile card (Card p24, gap16; the rows are a "Money row" composition: label muted / value Label sm)
- Person: Avatar `ري` / `RS`, name `د. ريم الشهري` / `Dr. Rim Al-Shehri`, role `استشارية جلدية` / `Consultant dermatologist`.

| Label AR / EN | Value AR / EN |
|---|---|
| `العيادة` / `Clinic` | `الجلدية والتجميل` / `Dermatology & cosmetics` |
| `الفروع` / `Branches` | `العزيزية · الملز (الخميس)` / `Aziziyah · Malaz (Thu)` |
| `مدة الموعد` / `Slot length` | `15 دقيقة` / `15 min` |
| `القنوات` / `Channels` | `نبضي · أونلاين · بدون موعد` / `Nabdi · Online · Walk-in` |

- Note: the Leave page lists her department as `جلدية` / `Dermatology`; here the clinic is "Dermatology & cosmetics". This is consistent enough.

#### Leave card (Card p24, gap12)
- Title `الإجازات` / `Leave` (Title 18).
- Items use a `muted` tile, radius-lg, px12 py10:

| Type AR / EN | Dates AR / EN | Badge AR / EN (tone) |
|---|---|---|
| `إجازة سنوية` / `Annual leave` | `من 18 إلى 22 رجب` / `18 to 22 Rajab` | `موافق عليها` / `Approved` (Success Soft) |
| `إجازة مرضية` / `Sick leave` | `2 جمادى الآخرة` / `2 Jumada II` | `انتهت` / `Ended` (Secondary Soft) |

- Info note (DS **Alert**, info tone: `info-soft` bg, **solid `info` #2563eb border**, radius-xl, icon `info-circle` at the start):
  - AR `9 مواعيد انتقلت لد. نوف الدوسري، والمرضى وصلهم إشعار.`
  - EN `9 bookings moved to Dr. Nouf Al-Dosari; patients were notified.`
- **INCONSISTENT (data logic):** a dermatology doctor's bookings were moved to Dr. Nouf, who is listed as `أطفال` / Pediatrics on the Leave page.
- The "9" matches the Leave page row "9 bookings moved" ✓.
- The sick leave on 2 Jumada II 1448 has no Gregorian date shown (it falls around mid-Nov 2026).

#### Weekly shifts card (Card, rows with border-t)
- Head: `دوامها الأسبوعي` / `Weekly shifts` (Title 18), with range `من 4 إلى 10 رجب` / `4 to 10 Rajab` (caption). That range is Sun 13 – Sat 19 Dec ✓.
- Rows Sun–Thu are clickable (`button`). The day column is w90. Each row has a Badge Secondary Soft with the count.
- In AR the order R→L is day, hours, badge (badge at the far left). EN is day, hours, badge with the badge at the far right.

| Day AR / EN | Hours AR / EN | Badge AR / EN |
|---|---|---|
| `الأحد` / `Sunday` | `8:00 ص إلى 4:00 م` / `8:00 AM to 4:00 PM` | `12 موعد` / `12 bookings` |
| `الاثنين` / `Monday` | same | `11 موعد` / `11 bookings` |
| `الثلاثاء` / `Tuesday` | same | `10 موعد` / `10 bookings` |
| `الأربعاء` / `Wednesday` | same | `9 موعد` / `9 bookings` |
| `الخميس` / `Thursday` | same | `10 موعد` / `10 bookings` |
| `الجمعة` / `Friday` (muted row) | `الفرع مغلق` / `Branch closed` | `—` |
| `السبت` / `Saturday` (muted row) | `راحة` / `Day off` | `—` |

- Fri/Sat rows have a `muted` bg and muted text and are not clickable.
- Profile says "Malaz (Thu)" but the weekly rows do not show which branch each day is at (**NOTE**).

#### Today slots card (Card p24)
- Head: `مواعيد اليوم · الأحد 4 رجب` / `Today · Sun 4 Rajab` (Title 18), with button `افتح يومها` / `Open her day` (Outline sm, no icon).
- Slots are 12 × DS **Time Slot**, in 2 rows of 6, flex-1 each. Times use Latin digits with `ص`/`م` in AR.
  - **INCONSISTENT with DS:** the instances are overridden to **h26**, but the DS spec is 100×40.
  - **INCONSISTENT with DS:** the Booked state shows no strikethrough, but the DS description says Booked = muted + strikethrough.

| Time AR / EN | State |
|---|---|
| `8:00 ص` / `8:00 AM` | Booked |
| `8:15 ص` / `8:15 AM` | Booked |
| `8:30 ص` / `8:30 AM` | Available |
| `8:45 ص` / `8:45 AM` | Booked |
| `9:00 ص` / `9:00 AM` | Booked |
| `9:15 ص` / `9:15 AM` | Booked |
| `9:30 ص` / `9:30 AM` | Available |
| `9:45 ص` / `9:45 AM` | Booked |
| `10:00 ص` / `10:00 AM` | Available |
| `10:15 ص` / `10:15 AM` | Booked |
| `10:30 ص` / `10:30 AM` | Available |
| `10:45 ص` / `10:45 AM` | Available |

- Row 1 is 8:00–9:15 and row 2 is 9:30–10:45. AR runs R→L starting with 8:00 at the far right; EN runs L→R.
- Legend: `7 محجوزة · 5 فاضية لين 11:00 ص` / `7 booked · 5 open until 11:00 AM`. The count is 7 Booked and 5 Available ✓.
- No "Selected" state is shown.
- **NOTE:** the grid shows only 8:00–10:45 although the shift runs to 4:00 PM, and Sunday's weekly badge says 12 bookings vs 7 shown. This is plausible (5 more after 11:00) but not shown.
- 768: 4 per row, 3 rows (8:00–8:45 / 9:00–9:45 / 10:00–10:45). The states are the same as 1440 ✓.

#### Prototype (AR 1440)
| Element | Action |
|---|---|
| Secondary `أضف إجازة` | Open overlay **Add leave 2015:4997** (prefill for Rim **UNSURE**) |
| Primary `عدّل الدوام` | Open overlay **Add shift sheet 2013:3881** |
| Day rows Sun–Thu | Open overlay Add shift sheet 2013:3881 |
| Breadcrumb (whole component) | Navigate 2005:55 (Working days). **NOTE:** it is one link for the whole crumb, so there is no separate Home target |
| Sidebar "Schedule & availability" | Navigate 2005:55 |
| Language Switch | EN 2016:13652 |
| `افتح يومها` / `Open her day` | **No link (not wired)** |
| Time slots, Leave card items | No link |

- 768 (2012:3661): the round edit button and the day rows open 2013:3881. Breadcrumb and sidebar go to 2005:2939. Language goes to 2016:14458.

---

#### Data seen (Leave & Doctor)

**Staff**

| AR | EN | Role/Dept AR / EN | Avatar AR / EN |
|---|---|---|---|
| د. نوف الدوسري | Dr. Nouf Al-Dosari | أطفال / Pediatrics | نو / NA |
| منى القحطاني | Mona Al-Qahtani | تمريض / Nursing | من / MQ |
| د. ريم الشهري | Dr. Rim Al-Shehri | جلدية / Dermatology; profile: استشارية جلدية / Consultant dermatologist | ري / RS |
| د. فهد العنزي | Dr. Fahad Al-Anazi | باطنية / Internal medicine | فع / FA |
| (header account) | — | — | سع / SA |

**Leave requests**

| Staff | Type | Hijri | Gregorian | Status | Bookings | Requested-by / covering |
|---|---|---|---|---|---|---|
| Nouf | Annual / إجازة سنوية | 11–13 Rajab 1448 | 20–22 Dec 2026 (Sun–Tue) | Pending / بانتظار الموافقة | 6 affected | not shown |
| Mona | Emergency / إجازة اضطرارية | 25 Rajab | 3 Jan 2027 (Sun) | Pending | none | not shown |
| Rim | Annual | 18–22 Rajab | 27–31 Dec 2026 (Sun–Thu) | Approved / موافق عليها | 9 moved | covering: Dr. Nouf Al-Dosari (from the Doctor page note) |
| Fahad | Sick / إجازة مرضية | 4 Rajab | 13 Dec 2026 (Sun, today) | Approved | 4 moved | not shown |
| Rim (history) | Sick | 2 Jumada II 1448 | not shown | Ended / انتهت | — | — |

- Stats: Waiting 2 (reply before 11 Rajab) · Leave this month 4 (3 doctors + 1 nurse) · Bookings affected 6 · Next holiday 15 Ramadan (Founding Day).

**Holidays 1448** (all branches / كل الفروع)

| Holiday | Hijri | Gregorian | Status |
|---|---|---|---|
| Founding Day / يوم التأسيس | 15 Ramadan 1448 | 22 Feb 2027 | Closed / مغلق |
| Eid al-Fitr / عيد الفطر | 1–4 Shawwal 1448 | 9–12 Mar 2027 | Closed · ER open / مغلق · الطوارئ شغالة |
| Eid al-Adha / عيد الأضحى | 9–13 Dhu al-Hijjah 1448 | 15–19 May 2027 | Short hours / ساعات مختصرة |

**Dr. Rim profile**
- Clinic: Dermatology & cosmetics / الجلدية والتجميل
- Branches: Aziziyah · Malaz (Thu) / العزيزية · الملز (الخميس)
- Slot length: 15 min
- Channels: Nabdi · Online · Walk-in / نبضي · أونلاين · بدون موعد

**Dr. Rim shifts** (week 4–10 Rajab = 13–19 Dec 2026)
- Sun–Thu 8:00 AM–4:00 PM, with bookings Sun 12, Mon 11, Tue 10, Wed 9, Thu 10.
- Fri: Branch closed. Sat: Day off.

**Dr. Rim stats**
- Hours 40 (5 working days)
- Booked 52 of 160
- Fill 33% (busiest Sunday)
- Next leave 18 Rajab (5 days, approved)

**Today's slots** (Sun 4 Rajab)
- Booked: 8:00, 8:15, 8:45, 9:00, 9:15, 9:45, 10:15
- Available: 8:30, 9:30, 10:00, 10:30, 10:45
- Total: 7 booked, 5 open until 11:00 AM

**Affected bookings:** no booking-level list is shown anywhere on these screens; there are only counts (6 affected for Nouf; 9 moved for Rim → Nouf; 4 moved for Fahad).

**State copy (AR only):**
- Empty: ما فيه دوامات هالأسبوع
- Error: ما قدرنا نجيب ساعات العمل
- Buttons: أضف دوام · انسخ الأسبوع اللي قبل · احفظ التغييرات · جرّب مرة ثانية · كلّم الدعم



Read-only extraction, 2026-12-14. Content nodes read with get_design_context; 768 frames by screenshot; prototype via get_interaction_context on AR 1440 frames.
Shell (sidebar/header) not repeated. Header crumb on every Services page: AR «الرئيسية › الخدمات والأسعار» / EN «Home › Services & prices» (Service detail adds a 3rd crumb, see 2.4).

Shared DS facts (from component descriptions in file):
- Tabs = **Tabs / Segmented** (glass track `#ffffff8c`, active trigger white `#ffffffeb` + primary label). AR: first tab on the right. 3 tabs: My services · Pending review · Change log.
- Page actions sit on the tabs row (compact page top, no title block). AR: actions on the LEFT, tabs on the RIGHT; EN mirrored. Button gap 8.
- Stat Card: label + icon tile (primary-soft 36, icon 18) + value (Heading 2, 30) + muted caption sub-line. 4 per row, equal height (`self-stretch`), gap 16, padding 20, radius xl 14.
- Table = Card (radius 14, border, shadow-sm) with muted head row (py 10, px 20, gap 12) and rows (py 12, px 20, border-t).
- Badge = Soft style. Tones: Success / Warning / Info / Destructive / Secondary (muted + border).
- Switch size sm (28×16); RTL instance mirrored (On thumb left). Disabled state = off + greyed.
- Row ⋯ = **Icon Button** Outline, size icon-sm 32, Iconsax `more`.
- Pagination: Prev/Next = Outline buttons h32 (`arrow-left-2` / `arrow-right-2`), pages 36×36, active = primary-soft fill + primary border.
- Alert (Info tone): info-soft bg + info border, radius 14, px16 py12, Iconsax `info-circle` 16, Label sm text info-soft-foreground.
- Fonts: AR IBM Plex Sans Arabic; EN Inter. Digits Latin in both.

---

### 2.6 Services › My services

**ids** — AR 1440 frame `2017:54`, Content `2017:507` · AR 768 `2017:1282` · EN 1440 `2023:3872`, Content `2023:3875` · EN 768 `2023:5281`.

#### Tabs row (`2017:699`)
| Slot | AR | EN | DS / variant | Icon |
|---|---|---|---|---|
| Tabs (AR right / EN left) | «خدماتي» (active) · «بانتظار المراجعة» · «سجل التغييرات» | My services (active) · Pending review · Change log | Tabs Segmented | — |
| Page action 1 (AR leftmost of pair, EN left) | «صدّر القائمة» | Export list | Button **Outline** (white card, border-input, shadow-xs) default h36 px16 — layer named "Secondary" | `export` (icon start) |
| Page action 2 (primary; AR right of the pair, EN right) | «أضف خدمة» | Add service | Button **Default/primary** h36 | `add` (icon start) |

AR order in "Page actions" frame (visual L→R): [صدّر القائمة] [أضف خدمة] — primary is rightmost of the pair ✔ (RTL rule). EN L→R: [Export list] [Add service].

#### Stat cards (4, equal height) — `2017:807`
Visual order AR right→left = EN left→right:
| # | Label AR | Label EN | Value | Sub-line AR | Sub-line EN | Icon | Clickable |
|---|---|---|---|---|---|---|---|
| 1 | كل الخدمات | All services | 32 | في 6 فئات | Across 6 categories | `category` | no |
| 2 | ظاهرة للمرضى | Visible to patients | 27 | 5 مخفية | 5 hidden | `eye` | no |
| 3 | بانتظار مراجعة نبضي | Waiting for Nabdi | 2 | نرد خلال يومين عمل | Reply within 2 working days | `timer-1` | yes → Pending review |
| 4 | مرفوضة | Declined | 1 | عدّلها وأرسلها من جديد | Edit and resend | `close-circle` | yes → Pending review |
DS: Stat Card (no delta badge; sub-line = plain caption). Icon tiles all primary-soft.

#### Filter bar (`2017:838`, gap 12)
AR right→left: Search Input (flex-1) «دوّر على خدمة» · Select w200 «كل الفئات» · Select w200 «بالعيادة وبالبيت».
EN left→right: Search Input «Search services» · Select «All categories» · Select «Clinic and home».
DS: Input default (placeholder state, no search icon shown) + Select default Filled ×2. Not wired in prototype.

#### Table (`2017:839`)
Columns (EN order L→R; AR mirrored) with widths: Service (flex-1) · Visit type 130 · Duration 110 · Price incl. VAT 130 · Status 170 · Visible 64 · actions 52 (no header text).
Head AR: «الخدمة» · «نوع الزيارة» · «المدة» · «السعر شامل الضريبة» · «الحالة» · «ظاهرة» · (blank).
Head EN: Service · Visit type · Duration · Price incl. VAT · Status · Visible · (blank).

Rows (service name = Label sm, category = caption muted; whole service cell is a link):
| # | Service AR / category AR | Service EN / category EN | Visit type badge (AR/EN, tone) | Duration AR / EN | Price AR / EN | Status badge (AR/EN, tone) | Visible switch | ⋯ |
|---|---|---|---|---|---|---|---|---|
| 1 | كشف جلدية / كشف واستشارة | Dermatology consultation / Consultation | بالعيادة / At clinic (Secondary) | 15 دقيقة / 15 min | ‎250.00 ر.س / SAR 250.00 | معتمدة / Live (Success) | On | yes |
| 2 | كشف أطفال / كشف واستشارة | Pediatrics consultation / Consultation | بالعيادة / At clinic (Secondary) | 20 دقيقة / 20 min | ‎200.00 ر.س / SAR 200.00 | معتمدة / Live (Success) | On | yes |
| 3 | تنظيف أسنان / أسنان | Teeth cleaning / Dental | بالعيادة / At clinic (Secondary) | 40 دقيقة / 40 min | ‎350.00 ر.س / SAR 350.00 | تعديل سعر بالمراجعة / Price in review (Warning) | On | yes |
| 4 | رنين مغناطيسي للركبة / أشعة | Knee MRI / Imaging | بالعيادة / At clinic (Secondary) | 45 دقيقة / 45 min | ‎850.00 ر.س / SAR 850.00 | معتمدة / Live (Success) | On | yes |
| 5 | تحليل صورة دم كاملة / مختبر | Complete blood count (CBC) / Lab | بالعيادة / At clinic (Secondary) | 10 دقائق / 10 min | ‎60.00 ر.س / SAR 60.00 | معتمدة / Live (Success) | On | yes |
| 6 | جلسة علاج طبيعي / علاج طبيعي | Physiotherapy session / Physiotherapy | بالعيادة / At clinic (Secondary) | 45 دقيقة / 45 min | ‎180.00 ر.س / SAR 180.00 | معتمدة / Live (Success) | **Off** (default, enabled) | yes |
| 7 | زيارة تمريض منزلية / رعاية منزلية | Home nursing visit / Home care | زيارة منزلية / Home visit (Info) | 60 دقيقة / 60 min | ‎300.00 ر.س / SAR 300.00 | معتمدة / Live (Success) | On | yes |
| 8 | محلول وريدي بالبيت / رعاية منزلية | IV drip at home / Home care | زيارة منزلية / Home visit (Info) | 45 دقيقة / 45 min | ‎220.00 ر.س / SAR 220.00 | بانتظار المراجعة / Pending review (Warning) | **Off, Disabled** | yes |
| 9 | فلورايد للأطفال / أسنان | Fluoride for children / Dental | بالعيادة / At clinic (Secondary) | 20 دقيقة / 20 min | ‎120.00 ر.س / SAR 120.00 | مرفوضة / Declined (Destructive) | **Off, Disabled** | yes |

AR price strings start with an LRM (U+200E) then "250.00 ر.س" — renders as «ر.س 250.00» visually. EN = "SAR 250.00".
Note status copy differs by language: AR «معتمدة» (= approved) vs EN "Live".

Table foot (justify-between): AR right «يعرض 9 من 32 خدمة», left Pagination; EN left "Showing 9 of 32 services", right Pagination.
Pagination AR (visual L→R): [التالي ›] 10 … 3 **2** 1 [‹ السابق]; EN: [› Previous] 1 **2** 3 … 10 [Next ›]. Active page = 2.

#### Rules note (Alert, Info) — `2017:1268`
- AR: «تعديل السعر لين 15% يطبّق على طول، وأكثر من كذا يروح لمراجعة نبضي. المواعيد المحجوزة تبقى بسعرها.»
- EN: "Price changes up to 15% go live at once; bigger changes go to Nabdi review. Booked appointments keep their price."
Title only (no description line), icon `info-circle`.

#### Layout notes
- Content padding 32, vertical gap 24. Stats row gap 16, 4 equal columns, equal height.
- Table column widths fixed as above; service column flexes.

#### 768 differences (AR `2017:1282`, EN `2023:5281`)
- Header crumb visible: AR «الرئيسية › الخدمات والأسعار»; EN "Home › Services & prices"; Accepting-bookings pill + language + bell + avatar (shell).
- Page actions: **Export list dropped**; «أضف خدمة» becomes a round primary **Icon Button** (`add`) at the opposite end of the tabs row (AR left, EN right). No label.
- Stats: 2×2 grid (row 1: All services, Visible; row 2: Waiting, Declined).
- Filters: same three controls in one row; EN third Select truncates to "Clinic and ho…".
- Table: **Visit type and Duration columns removed**; duration moves into the sub-line: "category · duration" (AR «كشف واستشارة · 15 دقيقة», EN "Consultation · 15 min", etc.). Columns: Service · Price incl. VAT · Status · Visible · ⋯. Visit-type badge is not shown anywhere at 768.
- Pagination stays full (Prev, 1, 2, 3, …, 10, Next) — not the Compact variant.
- Alert wraps to 2 lines.

#### Prototype (AR 1440 `2017:54`)
| Control | Opens |
|---|---|
| Language switch (header) | Navigate → EN 1440 `2023:3872` |
| «أضف خدمة» primary | Open overlay **Add service sheet** `2021:3127` |
| Tab «بانتظار المراجعة» | Navigate → Pending review `2018:1187` |
| Tab «سجل التغييرات» | Navigate → Change log `2019:1748` |
| Stat «بانتظار مراجعة نبضي» | Navigate → Pending review `2018:1187` |
| Stat «مرفوضة» | Navigate → Pending review `2018:1187` |
| Every service cell (rows 1–9) | Navigate → Service detail `2020:2285` (all rows go to the Dermatology detail) |
| Every row ⋯ (rows 1–9) | Open overlay **Row menu** `2021:4257` |
| Visible switch rows 1–7 (incl. row 6 which is Off) | Open overlay **Hide alert** `2021:3859` |
| Visible switch rows 8–9 (disabled) | none |
| «صدّر القائمة», filters, search, pagination | not wired |

#### Flags
- **INCONSISTENT** — Pagination: footer says "Showing 9 of 32" (9 per page → 4 pages) but pager shows pages 1, 2, 3, …, 10 with **page 2 active** while the rows look like the first page. Suggest: page 1 active, pages 1–4.
- **INCONSISTENT** — Pagination chevrons: DS says arrows point outward. EN "Previous" uses a right-pointing chevron (same asset as AR) → points inward/wrong; AR «السابق» chevron points left (inward) and «التالي» points right (inward). Fix in code: Previous = chevron toward start edge, Next = toward end edge in each direction.
- **UNSURE** — Row 6 (Physiotherapy) Visible switch is Off yet tapping it opens the **Hide** alert; turning ON should need no confirm (or a "Show" confirm). Code: only confirm when hiding.
- **CHECK OK** — stats vs rows: 2 waiting = row 3 (price in review) + row 8 (pending new service) ✔; 1 declined = row 9 ✔; 27 visible + 5 hidden = 32 ✔. Rows shown have 3 hidden (rows 6, 8, 9); fine since only 9 of 32 shown. Categories shown: Consultation, Dental, Imaging, Lab, Physiotherapy, Home care = 6 ✔ ("في 6 فئات").
- **NOTE** — Status copy differs: AR «معتمدة» ("approved") vs EN "Live"; AR «تعديل سعر بالمراجعة» vs EN "Price in review". Same meaning, keep per language.
- **NOTE** — 768 drops the Visit-type badge entirely (home-visit services lose their marker). UNSURE if intended.

---

### 2.7 Services › Pending review

**ids** — AR 1440 frame `2018:1187`, Content `2018:1436` · AR 768 `2018:1835` · EN 1440 `2023:6249`, Content `2023:6252` · EN 768 `2023:7044`.

#### Tabs row (`2018:1621`)
- Tabs: active = «بانتظار المراجعة» / "Pending review".
- Page actions: **only** «أضف خدمة» / "Add service" — Button Default (primary) h36, icon `add` start. (No Export on this tab.)

#### Review note (Alert, Info, `2018:1622`)
- AR: «الخدمات الجديدة وتعديلات السعر فوق 15% يراجعها نبضي خلال يومين عمل. نبلغك بالإشعارات.»
- EN: "New services and price changes above 15% are reviewed by Nabdi within 2 working days. We notify you."
Icon `info-circle`.

#### Review cards (`2018:1832`) — 3 equal cards in one row, gap 16, each **h 503 fixed**, padding 24, gap 14, radius 14, shadow-sm; spacer pushes actions to the bottom (equal-height rule ✔).
Order: AR right→left = EN left→right: **IV → Teeth cleaning → Fluoride**.

Card anatomy (custom composition on Card): Card top (title AR/Title 18 SemiBold + type Badge Soft, justify-between) · caption "sent by · date" · **Change box** (muted bg, radius lg 10, p12, rows label muted / value Label sm, justify-between) · optional Alert · **Timeline** (rows: 10px dot + step label (Label sm) + caption) · spacer · **Card actions** (Buttons size sm 32, gap 8, end-aligned).

**Card 1 — IV drip at home (new service)**
| Block | AR | EN |
|---|---|---|
| Title | محلول وريدي بالبيت | IV drip at home |
| Type badge (Info) | خدمة جديدة | New service |
| Caption | أرسلتها سارة العتيبي · 2 رجب 1448 | Sent by Sarah Al-Otaibi · 2 Rajab 1448 |
| Change box rows | الفئة — رعاية منزلية · نوع الزيارة — زيارة منزلية · المدة — 45 دقيقة · السعر شامل الضريبة — ‎220.00 ر.س | Category — Home care · Visit type — Home visit · Duration — 45 min · Price incl. VAT — SAR 220.00 |
| Timeline 1 (dot success) | أرسلتها / 2 رجب · 11:20 ص | Sent / 2 Rajab · 11:20 AM |
| Timeline 2 (dot warning) | نبضي يراجعها / نرد قبل 6 رجب | Nabdi reviewing / Reply by 6 Rajab |
| Timeline 3 (dot border/grey, muted text) | تطلع للمرضى / بعد الموافقة | Goes live / After approval |
| Actions | «اسحب الطلب» Outline sm · «عدّل الطلب» Outline sm (AR visual L→R: اسحب · عدّل) | Withdraw (Outline sm) · Edit request (Outline sm) |

**Card 2 — Teeth cleaning (price change)**
| Block | AR | EN |
|---|---|---|
| Title | تنظيف أسنان | Teeth cleaning |
| Type badge (Warning) | تعديل سعر | Price change |
| Caption | أرسله عبدالله الحربي · 3 رجب 1448 | Sent by Abdullah Al-Harbi · 3 Rajab 1448 |
| Price change line | old «‎350.00 ر.س» (muted, line-through) → arrow → new «‎450.00 ر.س» (Label 16) + Badge Warning «+28.6%» | SAR 350.00 (struck) → SAR 450.00 + Badge "+28.6%" |
| Row | المسموح بدون مراجعة — لين 15% | Allowed without review — Up to 15% |
| Row | السبب — تغيّر سعر المواد | Reason — Supply costs went up |
| Row | المواعيد المحجوزة — 14 موعد تبقى بـ 350 | Booked appointments — 14 stay at 350 |
| Timeline 1 (success) | أرسله / 3 رجب · 9:05 ص | Sent / 3 Rajab · 9:05 AM |
| Timeline 2 (warning) | نبضي يراجعه / نرد قبل 7 رجب | Nabdi reviewing / Reply by 7 Rajab |
| Timeline 3 (grey) | يطبّق السعر الجديد / للحجوزات الجديدة بس | New price applies / New bookings only |
| Actions | «اسحب الطلب» Outline sm · «عدّل الطلب» Outline sm | Withdraw · Edit request (both Outline sm) |
Arrow icon: AR `arrow-left` (Iconsax), EN `arrow-right` — direction-aware ✔.

**Card 3 — Fluoride for children (declined)**
| Block | AR | EN |
|---|---|---|
| Title | فلورايد للأطفال | Fluoride for children |
| Type badge (Destructive) | مرفوضة | Declined |
| Caption | أرسلها عبدالله الحربي · 28 جمادى الآخرة | Sent by Abdullah Al-Harbi · 28 Jumada II |
| Change box rows | الفئة — أسنان · السعر شامل الضريبة — ‎120.00 ر.س | Category — Dental · Price incl. VAT — SAR 120.00 |
| Decline reason (Alert, **Destructive** tone, icon `info-circle` alias circle-alert) | «نبضي: السعر أعلى من المعتاد بالمنطقة، المعتاد من 80 إلى 100 ر.س.» | "Nabdi: price is above the area norm of SAR 80 to 100." |
| Timeline 1 (success) | أرسلها / 28 جمادى الآخرة | Sent / 28 Jumada II |
| Timeline 2 (success dot) | رفضها نبضي / 1 رجب · 2:40 م | Declined by Nabdi / 1 Rajab · 2:40 PM |
| Actions | «احذفها» Outline sm · «عدّل وأرسل من جديد» **Default (primary)** sm — primary rightmost in AR ✔ | Delete (Outline sm) · Edit and resend (Default sm) — primary right |

#### 768 differences
- Header crumb AR «الرئيسية › الخدمات والأسعار», EN "Home › Services & prices".
- «أضف خدمة» → round primary Icon Button `add` at the other end of the tabs row.
- Cards stack **one per row, full width**, height hugs content (no fixed 503). Change-box and timeline unchanged; actions end-aligned at card bottom.
- Note Alert wraps to 2 lines (EN). Copy identical to 1440.

#### Prototype (AR 1440 `2018:1187`)
| Control | Opens |
|---|---|
| Language switch | → EN `2023:6249` |
| Breadcrumb / "Services & prices" crumb | → My services `2017:54` |
| «أضف خدمة» | Overlay Add service sheet `2021:3127` |
| Tab «خدماتي» | → `2017:54` · Tab «سجل التغييرات» → `2019:1748` |
| IV «عدّل الطلب» (Edit request) | Overlay Add service sheet `2021:3127` |
| IV «اسحب الطلب» (Withdraw) | Overlay Withdraw alert `2021:3917` |
| Teeth cleaning «عدّل الطلب» | Overlay **Add service sheet** `2021:3127` |
| Teeth cleaning «اسحب الطلب» | Overlay Withdraw alert `2021:3917` |
| Fluoride «عدّل وأرسل من جديد» (Resend) | Overlay Add service sheet `2021:3127` |
| Fluoride «احذفها» (Delete) | Overlay Delete alert `2021:3963` |

#### Flags
- **UNSURE** — Teeth cleaning is a *price change* request but "Edit request" opens the **Add service sheet**, not the Edit price overlay (`2021:3553` / over-limit `2021:3675`). Code: open Edit price for price-change requests.
- **UNSURE** — "Declined by Nabdi" timeline dot is **success green**; a destructive dot would match the badge/alert. Code suggestion: destructive dot.
- **INCONSISTENT (minor)** — Fluoride dates have no year and no time on "Sent" («28 جمادى الآخرة» / "28 Jumada II"), while the other cards show year in caption and time in the timeline.
- **UNSURE** — SLA "within 2 working days": IV sent 2 Rajab → reply by 6 Rajab; Teeth cleaning 3 Rajab → 7 Rajab (= +4 calendar days each; works only if a weekend falls between). Fine as data, but code should compute from working days.
- **CHECK OK** — 350 → 450 = +100/350 = **+28.57% → "+28.6%"** ✔, above the 15% limit ✔. Card count: 2 waiting (IV, Teeth cleaning) + 1 declined (Fluoride) matches My services stats 2 / 1 ✔. Prices match My services rows (220, 350, 120) ✔.
- **NOTE** — Fluoride declined at 120 with "area norm 80–100"; My services row 9 still shows 120.00 ✔ consistent.
---

### 2.8 Services › Change log

**ids** — AR 1440 frame `2019:1748`, Content `2019:1997` · AR 768 `2019:2342` · EN 1440 `2023:7693`, Content `2023:7696` · EN 768 `2023:8435`.

#### Tabs row (`2019:2182`)
- Tabs active: «سجل التغييرات» / "Change log".
- Page actions (gap 8): «صدّر السجل» / "Export log" — Button **Outline** default h36, icon `export` start · «أضف خدمة» / "Add service" — Button Default (primary) h36, icon `add`. AR visual L→R: [صدّر السجل][أضف خدمة] (primary rightmost ✔); EN L→R: [Export log][Add service].

#### Filter bar (`2019:2211`)
AR right→left: Input «دوّر على خدمة» (flex-1) · Select w200 «كل التغييرات» · Select w200 «آخر 30 يوم».
EN left→right: Input "Search services" · Select "All changes" · Select "Last 30 days".
(Period select is plain Select, not a Date Range picker.) Not wired.

#### Log table (`2019:2212`) — no footer / no pagination
Columns EN L→R (AR mirrored): When 190 · Service flex-1 · Change 260 · By 170 (muted text) · Result 150 (Badge Soft).
Head AR: «الوقت» · «الخدمة» · «التغيير» · «بواسطة» · «النتيجة». Head EN: When · Service · Change · By · Result.
Each row is a link (`<a>`) — whole row clickable.

| # | When AR / EN | Service AR / EN | Change AR / EN | By AR / EN | Result AR / EN (tone) |
|---|---|---|---|---|---|
| 1 | 4 رجب · 10:12 ص / 4 Rajab · 10:12 AM | كشف جلدية / Dermatology consultation | السعر من 240.00 إلى 250.00 ر.س / Price SAR 240.00 → SAR 250.00 | سارة العتيبي / Sarah Al-Otaibi | طبّق على طول / Applied at once (Success) |
| 2 | 3 رجب · 9:05 ص / 3 Rajab · 9:05 AM | تنظيف أسنان / Teeth cleaning | السعر من 350.00 إلى 450.00 ر.س / Price SAR 350.00 → SAR 450.00 | عبدالله الحربي / Abdullah Al-Harbi | بانتظار نبضي / Waiting for Nabdi (Warning) |
| 3 | 2 رجب · 11:20 ص / 2 Rajab · 11:20 AM | محلول وريدي بالبيت / IV drip at home | خدمة جديدة بسعر 220.00 ر.س / New service at SAR 220.00 | سارة العتيبي / Sarah Al-Otaibi | بانتظار نبضي / Waiting for Nabdi (Warning) |
| 4 | 1 رجب · 2:40 م / 1 Rajab · 2:40 PM | فلورايد للأطفال / Fluoride for children | خدمة جديدة بسعر 120.00 ر.س / New service at SAR 120.00 | عبدالله الحربي / Abdullah Al-Harbi | رفضه نبضي / Declined by Nabdi (Destructive) |
| 5 | 29 جمادى الآخرة · 4:15 م / 29 Jumada II · 4:15 PM | جلسة علاج طبيعي / Physiotherapy session | أخفيت الخدمة عن المرضى / Service hidden from patients | سارة العتيبي / Sarah Al-Otaibi | مخفية / Hidden (Secondary) |
| 6 | 27 جمادى الآخرة · 1:00 م / 27 Jumada II · 1:00 PM | زيارة تمريض منزلية / Home nursing visit | المدة من 45 إلى 60 دقيقة / Duration 45 → 60 min | سارة العتيبي / Sarah Al-Otaibi | طبّق على طول / Applied at once (Success) |
| 7 | 25 جمادى الآخرة · 9:30 ص / 25 Jumada II · 9:30 AM | رنين مغناطيسي للركبة / Knee MRI | السعر من 750.00 إلى 850.00 ر.س / Price SAR 750.00 → SAR 850.00 | عبدالله الحربي / Abdullah Al-Harbi | وافق نبضي / Approved by Nabdi (Success) |

AR change text uses words «من … إلى …»; EN uses "→" arrows.

#### 768 differences
- Header crumb as other tabs; Export dropped; Add → round primary Icon Button `add`.
- Filters same row (3 controls).
- Table **becomes a stacked list** (no header): each item = service (Label) / change (Body) / caption "when · by" («4 رجب · 10:12 ص · سارة العتيبي», "4 Rajab · 10:12 AM · Sarah Al-Otaibi"), Result badge on the end side (AR left, EN right), vertically centred. Rows separated by borders inside one Card.

#### Prototype (AR 1440 `2019:1748`)
| Control | Opens |
|---|---|
| Language switch | → EN `2023:7693` |
| Breadcrumb / Services & prices crumb | → `2017:54` |
| «أضف خدمة» | Overlay Add service sheet `2021:3127` |
| Tab «خدماتي» → `2017:54`; Tab «بانتظار المراجعة» → `2018:1187` | |
| Log rows 1–7 | → Service detail `2020:2285` (every row goes to the Dermatology detail) |
| Export, filters | not wired |

#### Flags
- **INCONSISTENT** — Row 7 Knee MRI 750 → 850 = **+13.3%** (≤ 15%) yet result is «وافق نبضي» / "Approved by Nabdi"; per the 15% rule it should be "Applied at once". Either change the data (e.g. 700 → 850 = +21.4%) or the badge.
- **CHECK OK** — Row 1 Derm 240 → 250 = +4.2% → Applied at once ✔ (matches Service detail recent changes, see 2.4). Row 2 matches pending card (+28.6%) ✔. Row 6 duration 60 matches My services ✔. Row 5 hidden matches Physio switch Off ✔.
- **NOTE** — Row 4 timestamp (1 Rajab 2:40 PM) is the Nabdi decline time, while rows 2–3 show the send time; the Fluoride send (28 Jumada II) has no own row. Code: decide whether the log records events (send + decision) or one row per request.
- **NOTE** — no pagination or "showing x of y" footer on the log (unlike My services). UNSURE if intentional ("Last 30 days" filter limits it).
---

### 2.9 Services › Service detail (Dermatology consultation)

**ids** — AR 1440 frame `2020:2285`, Content `2020:2534`, Header `2020:2499` · AR 768 `2020:2862` (Header `2020:3036`) · EN 1440 `2023:9000`, Content `2023:9003`, Header `2023:9002` · EN 768 `2023:9745` (Header `2023:9747`).

#### Header crumb (Breadcrumb, 3 items, current = Label sm foreground, links muted)
- AR 1440: «الرئيسية › الخدمات والأسعار › كشف جلدية» (current «كشف جلدية»).
- EN 1440: "Home › Services & prices › Dermatology consultation".
- AR 768: full 3 items «الرئيسية › الخدمات والأسعار › كشف جلدية».
- EN 768: **collapsed** "Home › ⋯ › Dermatology consultation".

#### Tabs row (`2039:16803`) — no tabs on this page; Page actions only (AR at left, EN at right)
| Order | AR | EN | DS | Icon |
|---|---|---|---|---|
| 1 | «اخفِ الخدمة» | Hide service | Button **Outline** default h36 (layer "Secondary") | `eye-slash` |
| 2 (primary) | «عدّل الخدمة» | Edit service | Button Default (primary) h36 | `edit-2` |
AR visual L→R: [اخفِ الخدمة][عدّل الخدمة] — primary rightmost ✔.

#### Stat cards (4, equal height). Order AR right→left = EN left→right:
| # | Label AR | Label EN | Value | Sub-line AR | Sub-line EN | Icon / tile tone |
|---|---|---|---|---|---|---|
| 1 | حجوزات هالشهر | Bookings this month | 86 | +12 عن الشهر اللي قبل | +12 vs last month | `calendar-tick` / primary-soft |
| 2 | الدخل هالشهر | Revenue this month | 21,500.00 | ر.س شامل الضريبة | SAR incl. VAT | `wallet-money` / primary-soft |
| 3 | التقييم | Rating | 4.8 | من 64 تقييم | From 64 reviews | `star-1` / **warning-soft** tile |
| 4 | ظاهرة في | Visible on | 3 | نبضي · الموقع · الاستقبال | Nabdi · Website · Front desk | `eye` / primary-soft |
(Delta sub-line is plain caption text, no Badge — Stat Card DS says delta badge; here not used.)

#### Body (`2020:2860`) — two columns, gap 16
- **Side column 360px** (AR left / EN right), stretches full body height: **Pricing card** (custom Card composition ≈ Order Summary).
- **Main column flex-1**: Cards row (2 equal cards, **h 320 fixed**) + History card full width.
  - AR: Details card on the right, Availability card left of it. EN: Details left, Availability right.

**Details card — «تفاصيل الخدمة» / "Service details"** (Card title AR/Title 18; rows label muted / value Label sm, justify-between)
| Label AR | Value AR | Label EN | Value EN |
|---|---|---|---|
| الفئة | كشف واستشارة | Category | Consultation |
| تخصص نبضي | الجلدية | Nabdi specialty | Dermatology |
| نوع الزيارة | بالعيادة | Visit type | At clinic |
| المدة | 15 دقيقة | Duration | 15 min |
| الفروع | العزيزية · الملز | Branches | Aziziyah · Malaz |
Description (Body sm muted): AR «كشف عند استشاري جلدية يشمل الفحص والتشخيص ووصف العلاج. ما يشمل الإجراءات التجميلية.» / EN "A visit with a consultant dermatologist: exam, diagnosis and treatment plan. Cosmetic procedures not included."

**Availability card — «متى تنحجز» / "When it can be booked"**
| Avatar (Initials, primary-soft, 40) | Name AR / EN | Hours AR / EN |
|---|---|---|
| «ري» / RS | د. ريم الشهري / Dr. Rim Al-Shehri | الأحد إلى الخميس · 8:00 ص إلى 4:00 م / Sun to Thu · 8:00 AM to 4:00 PM |
| «سن» / SN | د. سلطان النفيعي / Dr. Sultan Al-Nufaie | السبت · 4:00 م إلى 10:00 م / Sat · 4:00 PM to 10:00 PM |
Channel badges (start-aligned): «احجز عبر نبضي» / "Book through Nabdi" (**Primary Soft**) · «أونلاين» / "Online" (Secondary) · «بدون موعد» / "Walk-in" (Secondary).

**Pricing card — «السعر وكم يوصلك» / "Price and what you earn"**
| Row AR | Amount AR | Row EN | Amount EN | Style |
|---|---|---|---|---|
| السعر قبل الضريبة | ‎217.39 ر.س | Price before VAT | SAR 217.39 | muted label |
| ضريبة القيمة المضافة 15% | ‎32.61 ر.س | VAT 15% | SAR 32.61 | muted label |
| السعر للمريض | ‎250.00 ر.س | Patient pays | SAR 250.00 | label + value Medium, value 16 |
| عمولة نبضي 10% | ‎−25.00‎ ر.س | Nabdi commission 10% | −SAR 25.00 | muted label |
| رسوم الدفع 2.5% | ‎−6.25‎ ر.س | Payment fee 2.5% | −SAR 6.25 | muted label |
| **Net row** (primary-soft bg, radius 10, p12, primary text): يوصلك من كل حجز | ‎218.75 ر.س | You earn per booking | SAR 218.75 | value Title 18 SemiBold |
Spacer, then bottom caption: AR «تقدر تغيّر السعر بدون مراجعة من 212.50 إلى 287.50 ر.س» / EN "You can change the price without review between SAR 212.50 and 287.50".
No divider line between rows (gap 12 only).

**History card — «آخر التغييرات» / "Recent changes"** + head action «السجل كامل» / "Full log" (Button Outline **sm** 32, at the end side).
Items (muted bg boxes, radius 10, px12 py10):
1. AR «السعر من 240.00 إلى 250.00 ر.س» / «4 رجب · سارة العتيبي · طبّق على طول» — EN "Price SAR 240.00 → SAR 250.00" / "4 Rajab · Sarah Al-Otaibi · applied at once"
2. AR «المدة من 20 إلى 15 دقيقة» / «12 جمادى الآخرة · سارة العتيبي» — EN "Duration 20 → 15 min" / "12 Jumada II · Sarah Al-Otaibi"

#### Layout notes
- Stats row equal height ✔. Cards row: Details + Availability fixed h320 (equal ✔). Pricing card stretches to the bottom of History card (equal column height ✔); its range caption pinned to the bottom by a spacer.

#### 768 differences
- Crumb: see above (EN collapsed with ⋯, AR full).
- Page actions: **Hide service dropped**; only a round primary Icon Button `edit-2` (AR left, EN right).
- Stats 2×2 (Bookings, Revenue / Rating, Visible on).
- Single column, order: **Service details → Price and what you earn → When it can be booked → Recent changes** (all full width, heights hug).

#### Prototype (AR 1440 `2020:2285`)
| Control | Opens |
|---|---|
| Language switch | → EN `2023:9000` |
| Breadcrumb / sidebar Services & prices | → My services `2017:54` |
| «اخفِ الخدمة» | Overlay Hide alert `2021:3859` |
| «عدّل الخدمة» | Overlay **Edit price** `2021:3553` |
| «السجل كامل» | → Change log `2019:1748` |

#### Flags
- **CHECK OK** — 250.00 / 1.15 = 217.391 → 217.39; 250.00 − 217.39 = 32.61 ✔. 250.00 − 25.00 − 6.25 = **218.75** ✔. ±15% of 250 = 212.50–287.50 ✔. 86 bookings × 250.00 = 21,500.00 ✔ (revenue = gross incl. VAT).
- **UNSURE** — Commission 10% and payment fee 2.5% are taken on the **VAT-inclusive** 250.00 (not on 217.39), and "You earn" 218.75 still contains the 32.61 VAT the provider must remit. Confirm business rule before coding the calculator.
- **INCONSISTENT** — "Visible on 3: Nabdi · Website · Front desk" vs Availability channel badges "Book through Nabdi · Online · Walk-in". Two different channel vocabularies for the same service.
- **INCONSISTENT** — Recent change "Duration 20 → 15 min" (12 Jumada II, Sarah) is **not** in the Change log tab even though the log filter is "Last 30 days" and the log already lists 25 Jumada II. Either add the row to the log or drop it here.
- **INCONSISTENT** — EN 768 breadcrumb collapses the middle crumb to ⋯ while AR 768 shows all three.
- **NOTE** — "Edit service" opens the Edit **price** overlay (not a full edit sheet). Only price is editable from here in the prototype.
- **NOTE** — Header search placeholder differs by language (shell): AR «دوّر على مريض، حجز أو فاتورة» vs EN "Search patients or bookings" (no "invoice"). Shell, out of scope, reported only.
- **NOTE** — Every row/log/service link in the prototype lands on this Dermatology detail; code should route by service id.
---

#### Services: overlays referenced (see §3)
Add service sheet `2021:3127` · Edit price `2021:3553` · Edit price over limit (review) `2021:3675` · Hide alert `2021:3859` · Withdraw alert `2021:3917` · Delete alert `2021:3963` · Row menu `2021:4257`.
Wiring seen: Add service sheet ← every «أضف خدمة», Empty action, Pending "Edit request" (both cards) and "Edit and resend". Edit price ← Service detail «عدّل الخدمة». Hide alert ← My services Visible switches (rows 1–7) and Service detail «اخفِ الخدمة». Withdraw ← Pending "Withdraw" ×2. Delete ← Pending Fluoride «احذفها». Row menu ← every ⋯. **Edit price over limit `2021:3675` is not reached from any of the 5 screens** (presumably from inside Edit price).

---

#### Services: summary of flags (most important first)
1. INCONSISTENT — My services pagination: "9 of 32" but pages 1…10 with page 2 active.
2. INCONSISTENT — Change log row Knee MRI 750→850 (+13.3%, under 15%) shows "Approved by Nabdi" instead of "Applied at once".
3. INCONSISTENT — Service detail "Duration 20 → 15 min" (12 Jumada II) missing from the Change log ("Last 30 days").
4. INCONSISTENT — "Visible on: Nabdi · Website · Front desk" vs channel badges "Book through Nabdi · Online · Walk-in".
5. INCONSISTENT — Loading skeleton bars overflow cells/card; columns don't mirror the table; stats/filters not skeletoned.
6. INCONSISTENT — Pagination chevrons point inward (EN "Previous" uses a right chevron).
7. INCONSISTENT — EN 768 detail crumb collapsed (⋯), AR 768 full.
8. UNSURE — Commission/fee on VAT-inclusive price; net 218.75 still includes VAT.
9. UNSURE — Price-change "Edit request" opens Add service sheet, not Edit price.
10. UNSURE — Off switch (Physiotherapy) opens Hide alert; "Declined by Nabdi" dot is green.
11. NOTE — 768 drops Visit type column/badge, Export button, Hide service button; Add/Edit become round icon buttons.

---

#### Data seen (Services)

**Services (My services table, 9 of 32)**
| # | AR name | EN name | Category AR / EN | Clinic/branch | Visit type | Duration | Price incl. VAT | Status AR / EN | Visible |
|---|---|---|---|---|---|---|---|---|---|
| 1 | كشف جلدية | Dermatology consultation | كشف واستشارة / Consultation | Aziziyah · Malaz (detail only); Nabdi specialty الجلدية / Dermatology | At clinic | 15 min | 250.00 | معتمدة / Live | On |
| 2 | كشف أطفال | Pediatrics consultation | كشف واستشارة / Consultation | — | At clinic | 20 min | 200.00 | معتمدة / Live | On |
| 3 | تنظيف أسنان | Teeth cleaning | أسنان / Dental | — | At clinic | 40 min | 350.00 | تعديل سعر بالمراجعة / Price in review | On |
| 4 | رنين مغناطيسي للركبة | Knee MRI | أشعة / Imaging | — | At clinic | 45 min | 850.00 | معتمدة / Live | On |
| 5 | تحليل صورة دم كاملة | Complete blood count (CBC) | مختبر / Lab | — | At clinic | 10 min | 60.00 | معتمدة / Live | On |
| 6 | جلسة علاج طبيعي | Physiotherapy session | علاج طبيعي / Physiotherapy | — | At clinic | 45 min | 180.00 | معتمدة / Live | Off |
| 7 | زيارة تمريض منزلية | Home nursing visit | رعاية منزلية / Home care | — | Home visit | 60 min | 300.00 | معتمدة / Live | On |
| 8 | محلول وريدي بالبيت | IV drip at home | رعاية منزلية / Home care | — | Home visit | 45 min | 220.00 | بانتظار المراجعة / Pending review | Off (disabled) |
| 9 | فلورايد للأطفال | Fluoride for children | أسنان / Dental | — | At clinic | 20 min | 120.00 | مرفوضة / Declined | Off (disabled) |
Totals: 32 services · 6 categories · 27 visible · 5 hidden · 2 waiting · 1 declined.

**Pending requests**
| Service | Type | Sent by | Sent | Change | Review | Outcome |
|---|---|---|---|---|---|---|
| IV drip at home | New service | Sarah Al-Otaibi / سارة العتيبي | 2 Rajab 1448 · 11:20 AM | Home care, Home visit, 45 min, SAR 220.00 | Reply by 6 Rajab | Goes live after approval |
| Teeth cleaning | Price change | Abdullah Al-Harbi / عبدالله الحربي | 3 Rajab 1448 · 9:05 AM | 350.00 → 450.00 (+28.6%); reason Supply costs went up / تغيّر سعر المواد; 14 booked stay at 350 | Reply by 7 Rajab | New price for new bookings only |
| Fluoride for children | (new service) Declined | Abdullah Al-Harbi | 28 Jumada II | Dental, SAR 120.00 | Declined 1 Rajab · 2:40 PM | Reason: area norm SAR 80 to 100 |

**Change log (Last 30 days)**
| When | Service | Change | By | Result |
|---|---|---|---|---|
| 4 Rajab · 10:12 AM | Dermatology consultation | Price 240.00 → 250.00 | Sarah Al-Otaibi | Applied at once |
| 3 Rajab · 9:05 AM | Teeth cleaning | Price 350.00 → 450.00 | Abdullah Al-Harbi | Waiting for Nabdi |
| 2 Rajab · 11:20 AM | IV drip at home | New service at 220.00 | Sarah Al-Otaibi | Waiting for Nabdi |
| 1 Rajab · 2:40 PM | Fluoride for children | New service at 120.00 | Abdullah Al-Harbi | Declined by Nabdi |
| 29 Jumada II · 4:15 PM | Physiotherapy session | Service hidden from patients | Sarah Al-Otaibi | Hidden |
| 27 Jumada II · 1:00 PM | Home nursing visit | Duration 45 → 60 min | Sarah Al-Otaibi | Applied at once |
| 25 Jumada II · 9:30 AM | Knee MRI | Price 750.00 → 850.00 | Abdullah Al-Harbi | Approved by Nabdi |

**Service detail — Dermatology consultation**
Bookings this month 86 (+12 vs last month) · Revenue this month 21,500.00 SAR incl. VAT · Rating 4.8 from 64 reviews · Visible on 3 (Nabdi · Website · Front desk).
Details: Consultation · Nabdi specialty Dermatology · At clinic · 15 min · Branches Aziziyah · Malaz (العزيزية · الملز).
Price: before VAT 217.39 · VAT 15% 32.61 · Patient pays 250.00 · Nabdi commission 10% −25.00 · Payment fee 2.5% −6.25 · You earn 218.75 · no-review range 212.50–287.50.
Channels: Book through Nabdi · Online · Walk-in.
Recent changes: Price 240.00 → 250.00 (4 Rajab, Sarah Al-Otaibi, applied at once) · Duration 20 → 15 min (12 Jumada II, Sarah Al-Otaibi).

**People named**
- Doctors: د. ريم الشهري / Dr. Rim Al-Shehri (initials ري / RS) — Sun to Thu 8:00 AM–4:00 PM; د. سلطان النفيعي / Dr. Sultan Al-Nufaie (سن / SN) — Sat 4:00 PM–10:00 PM.
- Staff (senders / editors): سارة العتيبي / Sarah Al-Otaibi; عبدالله الحربي / Abdullah Al-Harbi. Account avatar «سع» / "SA".
- Dates are Hijri only (Jumada II / Rajab 1448); no Gregorian shown anywhere on these screens.

---

## 3. Overlays and toasts


Read-only extraction via `get_design_context` (every node below fetched, AR + EN). No code dumps.

General conventions seen on every overlay:
- Dialog shell: card bg, border `--border`, radius `--radius-xl` (14), padding 24, gap 20, Shadow/lg. Header = title (AR/Title 18 SemiBold · EN/Title 18 SemiBold) + description (Body sm, muted) + Close icon button 32×32 (`nabdi-x`). Close sits at the **left** in AR, **right** in EN.
- Sheet shell: padding 24, gap 24, Shadow/lg, 1px border on the **right** edge in both AR and EN (see 3.1 UNSURE).
- Fields: label (Label sm, 14 Medium) over the control, gap 6. Field groups gap 16.
- Two-up pairs ("Field pair"), gap 12. AR order: «من/يفتح» on the right, «إلى/يقفل» on the left. EN: From/Opens on the left, To/Closes on the right. Both correct.
- Choice rows = DS **Choice Row** (Radio or Checkbox + label, optional description line). Control leads in EN (left) and sits on the right in AR.
- Inline notes = DS **Alert** (soft tone, radius 14, padding 16×12, 16px icon).
- Footer buttons: size default (h-36). Outline = secondary, Default (purple) or Destructive = primary. **AR: [Outline][Primary] at the left edge of the footer, primary on the right of the pair. EN: [Outline][Primary] at the right edge, primary last.** Both follow the rule on every overlay (no footer-order breaks found). Sheet footer buttons are stretched (flex-1, equal width). Dialog footer buttons hug their content. No icons on any footer button.
- Container width: Toast frames render at 360 (their declared width), with 24 px of canvas around them in the screenshot. Overlay widths below use the same rule (screenshot width − 24). Treat them as near-certain, not as read from metadata.

---

### 3.1 Sheet · Add / edit shift
- Ids: AR `2013:3881` · EN `2016:17162`
- Container: **Sheet**, width ≈ **400**, full height. Body fills the height (flex-1), so the footer sits at the bottom.
- Title: AR «أضف دوام» · EN "Add shift"
- Description: AR «فرع العزيزية · حدّد الموظف واليوم والوقت» · EN "Aziziyah branch · choose staff, day and time"
- Fields, in order:
  1. **Staff**: AR «الموظف» / EN "Staff". **Select** (full width). Value: AR «د. خالد المطيري» / EN "Dr. Khalid Al-Mutairi".
  2. **Day**: AR «اليوم» / EN "Day". **Date Field (Hijri)** with a `calendar-1` icon (left in AR, right in EN). Value: AR «الثلاثاء 6 رجب 1448» / EN "Tue 6 Rajab 1448". (6 Rajab 1448 = Tue 15 Dec 2026, which is correct.)
  3. **Shift type**: AR «نوع الدوام» / EN "Shift type". **Radio** group of Choice Rows:
     - AR «صباحي · 8:00 ص إلى 4:00 م» / EN "Morning · 8:00 AM to 4:00 PM" (not selected)
     - AR «مسائي · 2:00 م إلى 10:00 م» / EN "Evening · 2:00 PM to 10:00 PM" (**selected**)
     - AR «وقت مخصص» / EN "Custom time" (not selected)
  4. **From / To pair**: AR «من» = «2:00 م», «إلى» = «10:00 م». EN "From" = "2:00 PM", "To" = "10:00 PM". **Time picker as Select** (chevron).
     - **UNSURE**: the From/To fields are shown enabled while the "Evening" preset is selected. The design does not say whether they are read-only for a preset or editable only for "Custom time".
  5. **Repeat**: **Checkbox** Choice Row (checked). AR «كرره كل أسبوع لين آخر رجب» / EN "Repeat weekly until end of Rajab".
- Alert inside: **warning** tone (warning-soft bg, warning border, `danger` triangle icon). AR «عنده دوام بفرع الملز نفس اليوم من 4:00 م. بنطلب منك تحل التعارض قبل الحفظ.» / EN "He has a Malaz shift that day from 4:00 PM. You will be asked to resolve it before saving."
- Footer: AR [«إلغاء» Outline][«احفظ الدوام» Default] (primary on the right). EN [Cancel Outline][Save shift Default] (primary last). Both are stretched to equal widths.
- Flow and toast: Save → Resolve conflict dialog (3.5) because of the warning. Clean save → **Toast · shift** (T2).
- **UNSURE**: both AR and EN sheets have `border-r`. An LTR sheet docked on the right would normally take its border on the left edge, so the EN border may be on the wrong side. Confirm the docking side for each direction.
- **UNSURE**: the section title says "Add / edit shift", but only the "Add" state is drawn. No edit title, delete action, or edit-mode copy exists.

### 3.2 Dialog · Review leave
- Ids: AR `2013:4213` · EN `2016:17285`
- Container: **Dialog size default (512)**
- Title: AR «طلب إجازة د. نوف الدوسري» · EN "Leave request · Dr. Nouf Al-Dosari"
  - Minor copy difference: EN uses a "·" separator and AR has none. This is fine.
- Description: AR «إجازة سنوية من 11 إلى 13 رجب 1448» · EN "Annual leave, 11 to 13 Rajab 1448"
- Key/value rows (label muted, value Medium; AR label on the right):
  - AR «السبب» → «ظرف عائلي» · EN "Reason" → "Family matter"
  - AR «قدّمته» → «2 رجب · من التطبيق» · EN "Submitted" → "2 Rajab · from the app"
  - **UNSURE**: the leave type is "Annual leave" but the reason is "Family matter". That reads more like emergency leave, so check the demo data intent.
- **Affected list** (bordered box, radius 10. Head row on the muted bg. Rows separated by a top border, padding 12×10):
  - Head: AR «المواعيد المتأثرة» + Badge Soft Warning «6 مواعيد» · EN "Affected bookings" + Badge Soft Warning "6 bookings"
  - Row 1: AR «ريان الغامدي» — «الأحد 11 رجب · 9:00 ص» · EN "Rayan Al-Ghamdi" — "Sun 11 Rajab · 9:00 AM"
  - Row 2: AR «لمى الزهراني» — «الأحد 11 رجب · 10:30 ص» · EN "Lama Al-Zahrani" — "Sun 11 Rajab · 10:30 AM"
  - Row 3: AR «يزن الشمري» — «الاثنين 12 رجب · 4:00 م» · EN "Yazan Al-Shammari" — "Mon 12 Rajab · 4:00 PM"
  - More link (primary text, 12): AR «و3 مواعيد ثانية» · EN "and 3 more"
  - **No service column is drawn.** The rows show only patient and date/time. 3 shown + 3 more = 6, which matches the badge.
  - Dates check: 11 Rajab = Sun 20 Dec 2026 and 12 Rajab = Mon 21 Dec 2026. Both correct. The 11–13 Rajab leave runs Sun 20 to Tue 22 Dec. 2 Rajab = Fri 11 Dec.
- Question (Label sm): AR «وش نسوي بالمواعيد لو وافقت؟» · EN "If approved, what happens to the bookings?"
- Options (**Radio** Choice Rows):
  - AR «ننقلها لد. ريم الشهري», description «عندها نفس الأوقات فاضية» · EN "Move them to Dr. Rim Al-Shehri", description "She has the same times free" (**selected**)
  - AR «نخلي المريض يختار موعد ثاني» · EN "Let patients pick a new time"
  - AR «نلغيها ونرجّع المبلغ» · EN "Cancel and refund"
  - Minor wording difference: AR «المريض» is singular and EN "patients" is plural. This is acceptable.
- Helper (Caption, muted): AR «نبلغ المرضى برسالة نصية وواتساب وتطبيق نبضي» · EN "Patients are told by SMS, WhatsApp and the Nabdi app"
- Footer: AR [«ارفض» Outline][«وافق وانقل المواعيد» Default] · EN [Decline Outline][Approve and move bookings Default]
  - "Decline" → opens Decline leave (3.3). Approve → **Toast · approved** (T4).
  - **UNSURE**: the primary label is fixed to the "move" option ("Approve and move bookings"). If the user picks "Let patients pick" or "Cancel and refund", the label probably needs to change. Only one label is drawn.

### 3.3 Dialog · Decline leave
- Ids: AR `2013:4382` · EN `2016:17371`
- Container: **Dialog size sm (400)**
- Title: AR «ترفض طلب الإجازة؟» · EN "Decline this leave request?"
- Description: AR «نبلغ د. نوف بالسبب، وتقدر تقدّم طلب جديد» · EN "We tell Dr. Nouf why; she can send a new request"
- Field: **Reason**, AR «السبب» / EN "Reason". **Textarea** (h-96). Drawn value: AR «الفترة هذي فيها ضغط مواعيد، نقدر نوافق من 18 رجب» / EN "These days are fully booked; we can approve from 18 Rajab". (18 Rajab = Sun 27 Dec 2026.)
- Footer: AR [«تراجع» Outline][«ارفض الطلب» **Destructive**] · EN [Back Outline][Decline request **Destructive**]
- Toast: **Toast · declined** (T5)

### 3.4 Dialog · Add holiday
- Ids: AR `2013:4486` · EN `2016:17408`
- Container: **Dialog size default (512)**
- Title: AR «أضف عطلة» · EN "Add holiday"
- Description: AR «الحجز يتقفل تلقائي في أيامها» · EN "Booking closes automatically on these days"
- Fields:
  1. **Holiday name**: AR «اسم العطلة» / EN "Holiday name". **Input**. Value AR «عيد الفطر» / EN "Eid al-Fitr".
  2. **From / To**: AR «من» «1 شوال 1448», «إلى» «4 شوال 1448». EN "From" "1 Shawwal 1448", "To" "4 Shawwal 1448". **Date Field (Hijri)** ×2.
  3. **Branches**: AR «الفروع» / EN "Branches". **Select**. Value AR «كل الفروع» / EN "All branches".
  4. **Mode**: AR «وش يصير فيها؟» / EN "What happens on these days?". **Radio** Choice Rows: AR «مغلق» / EN "Closed" (**selected**), and AR «ساعات مختصرة» / EN "Short hours".
     - **UNSURE**: there are no time fields for "Short hours". That state is not drawn.
  5. **ER open**: **Checkbox** (checked). AR «الطوارئ تبقى شغالة» / EN "Keep the ER open".
- Alert inside: **info** tone (`info-circle`). AR «فيه 12 موعد بهالأيام، نبلغ أصحابها ونطلب منهم يختارون موعد ثاني.» / EN "12 bookings fall on these days; we will ask those patients to pick another time."
- Footer: AR [«إلغاء» Outline][«احفظ العطلة» Default] · EN [Cancel Outline][Save holiday Default]
- Toast: **Toast · holiday** (T6)

### 3.5 Dialog · Resolve conflict
- Ids: AR `2013:4664` · EN `2016:17521`
- Container: **Dialog size default (512)**
- Title: AR «تعارض بدوام د. خالد المطيري» · EN "Shift conflict · Dr. Khalid Al-Mutairi"
- Description: AR «الثلاثاء 6 رجب · عنده دوامين بنفس الوقت» · EN "Tue 6 Rajab · two shifts at the same time"
- **Compare** (two equal tiles, radius 10, padding 12. Title Label sm, time Caption):
  - Tile 1, **info** soft (blue): AR «فرع العزيزية» «2:00 م إلى 10:00 م» · EN "Aziziyah branch" "2:00 PM to 10:00 PM" (the new shift from 3.1)
  - Tile 2, **destructive** soft (red): AR «فرع الملز» «4:00 م إلى 10:00 م» · EN "Malaz branch" "4:00 PM to 10:00 PM"
  - **INCONSISTENT (mirroring)**: the AR tiles are not mirrored. Aziziyah is drawn on the **left** and Malaz on the right in both AR and EN, so an AR reader meets Malaz first. In AR, Aziziyah should sit on the right.
- Question: AR «كيف نحله؟» · EN "How should we fix it?"
- Options (**Radio** Choice Rows with descriptions):
  - AR «خلّ دوام العزيزية لين 4:00 م», description «ينتقل موعدين لد. فهد العنزي» · EN "End the Aziziyah shift at 4:00 PM", description "2 bookings move to Dr. Fahad Al-Anazi" (**selected**)
  - AR «نلغي دوام الملز هاليوم», description «نبلغ مدير فرع الملز» · EN "Cancel the Malaz shift that day", description "We notify the Malaz branch manager"
- Footer: AR [«تراجع» Outline][«حل التعارض» Default] · EN [Back Outline][Resolve conflict Default]
- Toast: **Toast · conflict** (T7)
- Data check: consistent with the 3.1 warning (Malaz from 4:00 PM, same doctor, same day).

### 3.6 Dialog · Special hours
- Ids: AR `2013:4784` · EN `2016:17578`
- Container: **Dialog size default (512)**
- Title: AR «ساعات رمضان» · EN "Ramadan hours"
- Description: AR «تطبّق على فرع العزيزية بس» · EN "Applies to Aziziyah branch only"
- Fields:
  1. **From / To**: AR «من» «1 رمضان 1448», «إلى» «29 رمضان 1448». EN "From" "1 Ramadan 1448", "To" "29 Ramadan 1448". **Date Field (Hijri)** ×2.
  2. **Opens / Closes**: AR «يفتح» «8:00 م», «يقفل» «2:00 ص». EN "Opens" "8:00 PM", "Closes" "2:00 AM". **Time picker as Select** ×2. The range crosses midnight, so the code must handle a close time on the next day.
  3. **Per hour**: AR «السعة بالساعة» / EN "Per hour". **Input** (plain, no unit). Value «2» / "2".
     - **INCONSISTENT (copy)**: the AR label means "capacity per hour" but EN says only "Per hour". The EN label does not say what is counted (bookings? patients?) and no unit or suffix is drawn. Suggested EN: "Bookings per hour".
  4. **Same hours**: **Checkbox** (checked). AR «نفس الساعات كل أيام الأسبوع» / EN "Same hours every day".
- No alert.
- Footer: AR [«إلغاء» Outline][«احفظ» Default] · EN [Cancel Outline][Save Default]
- Toast: **UNSURE**. The closest match is **Toast · hours** (T1, "Working hours saved / Applies to new bookings"), but its title says working hours, not Ramadan or special hours.
- **UNSURE**: the dialog is generically named "Special hours" but drawn as a Ramadan instance only. No name field exists for other special periods.

### 3.7 Dialog · Clinic slot length
- Ids: AR `2013:4936` · EN `2016:17666`
- Container: **Dialog size sm (400)**
- Title: AR «مدة موعد العيادة» · EN "Clinic slot length"
- Description: AR «تغلب المدة العامة للفرع» · EN "Overrides the branch default"
- Fields:
  1. **Clinic**: AR «العيادة» / EN "Clinic". **Select**. Value AR «عيادة الأسنان» / EN "Dental clinic".
  2. **Slot length**: AR «مدة الموعد» / EN "Slot length". **Select**. Value AR «40 دقيقة» / EN "40 min". The options list is not drawn.
- Footer: AR [«إلغاء» Outline][«احفظ» Default] · EN [Cancel Outline][Save Default]
- Toast: **UNSURE**. It is probably **Toast · rules** (T3, "Rules saved · Aziziyah branch"), but no slot-specific toast exists.
- **UNSURE**: the branch default value being overridden is not shown in the dialog.

### 3.8 Alert · Copy last week
- Ids: AR `2013:5063` · EN `2016:17712`
- Container: **Alert Dialog**, width ≈ **440**. No close button and no body fields.
  - **UNSURE**: 440 matches neither sm 400 nor default 512. Pick sm (400) or confirm a dedicated Alert width.
- Title: AR «ننسخ دوام الأسبوع اللي قبل؟» · EN "Copy last week’s shifts?"
- Description: AR «ننسخ دوامات 27 جمادى الآخرة إلى 3 رجب على هالأسبوع. الأيام اللي فيها دوام ما نغيرها.» · EN "Shifts from 27 Jumada II to 3 Rajab are copied to this week. Days that already have shifts stay as they are."
  - **UNSURE (Hijri)**: 27 Jumada II → 3 Rajab is a 7-day week (Sun 6 → Sat 12 Dec 2026) **only if Jumada II 1448 has 30 days** in Umm al-Qura. If it has 29 days, the range is 6 days (Mon 7 → Sat 12 Dec), which would be wrong. Verify against the Umm al-Qura table. "This week" = 4–10 Rajab (Sun 13 → Sat 19 Dec).
  - The EN apostrophe is the typographic ’.
- Footer: AR [«تراجع» Outline][«انسخ» Default] · EN [Back Outline][Copy Default]
- Toast: **Toast · copied** (T8)

### 3.9 Dialog · Add leave
- Ids: AR `2015:4997` · EN `2016:17886`
- Container: **Dialog size default (512)**
- Title: AR «أضف إجازة» · EN "Add leave"
- Description: AR «نشيك على المواعيد المتأثرة قبل الحفظ» · EN "We check affected bookings before saving"
- Fields:
  1. **Staff**: AR «الموظف» / EN "Staff". **Select**. Value AR «منى القحطاني» / EN "Mona Al-Qahtani" (no "Dr." title, so likely non-doctor staff).
  2. **Leave type**: AR «نوع الإجازة» / EN "Leave type". **Select**. Value AR «إجازة اضطرارية» / EN "Emergency leave". The options list is not drawn. "Annual leave" is seen in 3.2.
  3. **From / To**: both **Date Field (Hijri)**. AR «من» «25 رجب 1448», «إلى» «25 رجب 1448». EN "From"/"To" "25 Rajab 1448". This is a single day: 25 Rajab 1448 = **Sun 3 Jan 2027**.
  4. **Note**: AR «ملاحظة» / EN "Note". **Textarea**. Value AR «موعد بالمستشفى الصبح» / EN "Hospital appointment in the morning".
- Alert inside: **success** tone (`tick-circle`). AR «ما فيه مواعيد متأثرة بهالفترة.» / EN "No bookings are affected in this period."
  - **UNSURE**: only the "no impact" state is drawn. The state with affected bookings (count + handling, as in 3.2) is not drawn here.
- Footer: AR [«إلغاء» Outline][«احفظ الإجازة» Default] · EN [Cancel Outline][Save leave Default]
- Toast: **Toast · leave added** (T9)

---

### Toasts
All toasts use the DS **Toast** (Sonner, notify.*), w **360**, padding 16×14, radius 14, Shadow/lg. Each has a round soft icon chip (6 px padding, 16 px icon), a title (Label sm) and a body (Caption, muted). The icon sits on the **right** in AR (text right-aligned) and on the **left** in EN. Per the DS note: bottom-end on desktop, 5 s.

| # | Toast | AR id / EN id | Tone · icon | Title AR / EN | Body AR / EN | From overlay |
|---|---|---|---|---|---|---|
| T1 | hours | 2013:5176 / 2016:17736 | success · tick-circle | «انحفظت ساعات العمل» / "Working hours saved" | «تطبّق على المواعيد الجديدة» / "Applies to new bookings" | working-hours save (page). Special hours 3.6 is **UNSURE** |
| T2 | shift | 2013:5198 / 2016:17763 | success · tick-circle | «انضاف الدوام» / "Shift added" | «د. خالد المطيري · الثلاثاء 6 رجب» / "Dr. Khalid Al-Mutairi · Tue 6 Rajab" | 3.1 |
| T3 | rules | 2013:5220 / 2016:17779 | success · tick-circle | «انحفظت القواعد» / "Rules saved" | «فرع العزيزية» / "Aziziyah branch" | rules tab save. 3.7 is **UNSURE** |
| T4 | approved | 2013:5242 / 2016:17795 | success · tick-circle | «وافقت على الإجازة» / "Leave approved" | «6 مواعيد انتقلت لد. ريم وبلّغنا المرضى» / "6 bookings moved to Dr. Rim; patients told" | 3.2 |
| T5 | declined | 2013:5270 / 2016:17811 | **info** · info-circle | «رفضت طلب الإجازة» / "Leave request declined" | «بلّغنا د. نوف بالسبب» / "Dr. Nouf was told why" | 3.3 |
| T6 | holiday | 2013:5292 / 2016:17838 | success · tick-circle | «انضافت العطلة» / "Holiday added" | «عيد الفطر · من 1 إلى 4 شوال» / "Eid al-Fitr · 1 to 4 Shawwal" | 3.4 |
| T7 | conflict | 2013:5314 / 2016:17854 | success · tick-circle | «انحل التعارض» / "Conflict resolved" | «دوام العزيزية ينتهي 4:00 م» / "Aziziyah shift now ends at 4:00 PM" | 3.5 |
| T8 | copied | 2013:5336 / 2016:17870 | success · tick-circle | «انسخ الأسبوع» / "Week copied" | «24 دوام انضاف» / "24 shifts added" | 3.8 |
| T9 | leave added | 2015:5118 / 2016:17968 | success · tick-circle | «انضافت الإجازة» / "Leave added" | «منى القحطاني · 25 رجب» / "Mona Al-Qahtani · 25 Rajab" | 3.9 |

- **INCONSISTENT (T8 AR copy)**: «انسخ الأسبوع» is an **imperative** ("Copy the week"), not a confirmation. EN is "Week copied". The AR should be past/passive like the other toasts, e.g. «انتسخ الأسبوع».
- **UNSURE (T4)**: the body assumes the "move to Dr. Rim" option. Other choices in 3.2 need their own toast bodies, and none are drawn.
- **UNSURE (T8)**: "24 shifts added" is not traceable to any count shown in the alert.

---

#### Data seen (Schedule overlays)
- **Branches**: Aziziyah «فرع العزيزية» (current), Malaz «فرع الملز». "All branches" «كل الفروع».
- **Staff**: Dr. Khalid Al-Mutairi «د. خالد المطيري». Dr. Nouf Al-Dosari «د. نوف الدوسري». Dr. Rim Al-Shehri «د. ريم الشهري» (short form «د. ريم» / "Dr. Rim"). Dr. Fahad Al-Anazi «د. فهد العنزي». Mona Al-Qahtani «منى القحطاني» (no Dr.).
- **Patients** (Review leave): Rayan Al-Ghamdi «ريان الغامدي» Sun 11 Rajab 9:00 AM. Lama Al-Zahrani «لمى الزهراني» Sun 11 Rajab 10:30 AM. Yazan Al-Shammari «يزن الشمري» Mon 12 Rajab 4:00 PM. Plus 3 more, 6 total.
- **Clinic**: Dental clinic «عيادة الأسنان», slot 40 min «40 دقيقة».
- **Shift presets**: Morning 8:00 AM–4:00 PM. Evening 2:00 PM–10:00 PM. Custom time.
- **Add shift**: Tue 6 Rajab 1448 (= 15 Dec 2026), Evening 2:00 PM–10:00 PM, repeat weekly until end of Rajab (checked).
- **Conflict**: Aziziyah 2:00 PM–10:00 PM vs Malaz 4:00 PM–10:00 PM, same day. Fix = end Aziziyah at 4:00 PM, 2 bookings move to Dr. Fahad. Alt = cancel the Malaz shift and notify the Malaz branch manager.
- **Leave request**: Dr. Nouf, Annual leave, 11–13 Rajab 1448 (Sun 20–Tue 22 Dec 2026). Reason Family matter. Submitted 2 Rajab from the app. 6 affected bookings. Handling options: move to Dr. Rim (selected) / patients pick a new time / cancel and refund. Channels: SMS, WhatsApp, Nabdi app.
- **Decline reason**: fully booked, approve from 18 Rajab (Sun 27 Dec 2026).
- **Holiday**: Eid al-Fitr 1–4 Shawwal 1448, all branches, Closed (selected) vs Short hours, Keep ER open = on, 12 bookings affected.
- **Ramadan hours**: 1–29 Ramadan 1448, Aziziyah only, opens 8:00 PM, closes 2:00 AM, per hour / capacity = 2, same hours every day = on.
- **Copy week**: source 27 Jumada II → 3 Rajab 1448. Result toast: 24 shifts added.
- **Add leave**: Mona Al-Qahtani, Emergency leave, 25 Rajab 1448 (single day, Sun 3 Jan 2027), note "Hospital appointment in the morning", no affected bookings.
- **Demo calendar anchors**: today Sun 4 Rajab 1448 = 13 Dec 2026. 1 Rajab = Thu 10 Dec 2026.
- **Widths**: Sheet 400. Dialogs sm 400 (Decline leave, Clinic slot) and default 512 (Review leave, Add holiday, Resolve conflict, Special hours, Add leave). Alert 440 (off-scale). Toast 360.
- **Date Field display format** drawn as "Tue 6 Rajab 1448" / "1 Shawwal 1448" (weekday optional). **UNSURE**: the DS Date Field description says "dd/mm/yyyy", but every drawn value uses the long Hijri form.



Source: get_design_context on every node listed below (read-only). Fonts: AR = IBM Plex Sans Arabic, EN = Inter. All controls default size (h-36). Footers: Arabic frames show the button group visually at the left (dialog end in RTL) with the primary to the right of the secondary; EN group at the right with primary last. **No footer-order violations found** (AR primary rightmost, EN primary last in all 6 overlays with footers).

Widths: Sheet = 400 (metadata confirmed). Other widths come from screenshot size minus the 24 px render margin (the metadata rate limit was hit after one call): Edit price dialogs ≈ 512 → **Dialog default**; Alerts ≈ 440 → **UNSURE** (it doesn't match 400 or 512, so check the frame; likely AlertDialog default); Menu ≈ 208 → **UNSURE**; Toasts = 360 (from code).

---

### 3.10 Sheet · Add service
- ids: AR `2021:3127` · EN `2023:12377`
- Container: **Sheet** (side panel, 400 × 720), Shadow/lg, header with Close Icon Button (Icon/nabdi-x); close is at the start of the reading direction's opposite side (AR left, EN right).
- Title: AR «أضف خدمة» / EN "Add service"
- Description: AR «تطلع للمرضى بعد ما يوافق عليها نبضي» / EN "Patients see it once Nabdi approves it"
- Fields, in reading order:
  1. **Service name** / «اسم الخدمة». Input, full width. Value AR «محلول وريدي بالبيت» / EN "IV drip at home". No helper.
  2. Field pair (2 columns, 169.5 each). Reading order is the same in both languages:
     - **Category** / «الفئة». Select. Value AR «رعاية منزلية» / EN "Home care".
     - **Nabdi specialty** / «تخصص نبضي». Select. Value AR «التمريض» / EN "Nursing".
  3. **Visit type** / «نوع الزيارة». Radio group of 2 **Choice Rows** (Radio + label, no description). Options: «بالعيادة» / "At clinic" (unselected), «زيارة منزلية» / "Home visit" (**selected**).
  4. Field pair:
     - **Duration** / «المدة». Select. Value AR «45 دقيقة» / EN "45 min".
     - **Price incl. VAT (SAR)** / «السعر شامل الضريبة (ر.س)». Drawn as a **plain Input** (not Input Group Currency; the currency sits in the label). Value «220.00» / "220.00". No helper or range text.
  5. **Branches** / «الفروع». Select, full width (it is effectively a multi-select, because the value lists 2 branches). Value AR «العزيزية · النسيم» / EN "Aziziyah · Al Naseem". **UNSURE**: the control is a plain Select trigger, not a multi-select/Combobox component.
- Inline alert: **Alert, info tone** (info-soft bg, info border, Icon/info-circle). AR «نبضي يراجعها خلال يومين عمل، ونبلغك بالإشعارات.» / EN "Nabdi reviews it within 2 working days and notifies you."
- Footer (both buttons stretch to equal width): Secondary **Outline** «إلغاء» / "Cancel" · Primary **Default** «أرسل للمراجعة» / "Send for review". No icons. AR primary is on the right and EN primary is last, so this is OK.
- Next toast: **Toast · sent** (3.8).
- Notes: the description promises in-app notifications («ونبلغك بالإشعارات»), and EN says "notifies you". These match. There is no field for a service description or for the patient-facing name.

### 3.11 Dialog · Edit price (within 15%)
- ids: AR `2021:3553` · EN `2023:12501`
- Container: **Dialog default (512)**, radius-xl, Close Icon Button.
- Title: AR «عدّل السعر» / EN "Edit price"
- Description: AR «كشف جلدية · السعر الحالي 250.00 ر.س» / EN "Dermatology consultation · current price SAR 250.00"
- Fields:
  1. **New price incl. VAT (SAR)** / «السعر الجديد شامل الضريبة (ر.س)». **Plain Input**, not Input Group Currency. Value «260.00».
     - Helper (caption, muted): AR «المسموح بدون مراجعة من 212.50 إلى 287.50» / EN "Allowed without review: 212.50 to 287.50". Math: 250 × 0.85 = 212.50 and 250 × 1.15 = 287.50, so this is ✔.
- Computed lines (label muted, value at the opposite end):
  - «التغيير» / "Change" → **+4%** (foreground). Math: 260/250 − 1 = +4.0%, so this is ✔.
  - «يوصلك من كل حجز» / "You earn per booking" → «‎227.50 ر.س» / "SAR 227.50" (primary colour, 16 px). Math: 227.50 / 260 = 0.875, which implies a **12.5% Nabdi commission**. **UNSURE**: the commission rate is not stated anywhere in the dialog, so confirm it against the Finance spec. VAT handling is also unclear: earnings are 87.5% of the VAT-inclusive price.
  - There is **no "old price" line**. The old price appears only in the description.
- Inline alert: **Alert, success tone** (success-soft, Icon/tick-circle). AR «ضمن الحد المسموح، يطبّق على طول على الحجوزات الجديدة. المواعيد المحجوزة تبقى بسعرها.» / EN "Within the limit: applies at once to new bookings. Booked appointments keep their price."
- Footer (hug width): **Outline** «إلغاء» / "Cancel" · **Default** «احفظ السعر» / "Save price". OK.
- Next toast: **Toast · price** (3.9).

### 3.12 Dialog · Edit price (over limit → review)
- ids: AR `2021:3675` · EN `2023:12557`
- Container: **Dialog default (512)**, the same frame as 3.2.
- Title / description: the same as 3.2 («عدّل السعر» / "Edit price"; «كشف جلدية · السعر الحالي 250.00 ر.س» / "Dermatology consultation · current price SAR 250.00").
- Fields:
  1. **New price incl. VAT (SAR)** / «السعر الجديد شامل الضريبة (ر.س)». Input in the **Invalid state** (destructive border + destructive ring). Value «300.00». Helper is the same as 3.2: «المسموح بدون مراجعة من 212.50 إلى 287.50» / "Allowed without review: 212.50 to 287.50".
     - **INCONSISTENT (tone)**: the input is drawn as destructive/invalid, but the alert and change value use the **warning** tone and the action is allowed (it goes to review). The field should probably not be aria-invalid. Either use a warning ring or a normal input.
  2. Computed: «التغيير» / "Change" → **+20%** in warning-soft-foreground. Math: 300/250 − 1 = +20%, so this is ✔.
     - The "You earn per booking" line is **absent** here, although 3.2 has it. 300 × 0.875 would be 262.50. **UNSURE** whether this is intentional.
  3. Inline alert: **Alert, warning tone** (warning-soft, Icon/danger). AR «فوق 15%، فيروح لمراجعة نبضي. السعر الحالي يبقى لين يوافقون.» / EN "Above 15%, so it goes to Nabdi review. The current price stays until approved."
  4. **Reason** / «السبب». **Textarea** (h-96). Value AR «أضفنا فحص بالمنظار مع الكشف» / EN "We now include a dermatoscope exam".
     - **INCONSISTENT**: AR «بالمنظار» means generic "with a scope/endoscope". It is not specifically a dermatoscope, and the closer Saudi term would be «فحص بمنظار الجلد». The tense also differs (AR "we added" vs EN "we now include"). The field is not marked required, but it probably should be when over the limit (**UNSURE**).
- Footer: **Outline** «إلغاء» / "Cancel" · **Default** «أرسل للمراجعة» / "Send for review". OK.
- Next toast: **Toast · review** (3.10).

### 3.13 Alert · Hide service
- ids: AR `2021:3859` · EN `2023:12619`
- Container: **Alert Dialog** (≈440, **UNSURE** width), with no close X.
- Title: AR «تخفي كشف جلدية؟» / EN "Hide Dermatology consultation?"
- Description: AR «ما تطلع للمرضى في نبضي والموقع. المواعيد المحجوزة تبقى، وتقدر ترجعها متى ما بغيت.» / EN "Patients won’t see it on Nabdi or your website. Booked appointments stay; you can show it again any time."
  - Minor: AR «والموقع» ("and the website") vs EN "or your website". The meaning is the same. Fine.
- Footer: **Outline** «تراجع» / "Back" · **Default (primary purple)** «اخفها» / "Hide". This is not destructive, which is correct because hiding is reversible. OK.
  - Copy nit: «اخفها» is written without the hamza/kasra, while the menu item uses «اخفِ». Consistent enough.
- Next toast: **Toast · hidden** (3.11).

### 3.14 Alert · Withdraw
- ids: AR `2021:3917` · EN `2023:12643`
- Container: **Alert Dialog** (≈440, UNSURE).
- Title: AR «تسحب طلب محلول وريدي بالبيت؟» / EN "Withdraw the IV drip at home request?"
- Description: AR «نوقف المراجعة، والخدمة ما تنضاف. تقدر ترسلها من جديد بعدين.» / EN "Review stops and the service isn’t added. You can send it again later."
- Footer: **Outline** «تراجع» / "Back" · **Destructive** «اسحب الطلب» / "Withdraw". OK.
  - Minor: the AR button says "withdraw the request", while the EN button says just "Withdraw".
- Next toast: **Toast · withdrawn** (3.12).
- **UNSURE (entry point)**: the Service row menu (3.7) has no Withdraw item. Withdraw is presumably triggered from a pending-review row or from the detail page.

### 3.15 Alert · Delete
- ids: AR `2021:3963` · EN `2023:12671`
- Container: **Alert Dialog** (≈440, UNSURE).
- Title: AR «تحذف فلورايد للأطفال؟» / EN "Delete Fluoride for children?"
- Description: AR «تنحذف من قائمتك نهائيًا، وتبقى بسجل التغييرات.» / EN "It’s removed from your list for good; it stays in the change log."
- Footer: **Outline** «تراجع» / "Back" · **Destructive** «احذفها» / "Delete". OK.
- Next toast: **Toast · deleted** (3.13).
- **UNSURE (entry point)**: the Service row menu has no Delete item. The rule for when delete is allowed (for example only for hidden or never-booked services) is not stated.

### 3.16 Menu · Service row
- ids: AR `2021:4257` · EN `2023:12695`
- Container: **Dropdown Menu** (popover, radius-md, p-4, Shadow/md, width ≈208 **UNSURE**). Items are Menu Item rows (h-32) with a leading icon. In AR the icon is on the right; in EN it is on the left.
- Items, in order:
  1. «افتح التفاصيل» / "Open details". Icon/eye. Link (navigates).
  2. «عدّل السعر» / "Edit price". Icon/edit-2 (pencil). Opens 3.2/3.3.
  3. «اخفِ الخدمة» / "Hide service". Icon/eye-slash. Opens 3.4.
  4. «شوف السجل» / "View log". Icon/clipboard-text. Link.
- **No destructive items**, and there are no separators. Withdraw and Delete are not in this menu (see 3.5/3.6). There is also no "Show service again" variant for hidden rows (**UNSURE**: it may need a state variant).

---

#### Toasts (Sonner; 360 wide; bottom-end desktop; 5 s)
All toasts use the same layout: an icon chip in a soft-tone circle, then the title (Label sm) and body (Caption, muted). AR has the icon on the right; EN has it on the left. None has an action button.

### 3.17 Toast · sent
- ids AR `2021:4413` · EN `2023:12762`. Tone **success**, Icon/tick-circle.
- Title: «انرسلت للمراجعة» / "Sent for review"
- Body: «محلول وريدي بالبيت · نرد خلال يومين عمل» / "IV drip at home · reply within 2 working days"
- **UNSURE**: the toast uses the success tone, while the matching "review" toast (3.10) uses info. Both mean "sent to Nabdi review", so they are inconsistent with each other.

### 3.18 Toast · price
- ids AR `2021:4435` · EN `2023:12789`. Tone **success**, tick-circle.
- Title: «انحفظ السعر» / "Price saved"
- Body: «كشف جلدية صار 260.00 ر.س» / "Dermatology consultation is now SAR 260.00" (matches 3.2 ✔)

### 3.19 Toast · review
- ids AR `2021:4463` · EN `2023:12805`. Tone **info**, Icon/info-circle.
- Title: «تعديل السعر راح للمراجعة» / "Price change sent for review"
- Body: «السعر الحالي يبقى لين يوافق نبضي» / "Current price stays until Nabdi approves"

### 3.20 Toast · hidden
- ids AR `2021:4485` · EN `2023:12832`. Tone **success**, tick-circle.
- Title: «انخفت الخدمة» / "Service hidden"
- Body: «كشف جلدية ما تطلع للمرضى» / "Dermatology consultation is hidden from patients"
- Nit: «انخفت» is colloquial for «انخفت/اختفت». This is acceptable Saudi tone. No Undo action is offered (UNSURE whether one is wanted).

### 3.21 Toast · withdrawn
- ids AR `2021:4507` · EN `2023:12848`. Tone **success**, tick-circle.
- Title: «انسحب الطلب» / "Request withdrawn"
- Body: «محلول وريدي بالبيت» / "IV drip at home"

### 3.22 Toast · deleted
- ids AR `2021:4529` · EN `2023:12864`. Tone **success**, tick-circle.
- Title: «انحذفت الخدمة» / "Service deleted"
- Body: «فلورايد للأطفال» / "Fluoride for children"

---

#### Flags summary
- **INCONSISTENT**: In 3.3 the Reason text uses AR «فحص بالمنظار» ("scope exam"), while EN says "dermatoscope exam".
- **INCONSISTENT**: In 3.3 the input is drawn in the destructive Invalid state, but the alert and +20% use the warning tone and the action is allowed.
- **UNSURE**: In 3.2 the "You earn per booking" value 227.50 = 87.5% of 260.00, which implies a 12.5% commission that is not stated. The same line is missing in 3.3.
- **UNSURE**: Both price fields (3.1 and 3.2/3.3) are plain Inputs, with no Input Group Currency «ر.س»/SAR adornment. The currency appears only in the label.
- **UNSURE**: Branches is a single Select trigger that shows 2 values, so the multi-select control is undefined.
- **UNSURE**: The sent toast is success, while the review toast is info. Both mean "submitted for review".
- **UNSURE**: The row menu lacks Withdraw, Delete and Show-again, so the entry points for 3.5/3.6 are not drawn here.
- **UNSURE**: The Alert Dialog width is ≈440 and the menu width ≈208 (both estimated from screenshots).
- Math checks: ±15% of 250.00 = 212.50–287.50 ✔. 260 → +4% ✔. 300 → +20% ✔ (over the 15% limit, so it goes to review ✔). 287.50 boundary text "Above 15%" ✔.
- Footer order: AR primary is rightmost and EN primary is last in 3.1–3.6, so all are OK.

#### Data seen (Services overlays)
- Services: محلول وريدي بالبيت / IV drip at home (new, pending review); كشف جلدية / Dermatology consultation (current price 250.00 → 260.00 saved; 300.00 requested); فلورايد للأطفال / Fluoride for children (deleted).
- Categories: رعاية منزلية / Home care.
- Nabdi specialty: التمريض / Nursing.
- Visit types: بالعيادة / At clinic; زيارة منزلية / Home visit.
- Durations: 45 دقيقة / 45 min.
- Prices (SAR, incl. VAT): 220.00 (new IV drip); 250.00 current; 260.00 new; 300.00 over-limit request; allowed range 212.50–287.50; earn 227.50 per booking at 260.00.
- Change %: +4%, +20%; threshold 15%.
- Branches: العزيزية / Aziziyah; النسيم / Al Naseem.
- Review SLA: يومين عمل / 2 working days.
- Reason sample: «أضفنا فحص بالمنظار مع الكشف» / "We now include a dermatoscope exam".
- Channels mentioned: نبضي / Nabdi (app), الموقع / your website; notifications (الإشعارات).
- Clinics, doctors: none shown in these overlays.

---

## 4. States: Empty / Loading / Error per tab and detail

The detailed frames are in §4.1 (Schedule) and §4.2 (Services) below. This table is the build rule. The crumbs, tabs row and page actions stay visible in every state (Wave 1 rule), and `routes.js` already sets `statesPrimaryOnly` for both modules.

| Module / view | Loading | Empty | Error |
|---|---|---|---|
| Schedule · Working days | Drawn only for Staff: 7 skeleton rows; reuse `skeleton: 'table7'` for every Schedule tab. **INCONSISTENT** (Figma): skeleton bars overflow the cells, so keep them inside | Not drawn. A branch always has a week (7 rows exist even if all closed) | **Drawn** 2013:6372: `danger` in destructive-soft circle · «ما قدرنا نجيب ساعات العمل» · «صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load working hours · A connection problem. Try again; if it keeps happening, contact support. Buttons «جرّب مرة ثانية» (refresh, primary, rightmost) + «كلّم الدعم» (headphone, outline) / Try again · Contact support. **INCONSISTENT**: Figma leaves «احفظ التغييرات» enabled, so **disable it** in Error/Loading |
| Schedule · Staff schedules | **Drawn** 2013:5340 (primary «أضف دوام» only) | **Drawn** 2013:5964: `calendar-2` · «ما فيه دوامات هالأسبوع» · «المواعيد ما تنفتح للحجز إلا بعد ما تحط دوامات للطاقم. انسخ الأسبوع اللي قبل أو أضف دوام.» / No shifts this week · Bookings only open once staff have shifts. Copy last week or add a shift. Action: primary «انسخ الأسبوع اللي قبل» / Copy last week → Copy-week alert. Page actions keep both (copy + add). Body text width: use the Empty's 360 width, not the drawn 191 | Generic Schedule error (same copy as above, title per tab is UNSURE; reuse «ما قدرنا نجيب ساعات العمل») |
| Schedule · Booking rules | table7 skeleton (inferred) | n/a (rules always exist; seeded defaults) | Generic |
| Schedule · Leave & holidays | Inferred: 4 stat skeletons + table rows | Not drawn. Suggest the leave table body shows the DS Empty in-card «ما فيه طلبات إجازة» / "No leave requests". **Write the copy and list it for the user** | Generic |
| Schedule · Doctor detail | Inferred: 4 stats + 2 columns of card skeletons | Staff with no shifts this week: the weekly card shows «راحة» rows; today's slots card shows Empty (not drawn, write copy) | Generic + crumb shows the id |
| Services · My services | **Drawn** 2022:3011: 8 skeleton rows; stats + filters not shown. **INCONSISTENT** bar overflow → keep inside | **Drawn** 2022:3590: `tag` · «لسا ما أضفت خدمات» · «أضف خدماتك بأسعارها ومددها، ونبضي يراجعها خلال يومين عمل وبعدها تطلع للمرضى.» / No services yet · Add your services with prices and durations. Nabdi reviews them within 2 working days, then patients can book. · primary «أضف أول خدمة» / Add your first service → Add service sheet. Page actions: primary only | **Drawn** 2022:3971: «ما قدرنا نجيب خدماتك» · «صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load your services · (same body) · Try again + Contact support |
| Services · Pending review | table8 skeleton | Not drawn. Suggest in-card Empty «ما فيه طلبات بانتظار نبضي» / "Nothing waiting for Nabdi" (**write + list**) | Generic services error |
| Services · Change log | table8 | Not drawn: «ما فيه تغييرات بهالفترة» / "No changes in this period" (**write + list**) | Generic |
| Services · Detail | Inferred | n/a | Generic; unknown id → `notFound()` |

`errorRetryOnly` is **not** set for Schedule/Services: both drawn errors have Try again + Contact support. «كلّم الدعم» → `/help` (brief §5d).

**EN states:** the EN copy above comes from `WAVE1_MAP.md` §3 (read from the EN frames in Wave 1). The Wave 3 pass couldn't re-read EN Schedule states (Figma per-seat limit). Re-check 2016:15129 / 2016:15903 / 2016:16538 at the screenshot pass.

### 4.1 Schedule states (frames)


Frames: Loading AR `2013:5340` (Content `2013:5589`) / EN `2016:15126` (Content `2016:15129`) · Empty AR `2013:5964` (Content `2013:6213`) / EN `2016:15900` (Content `2016:15903`) · Error AR `2013:6372` (Content `2013:6621`) / EN `2016:16535` (Content `2016:16538`)

**EN state copy NOT EXTRACTED** (Figma MCP rate limit). All copy below is AR only.

#### 2.3a Loading (AR 2013:5340)
- Active tab: **`جداول الطاقم`** (Staff schedules). The Tabs row is the same 4 tabs as 2.1.
- Page actions: only one Primary (default h36) button, `أضف دوام`, icon `add`.
- No stat cards.
- Body: one Card "Schedule grid · loading", built from DS **Skeleton** (Type=Line, `muted` bars, radius-md):
  - 7 "Skeleton rows" (p16, gap12, border-t between rows): 1 header row with cells h16, then 6 body rows with cells h40.
  - Each row has 8 cells: 7 flex cells (the days) and 1 fixed 180px cell (the staff column). The 180 cell is at the physical right, which is the start side in AR.
  - Each Skeleton instance contains 2 line bars (240 and 180 wide, h12).
  - **INCONSISTENT / visual bug:** the 240/180 bars are wider than the flex cells. In the render they merge into two full-width bars per row, and small artefacts poke out past the card's right edge (x ≈ 996–1024).
- No text other than the tabs and the button.

#### 2.3b Empty (AR 2013:5964)
- Active tab: **`جداول الطاقم`**.
- Page actions:
  - Secondary Outline `انسخ الأسبوع اللي قبل`, icon `copy`, at the left.
  - Primary `أضف دوام`, icon `add`, at the right ✓.
- Body: Card (px24, py64) with DS **Empty** (w360, centred):
  - Icon wrap: primary-soft circle, `calendar-2` 24.
  - Title `ما فيه دوامات هالأسبوع` (Title 18).
  - Body `المواعيد ما تنفتح للحجز إلا بعد ما تحط دوامات للطاقم. انسخ الأسبوع اللي قبل أو أضف دوام.` The text is fixed at **w191**, so it wraps to 3 narrow lines (**NOTE**: looks cramped vs the w360 container).
  - Action: one Primary button `انسخ الأسبوع اللي قبل` (no icon).
- The page-action secondary duplicates the empty action (copy).
- Prototype not read (Copy week alert 2013:5063 is the likely target, **UNSURE**).

#### 2.3c Error (AR 2013:6372)
- Active tab: **`أيام العمل`** (Working days).
- Page actions: one Primary `احفظ التغييرات`, icon `tick-circle`.
  - **INCONSISTENT:** Save stays visible and enabled while the data failed to load.
- Body: Card (px24, py64, gap16, centred):
  - Error icon: 56 `destructive-soft` circle with `danger` 28.
  - Title `ما قدرنا نجيب ساعات العمل` (Title 18).
  - Body `صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.`
  - Actions, R→L: Primary `جرّب مرة ثانية` (icon `refresh`), then Outline `كلّم الدعم` (icon `headphone`). The primary is rightmost ✓.
  - This is a custom composition (no DS Empty/Alert component name).
- The "Retry" layer is an `<a>` (link-styled), and "Support" is not.

---


### 4.2 Services states (frames)


**ids** — Loading AR `2022:3011` / Content `2022:3260`, EN `2023:10392` / Content `2023:10395` · Empty AR `2022:3590` / `2022:3839`, EN `2023:11135` / `2023:11138` · Error AR `2022:3971` / `2022:4220`, EN `2023:11758` / `2023:11761`.

Common to all three states:
- Active tab = **«خدماتي» / "My services"** (states belong to the My services tab).
- Page actions = **only «أضف خدمة» / "Add service"** (Button Default h36, `add`). Export list is hidden.
- **Stats row and Filter bar are not shown** in any state; the state card sits directly under the tabs row (gap 24).
- No 768 variants drawn for states.

#### Loading (`Table · loading` 2022:3437)
- One Card (radius 14, border, shadow-sm, padding 0) containing **8 skeleton rows** separated by border-t; row px 20, py 16, gap 16.
- Row 1 (head-like) cells h14, rows 2–8 cells h20; last (service) cell flex-1 with h36.
- Cell widths per row (AR from left): 44 · 120 · 110 · 90 · 110 · flex-1 (service). Each cell = DS **Skeleton type=Line** (two bars 240 + 180 wide, 12 high, muted, radius 8).
- No stats skeleton, no filter skeleton, no pagination skeleton.
- Prototype: not checked beyond AR tabs (same tab wiring as other states).
- **INCONSISTENT** — Skeleton Line bars are fixed 240/180 px wide inside 44–120 px cells, so they **overflow and overlap** across columns (AR shows bars spilling; EN 1440 screenshot shows bars and row borders running past the card's right edge). Column widths (44/120/110/90/110) also don't mirror the real table (52/64/170/130/110/130). Code: use the real table columns with Skeleton bars sized to cell width (DS: "Mirror real layout while loading"), and skeleton the stat cards + filter bar too.

#### Empty (`Empty card` 2022:3969) — DS **Empty** inside a Card (px24 py64), inner block w360 centred, gap 12
| Part | AR | EN |
|---|---|---|
| Icon (primary-soft circle p12, Iconsax `tag` 24) | — | — |
| Title (Title 18 SemiBold) | لسا ما أضفت خدمات | No services yet |
| Line (Body sm muted, centred) | أضف خدماتك بأسعارها ومددها، ونبضي يراجعها خلال يومين عمل وبعدها تطلع للمرضى. | Add your services with prices and durations. Nabdi reviews them within 2 working days, then patients can book. |
| Action — Button Default h36, no icon | أضف أول خدمة | Add your first service |
Prototype: «أضف أول خدمة» → overlay Add service sheet `2021:3127`; header «أضف خدمة» → same; tabs wired.
Note: the description line is `whitespace-nowrap` inside a 360 container — it overflows the 360 box (renders wider). Code: let it wrap (max-w ~ 420).

#### Error (`Error card` 2022:4315) — custom composition in Card (px24 py64, gap 16, centred)
| Part | AR | EN |
|---|---|---|
| Icon (destructive-soft circle 56, Iconsax `danger` 28) | — | — |
| Title | ما قدرنا نجيب خدماتك | We couldn’t load your services |
| Line | صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم. | A connection problem. Try again; if it keeps happening, contact support. |
| Action primary — Button Default h36, icon `refresh` | جرّب مرة ثانية | Try again |
| Action secondary — Button Outline h36, icon `headphone` | كلّم الدعم | Contact support |
Order: AR visual L→R [كلّم الدعم][جرّب مرة ثانية] (primary rightmost ✔). EN L→R [Try again][Contact support] (primary first/left).
Prototype (AR): «جرّب مرة ثانية» → My services `2017:54`; «كلّم الدعم» not wired; «أضف خدمة» → Add service sheet.
- **UNSURE** — EN error puts primary on the left (exact mirror of AR). Other EN pages (e.g. Pending card actions "Delete · Edit and resend") put primary on the right. Pick one EN rule in code (suggest primary at the end side in both languages).
- **NOTE** — Error state uses a custom block, not DS Empty / Alert; reuse Empty layout with destructive icon tone.

---


---

## 5. Behaviour and rules visible in the frames

### 5.1 Working days (per branch)
- **Branch Select** at the top: «كل فرع له أيامه وساعاته وسعته» / per-branch hint. It lists the session's branches. The current branch is the default; with «كل الفروع» chosen in the header, use the main branch.
- **7 rows, Sunday first:** open Switch · from Select · to Select · break Select · capacity Input.
  - Closed day = muted row «مغلق · ما نستقبل مواعيد» / closed copy (Fri). Its controls are hidden and only the Switch stays.
  - Switching a day on restores the last values; the default is the morning preset 8:00 AM–4:00 PM.
- **Break Select:** «بدون استراحة» / "No break" or a start time. The column head says the break length is fixed at 30 min: «استراحة نص ساعة».
- **Capacity:** «السعة = كم حجز نقبل في الساعة الوحدة لكل طبيب» = max bookings per doctor per clock hour. Integer, 1–12; the Input has numeric inputMode, not a native number.
- **Time options:**
  - Selects every 30 min from 6:00 AM to 12:00 AM; a "to" earlier than "from" means it crosses midnight (Special hours only).
  - Labels in AR «8:00 ص» / EN "8:00 AM", Latin digits, LTR inside `<bdi>`.
- **Week summary is computed:** open days · hours · ≈ slots.
  - hours = Σ (to − from), with breaks **not** subtracted (68 h for the drawn data).
  - slots ≈ Σ hours-without-break × capacity. Figma's «194» is neither 190 nor 196; the computed value replaces it.
- **Apply note (Alert info):** «التغيير يطبّق على المواعيد الجديدة، والمحجوزة تبقى زي ما هي.» Saving rewrites the schedule only.
  - Existing bookings are untouched. The slot engine reads the new values at once.
  - Toast T1 «انحفظت ساعات العمل» / «تطبّق على المواعيد الجديدة».
- **Special hours card:** a list of periods, e.g. Ramadan «من 1 رمضان · كل يوم من 8:00 م إلى 2:00 ص».
  - «أضف فترة» opens the Special hours dialog empty; «عدّل» opens it filled.
  - During a period, the period's opens/closes/capacity replace the weekday rows for that branch; "same hours every day" = on.
  - **UNSURE:** the dialog has no name field, so a new period needs one. Add an Input «اسم الفترة» only if the user agrees; otherwise default the name to «ساعات خاصة».

### 5.2 Staff schedules
- **Week toolbar:** prev/next week (`arrow-right-2` / `arrow-left-2` in AR, mirrored in EN) + «هالأسبوع» / This week + range «4–10 رجب 1448 · 13–19 Dec 2026». The branch Select is shared with the other tabs.
- **Grid** (`StaffWeekGrid` + `ShiftChip`, already built in Wave 0). Chip kinds:
  - morning (primary-soft) 8 AM–4 PM;
  - evening (info-soft) 2–10 PM (Sat 4–10 PM);
  - leave (warning-soft), derived from approved leaves;
  - conflict (destructive outline), derived;
  - off «راحة» (dashed): an open day with no shift;
  - closed (muted «مغلق»): branch day closed or a holiday.
- **Interactions:**
  - Empty cell → Add shift sheet prefilled with staff + day.
  - Chip → the same sheet in edit mode. **UNSURE:** edit mode isn't drawn. Same sheet with title «عدّل الدوام» / "Edit shift" + a destructive «احذف الدوام» — write + list.
  - Staff name → `/schedule/staff/[id]`. Figma links every row to Rim; code routes by id.
  - Conflict chip / alert → Resolve conflict dialog.
- **Conflict alert above the grid** (destructive soft): Dr. Khalid, Malaz (→ Al Naseem, D2), Tue 6 Rajab, with a «حلّه» action. Its copy is in §2.2.
- **Footer** (computed): «6 موظفين · 228 ساعة هالأسبوع · إجازة وحدة · تعارض واحد». The hours sum the drawn shifts, so the value is **254**, not the drawn 228.
- **Add shift sheet:**
  - Fields: staff Select · day (Hijri Date Field) · shift type Radio (Morning / Evening / Custom) · from/to Selects (editable only for Custom; the presets fill them) · «كرره كل أسبوع لين آخر رجب» Checkbox.
  - Repeat creates one shift per same weekday until the end of the current Hijri month.
  - Save runs a conflict check: the same staff with an overlapping shift at another branch that day.
    - Conflict → the in-sheet warning Alert, then the Resolve conflict dialog.
    - Clean save → T2 «انضاف الدوام» / «<name> · <weekday> <d> <month>».
- **Copy last week (Alert Dialog):** copies the previous Sun–Sat shifts of this branch onto days of this week that have **no** shift.
  - «الأيام اللي فيها دوام ما نغيرها» — skip staff on approved leave.
  - Toast T8 «انتسخ الأسبوع» (fix of the drawn «انسخ الأسبوع») / «<n> دوام انضاف»; n is computed (drawn 24).
- **Resolve conflict:**
  - Option 1 «خلّ دوام العزيزية لين 4:00 م»: trims this branch's shift end to the other shift's start. Bookings of that doctor after the new end move to a covering doctor of the same clinic, chosen by the server as the first free one; the description «ينتقل موعدين لد. فهد العنزي» is computed.
  - Option 2 «نلغي دوام الملز هاليوم»: deletes the other branch's shift and notifies that branch's manager (mock: a notification row for the branch admin, e.g. u-turki for Naseem).
  - Toast T7 «انحل التعارض» / «دوام العزيزية ينتهي 4:00 م».
  - **INCONSISTENT** (Figma): the AR compare tiles aren't mirrored; put the current branch on the start side.

### 5.3 Booking rules → the slot engine (recommendation, D5)
Rules card values (Aziziyah): slot length 20 min · buffer 5 min · clinic overrides Dental 40, Dermatology 15 · book up to 30 days ahead · min notice 2 h · same-day bookings on · waitlist on · no-show after 15 min · auto-release on · block online after 3 no-shows off · free cancellation until 6 h · late fee SAR 50 + policy text · channels Nabdi/Online/Walk-in on · confirmation auto (vs review-first, 30 min to reply) · reminders 1 day SMS, 2 h WhatsApp.

How each value acts in code:
| Rule | Effect | Where |
|---|---|---|
| Slot length (branch) + buffer | Grid step for clinics without an override = slot + buffer (20 + 5 = 25: 8:00, 8:25, 8:50…). An appointment holds `durationMin` of the service (unchanged Wave 2 behaviour) | `availability.dayPlan` |
| Clinic override | Step = override, no buffer (matches Rim's 15-min grid in Figma) | same |
| Capacity per hour per doctor | A slot is `disabled, reason: 'full'` when the doctor already holds ≥ capacity active bookings + awaiting requests starting in that clock hour | `slotGrid` |
| Window 30 days | Slots after today + 30 are not offered (`reason: 'window'`). The New booking / Reschedule day lists stop at the window | `slotsForDays` callers |
| Min notice 2 h | Slots starting before now + 2 h are disabled (`'notice'`). This applies to the online channels; front desk (walk-in) ignores it. **UNSURE**; recommended so the receptionist can book a walk-in now | `slotGrid({ channel })` |
| Same-day off | Today's slots disabled for online channels | same |
| Waitlist | Display only (no waitlist screens drawn) | — |
| No-show after 15 min | Already `noShowAllowed` (Wave 2). Make the 15 read from rules; default 15 | `domain/bookings.js` |
| Auto-release | When a no-show is marked, the slot becomes free again. Wave 2 already excludes `no-show` from `ACTIVE_STATUSES` | — |
| Block after N no-shows | Off; stored only | — |
| Free cancel 6 h, late fee 50 | Stored; shown on policy text. No fee flow is drawn | — |
| Channels | Writes `branches[].channelsOff` (one source with Settings › Booking channels, Wave 6) | rules action |
| Confirm auto / review-first | Stored. With review-first, Nabdi bookings arrive as requests (Wave 2 already treats Nabdi as requests); the 30-min reply note is display only. **UNSURE**: Wave 2's 15-min reply rule is fixed by the brief, so keep 15 | — |
| Reminders | Stored list; mocked | — |

Save → T3 «انحفظت القواعد» / «فرع العزيزية». The Clinic slot dialog saves into the same rules row (toast T3, UNSURE mapping).

### 5.4 Leave and holidays
- **Who:**
  - Every role can **request** leave (`leave-holidays` partial `request-only`). The request is made for oneself only: the staff Select is locked to self.
  - Admin can add leave for anyone, approve, decline and add holidays (full).
  - A request-only user sees the Leave tab: their own rows only, no Approve/Decline, «أضف عطلة» disabled with the role tooltip.
- **Leave row states:** pending «بانتظار الموافقة» (warning) · approved «موافق عليها» (success) · declined (not drawn; suggest «مرفوضة» destructive soft) · ended «انتهت» (secondary, past).
- **Affected bookings** = this staff member's active bookings (`confirmed`/`rescheduled`, not checked in) + awaiting requests between from–to, in the leave's branch.
  - The count shows on pending rows («6 مواعيد تتأثر», warning text) and moved counts on approved rows («9 مواعيد انتقلت», muted).
- **Review leave dialog:**
  - Reason, submitted line, affected list (first 3 rows + «و<n> مواعيد ثانية»).
  - Choice of what happens on approval (radio):
    1. **move** to a covering doctor «ننقلها لد. <name>» + «عندها نفس الأوقات فاضية». The server picks the first doctor of the same clinic who is free at **every** affected time (shift covers it, no leave, `slotTaken` false). If none is free, disable this option with the reason «ما فيه طبيب فاضي بنفس الأوقات» (write + list). Each booking gets `doctorId` = cover, an activity row `moved` (from, to, channels), and the patient is notified on their channels (mock).
    2. **patient picks** «نخلي المريض يختار موعد ثاني». The booking keeps its slot until the patient picks, and gets `notice: { kind: 'pick-new-time', at, channels }` + activity row. **UNSURE:** no patient-side flow exists here, so it's mocked.
    3. **cancel + refund** «نلغيها ونرجّع المبلغ». Booking → `cancelled` with `cancelReason: 'doctor-leave'` + `refund: { auto: true, reason: 'provider-caused', amountHalalas: priceHalalas, status: 'done' }`. Provider-caused refunds are automatic (brief §6b); Finance (Wave 5) reads them.
  - Helper «نبلغ المرضى برسالة نصية وواتساب وتطبيق نبضي»: patients' allowed channels via `allowedChannels`.
  - Primary label: drawn only for move: «وافق وانقل المواعيد» / "Approve and move bookings". For the other choices use «وافق وبلّغ المرضى» / «وافق وألغِ المواعيد» (write + list).
  - Toast T4 «وافقت على الإجازة» / «<n> مواعيد انتقلت لد. <cover> وبلّغنا المرضى». Write bodies for the other two.
  - Leave with 0 affected: the dialog shows the success Alert «ما فيه مواعيد متأثرة بهالفترة.» (from Add leave) instead of the list and options.
- **Decline:** Textarea reason (required, 3–500 chars) → status `declined`, `declineReason`, the requester is notified (mock). Toast T5 «رفضت طلب الإجازة» / «بلّغنا د. نوف بالسبب».
- **Add leave dialog** (staff, type Select annual/sick/emergency, from/to Hijri Date Fields, note):
  - Live check of affected bookings; success Alert when there are none.
  - Admin save → status `approved` directly when 0 affected. With affected bookings, **UNSURE** (not drawn): save as `pending` and open Review leave. A request-only user's save → `pending`.
  - Toast T9 «انضافت الإجازة» / «<name> · <d> <month>».
- **Holidays:**
  - Cards: name, Hijri range, Gregorian line (Latin), status badge: «مغلق» (closed) · «مغلق · الطوارئ شغالة» · «ساعات مختصرة».
  - Add holiday: name, from/to Hijri, branches Select («كل الفروع» or one), mode Closed / Short hours, Checkbox «الطوارئ تبقى شغالة».
  - Info Alert «فيه <n> موعد بهالأيام، نبلغ أصحابها ونطلب منهم يختارون موعد ثاني.», with n computed over the selected branches.
  - Save: holiday stored; affected bookings get the `pick-new-time` notice; the slot engine closes those days (`reason: 'holiday'`). Short hours needs from/to Selects, **not drawn**; show them when Short hours is picked.
  - Toast T6 «انضافت العطلة» / «<name> · من <d> إلى <d> <month>».
- **Stats (computed):**
  - Waiting <n> «ردّ قبل <earliest start>»;
  - Leave this month <n> «(doctors + others)»;
  - Bookings affected (Σ pending affected);
  - Next holiday.

### 5.5 Doctor schedule detail (`/schedule/staff/[id]`)
- **Any staff id** (not only doctors). Non-doctors hide the slots card and the slot-length row.
- **Stats:**
  - hours this week;
  - booked of capacity (booked = active bookings this week; capacity = Σ shift hours × capacity, e.g. «52 من 160»);
  - fill % + busiest day;
  - next leave.
- **Profile:** clinic (from seed, D1), branches (from shifts), slot length (clinic override or branch), channels.
- **Weekly shifts:** rows from shifts; badge = bookings that day; Fri «الفرع مغلق»; no shift «راحة». Sun–Thu rows link to Bookings › Calendar Day for that doctor/date.
- **Today's slots:** `slotsFor(doctorId, today)` rendered with `TimeSlot` (Booked / Available).
  - Legend «<n> محجوزة · <n> فاضية لين <time>»: the window shown is **now → +3 h** (UNSURE; Figma shows 8:00–10:45).
  - «افتح يومها» → `/bookings/calendar?view=day&date=<today>&doctor=<id>` (Figma has no link).
- **Leave card:** this staff member's leaves + the info Alert about moved bookings.

### 5.6 Services rules
- **Status model** (one per service, plus `visible`):
  - `live` «معتمدة» (success);
  - `price-review` «تعديل سعر بالمراجعة» (warning): the old price stays live;
  - `pending` «بانتظار المراجعة» (info/warning as drawn): a new service, not bookable;
  - `declined` «مرفوضة» (destructive): not bookable.
- **Visible Switch:**
  - disabled while `pending` or `declined` (brief §6d);
  - Off → Hide alert («اخفها», primary, not destructive) → `visible: false`, log `hidden`, toast «انخفت الخدمة»;
  - On → shows again at once, log `shown`. **UNSURE:** no copy is drawn; write «رجعت الخدمة تطلع للمرضى» + list.
  - A hidden service still takes front-desk / case-plan bookings (brief §6d), so `servicesFor` must not filter on `visible`.
- **Price change** (Edit price dialog, `pricing.js`):
  - `priceChangeDecision(current, new)` = `apply` when within `allowedRange(current)` (±15%, inward rounding, already unit-tested):
    - the price is set at once;
    - log `price` result `applied`;
    - toast «price».
  - `review`:
    - a `serviceRequests` row (type `price`) is created; the Reason Textarea is **required** when over the limit;
    - `status: 'price-review'`, `pendingRequestId`;
    - log result `waiting`; toast «review».
  - The current price stays until Nabdi approves.
  - «يوصلك من كل حجز» = `commission.breakdown(newPrice, { channel: 'nabdi', payment: 'online' }).net` (260.00 → 227.50 = −10% −2.5%; this is the brief's own rule, not a 12.5% commission).
  - The over-limit dialog drops that line (as drawn).
  - **INCONSISTENT** (Figma): the over-limit input is drawn invalid (destructive), but the action is allowed. Use the warning tone hint, not `aria-invalid`.
- **New service** (Add service sheet) → always `review`: service row `status: 'pending'`, `visible: false` + request row type `new` + log `new` result `waiting`. Toast «sent».
- **Withdraw** (pending card, destructive alert):
  - request `withdrawn`;
  - a new service is removed from the catalog; a price change sets the service back to `live`;
  - log `withdrawn`; toast «withdrawn».
- **Delete** (declined card): removes the service row (soft delete `deletedAt`), «وتبقى بسجل التغييرات»; log `deleted`; toast «deleted». Only `declined` services can be deleted. **UNSURE**: no other delete entry is drawn.
- **Edit and resend** (declined card) → Add service sheet prefilled → new request.
- **Edit request** on a price-change card → the Edit price dialog (Figma opens Add service, flagged).
- **Nabdi's decision** isn't a portal action. Add a **dev-only** route `POST /api/actions/services/nabdi-decide { requestId, decision, reason }` (refused in production, like `pay-simulate`) so the flow can be demoed end to end:
  - approve price → `priceHalalas` = new, `status: 'live'`, log `approved`;
  - approve new → `live`, `visible: true`;
  - decline → `declined` + `nabdiReason`.
- **Bookings keep their price:** every booking/request already stores `priceHalalas` (`pricing.bookingPrice`). The New booking flow reads the catalog price at create time (`create` route: `priceHalalas: service.priceHalalas`); that doesn't change.
  - The «14 موعد تبقى بـ 350» line = count of future active bookings of that service with `priceHalalas` = old price (computed).
- **Reply-by** = `addWorkingDays(sentAt, 2)` (Sun–Thu working days; Fri/Sat skipped). Seeded rows keep the drawn 6 / 7 Rajab (D10).
- **Change log** (`/services/log`):
  - every action appends `serviceLog`; filters: period (Select «آخر 30 يوم»), service, result;
  - export «صدّر السجل» → CSV (mock download).
  - **INCONSISTENT** seed rows: Knee MRI 750 → 850 (+13.3%) shows "Approved by Nabdi". Keep it as drawn; it was a review under an older rule.
  - Add the missing 12 Jumada II duration row so detail and log agree.
- **Duration change:** applies at once to new bookings (log `duration`, applied); booked appointments keep their stored `durationMin`. **UNSURE**: no dialog is drawn (Edit service opens Edit price only).
- **Service detail:**
  - stats: bookings this month / revenue (Σ stored prices) / rating (4.8 · 64; seed value, Reviews wave later) / visible on <n> channels;
  - details; "when it can be booked" = doctors of the service's clinic and their shifts summary;
  - channel badges (the Nabdi badge is Primary Soft, never gold);
  - price breakdown via `commission.breakdown` + `allowedRange`; recent changes = last 3 log rows + «السجل كامل» → `/services/log?service=<id>`.

### 5.7 Role-only actions (flow keys, `roles.js`)
| Action | Flow | Full | Partial |
|---|---|---|---|
| Save working days, Special hours | `working-days` | admin | — |
| Add/edit/delete shift, Copy week | `staff-schedules` | admin | — |
| Save booking rules, Clinic slot length | `slot-rules` | admin | — |
| Add leave | `leave-holidays` | admin | request-only (all others): own leave only, pending |
| Approve / Decline leave, Add holiday | `leave-holidays` | admin | — (partials disabled + tooltip) |
| Resolve conflict | `schedule-conflict` | admin | — |
| Add service, Edit price, Edit/resend, Withdraw, Delete | `edit-service` | admin | coordinator `home-services`: only `visitType: 'home'` rows/requests |
| Hide/show service | `hide-service` | admin, coordinator | — |
| Read Schedule/Services | module visibility | roles with a flow in the module | Doctors see Schedule (request-only leave) and their own detail page. The receptionist sees Schedule (request-only), **not Services**: no flow there, so `hiddenModulesFor` hides it. **Check** this matches the Wave 1 permissions matrix «إضافة الخدمات وتعديل الأسعار»: receptionist none, doctor view, accountant view. View-only roles (doctor, accountant) have no flow, so the module is hidden today. **INCONSISTENT** with the matrix; suggest adding `partial: { doctor: 'read', accountant: 'read' }` to `edit-service`, so they see Services read-only |

Note on the permissions matrix vs `roles.js`: the Wave 1 matrix says doctor = view on «أيام العمل وقواعد المواعيد». `working-days` has no doctor partial. Add `partial: { doctor: 'read' }` to `working-days` and `slot-rules` so a doctor can open the tabs read-only (inputs disabled, Save hidden/disabled with the tooltip).

### 5.8 Cross-module links
| From | To |
|---|---|
| Doctor detail «افتح يومها», weekly row | Bookings › Calendar day `?view=day&date=&doctor=` |
| Review leave affected rows | Booking detail `/bookings/[id]` |
| Leave row «التفاصيل» | The staff detail page `/schedule/staff/[staffId]` (Figma links Fahad to Rim; route by id) |
| Bookings: New booking step 4, Reschedule dialog, detail slots | Slot grid now from Schedule (§9.2) |
| Bookings: Decline reason «doctor-leave» | Unchanged (Wave 2) |
| Bookings calendar Day/Week/Month | Closed days/hours from Schedule (Fri closed today) via `scheduleFor(s, {from, to})` instead of `CLOSED_WEEKDAYS`; breaks from the working-day break (§9.2) |
| Dashboard alert «تعارض في الجدول» (Wave 7) | `/schedule/staff?week=<iso>` (opens conflict) |
| Dashboard alert «انقبلت خدمة» / Services pending | `/services/pending` |
| Dashboard Empty checklist «الخدمات والأسعار» / «أيام العمل» | `/services`, `/schedule` |
| Branch switcher «ساعات العمل» (Wave 1 menu) | `/schedule?branch=<id>` |
| Case plan Add service (Wave 2) | Reads the catalog: pending/declined excluded; hidden included; min/max from the service |
| Service detail revenue, change log | Finance (Wave 5) revenue by service, read only |
| Services Empty «أضف أول خدمة» | Add service sheet |

---

## 6. Seed data

All rows below are word for word from Figma (§2 "Data seen" blocks hold the full lists). "Shown vs claimed" counts are what the lead must fill.

### 6.1 Schedule seed (Aziziyah)
**Working days** (`schedules`, branch `aziziyah`):
| Weekday | open | from | to | breakAt (30 min) | capacity |
|---|---|---|---|---|---|
| 0 Sun | true | 08:00 | 22:00 | 13:00 | 3 |
| 1 Mon | true | 08:00 | 22:00 | 13:00 | 3 |
| 2 Tue | true | 08:00 | 22:00 | 13:00 | 3 |
| 3 Wed | true | 08:00 | 22:00 | 13:00 | 3 |
| 4 Thu | true | 08:00 | 16:00 | null | 2 |
| 5 Fri | false | — | — | — | — |
| 6 Sat | true | 16:00 | 22:00 | null | 2 |

Naseem / Sharaie: not drawn. Fill them with the same pattern (Sharaie paused until 10 Rajab, which doesn't change its hours).

**Special hours:** Ramadan, Aziziyah, 1–29 Ramadan 1448 = **2027-02-08 → 2027-03-08** (from Figma's own anchors: Founding Day 15 Ramadan = 22 Feb 2027; Eid 1 Shawwal = 9 Mar 2027), opens 20:00, closes 02:00 (+1 day), capacity 2, same every day.

**Shifts** (week 4–10 Rajab = 2026-12-13 … 19; presets morning 08:00–16:00, evening 14:00–22:00, Saturday evening 16:00–22:00):
| Staff (seed id) | Sun 13 | Mon 14 | Tue 15 | Wed 16 | Thu 17 | Fri 18 | Sat 19 |
|---|---|---|---|---|---|---|---|
| Dr. Rim `u-rim` | M | M | M | M | M | closed | off |
| Dr. Fahad `u-fahad` | **leave (sick)** (D4) | E | E | E | M | closed | E-sat |
| Dr. Nouf `u-nouf` | M | M | M | M | M | closed | E-sat |
| Dr. Khalid `u-khalid` | E | E | E **+ conflicting shift at Malaz→Naseem 16:00–22:00** | E | M | closed | E-sat |
| Mona `u-mona` | M | M | M | M | M | closed | E-sat |
| Abdullah Al-Harbi `u-abdullah-h` (D3) | M | M | M | M | M | closed | E-sat |

- Claimed «6 موظفين». Only 6 drawn, and the grid shows only these 6. The other Aziziyah doctors (Majed, Faisal Al-Omari, Haifa, Sultan) have **no drawn shifts**. The grid lists every staff member of the branch with a shift or leave that week, so give them shifts too, or the slot engine closes their bookings for new offers.
- **Fill shifts for every doctor** so New booking keeps working: Majed, Faisal-O and Haifa have 66/50/58 seeded bookings, spread morning and evening.
- The footer count is then computed, not «6».
- **Previous week** (6–12 Dec, for Copy last week): seed the same pattern, so the copy result is computed. Drawn «24 دوام».

**Breaks:** the working-day break (13:00, 30 min) replaces `breaks.json` (Rim 12:00 60 min / Khalid 13:00 60 min on 10/12/13 Dec…). See §9.2.

**Leaves** (`leaves`):
| id | staff | type | from → to | status | detail |
|---|---|---|---|---|---|
| LV-1 | u-nouf | annual «إجازة سنوية» | 11–13 Rajab = 2026-12-20 → 22 | pending | reason «ظرف عائلي» / Family matter · submitted 2 Rajab (2026-12-11) «من التطبيق» / from the app · affected **6** (drawn: Rayan Al-Ghamdi Sun 11 Rajab 9:00 AM, Lama Al-Zahrani Sun 10:30 AM, Yazan Al-Shammari Mon 12 Rajab 4:00 PM + 3) |
| LV-2 | u-mona | emergency «إجازة اضطرارية» | 25 Rajab = 2027-01-03 | pending | note «موعد بالمستشفى الصبح»; no bookings |
| LV-3 | u-rim | annual | 18–22 Rajab = 2026-12-27 → 31 | approved | 9 moved → cover u-nouf (Figma), handling move |
| LV-4 | u-fahad | sick «إجازة مرضية» | 4 Rajab = 2026-12-13 (D4) | approved | 4 moved |
| LV-5 | u-rim | sick | 2 Jumada II 1448 (≈ 2026-11-13, compute) | approved → «انتهت» | history |

- **Seed bookings the counts need (Figma claims vs seed):**
  - LV-1 needs 6 bookings of Nouf on 20–22 Dec. The seed has **0**. Add 6, with the 3 named patients (new patient rows; none exist).
  - LV-3 needs 9 bookings that were moved Rim → Nouf on 27–31 Dec. The seed has 0 for Rim and Nouf there. Add 9 Nouf bookings with activity `moved` from u-rim.
  - **Clinic mismatch:** Rim (internal medicine) → Nouf (dental) is clinically odd under D1. Recommend the cover is **Dr. Majed Al-Otaibi** (same clinic `cl-az-int`); log the difference. LV-1 cover likewise → same-clinic dental doctor. The seed has only Nouf in dental at Aziziyah (claimed 4 dentists) → fill a 2nd dentist from the 16 filled users or keep «Dr. Rim» as drawn (D1).
- **Holidays** (`holidays`, all branches):

| name AR / EN | Hijri | Gregorian ISO | mode | erOpen |
|---|---|---|---|---|
| يوم التأسيس / Founding Day | 15 Ramadan 1448 | 2027-02-22 | closed | false |
| عيد الفطر / Eid al-Fitr | 1–4 Shawwal 1448 | 2027-03-09 → 12 | closed | **true** |
| عيد الأضحى / Eid al-Adha | 9–13 Dhu al-Hijjah 1448 | 2027-05-15 → 19 | short | false |

- Verify every Hijri ↔ Gregorian pair with `Intl … islamic-umalqura` at seed time and log any ±1 day. **Watch:** 2027-02-22 is a Gregorian anniversary; if Umm al-Qura gives a different Hijri day, keep the Gregorian date.

**Booking rules** (`bookingRules`, Aziziyah): see §5.3 values. Policy text is word for word in §2.3. Naseem/Sharaie copy the same values (not drawn).

### 6.2 Services seed (catalog)
Claimed: **32 services · 6 categories · 27 visible · 5 hidden · 2 waiting · 1 declined**. Drawn: 9 rows (§2.6 "Data seen").

Categories (Figma): كشف واستشارة / Consultation · أسنان / Dental · أشعة / Imaging · مختبر / Lab · علاج طبيعي / Physiotherapy · رعاية منزلية / Home care.

Map onto the 16 Wave 2 rows (keep the ids; Wave 2 bookings/cases reference them):
| Figma row | Seed id | Change |
|---|---|---|
| كشف جلدية / Dermatology consultation 15 min 250.00 Live, visible | **new** `svc-derm-consult` (clinic `cl-az-derm`, branchIds aziziyah + naseem (Malaz→Naseem, D2)) | log: 240.00 → 250.00 on 4 Rajab 10:12 by Sarah (applied); duration 20 → 15 on 12 Jumada II |
| كشف أطفال / Pediatrics consultation 20 min 200.00 | `svc-peds-visit` (was 180.00 / 30 min, «كشف أطفال» / "Paediatrics visit") | price 20000, duration 20, EN name → "Pediatrics consultation". Bookings keep 18000 / 30 |
| تنظيف أسنان / Teeth cleaning 40 min 350.00 price-review → 450.00 | `svc-dent-clean` (was 250.00 / 45) | price 35000, duration 40, status `price-review`, request SR-2. Wave 2 bookings/request NB-B-4824 keep 250.00 (consistent with "booked keep their price"). «14 موعد تبقى بـ 350» is computed; the seed has 5 bookings at 250 → it shows the computed count (or add future 350.00 bookings if the lead wants 14) |
| رنين مغناطيسي للركبة / Knee MRI 45 min 850.00 | `svc-rad-knee-mri` (30 min) | duration 45; log 750 → 850 on 25 Jumada II by Abdullah «اعتمدها نبضي». The case NB-C-2207 line keeps its stored price |
| تحليل صورة دم كاملة / CBC 10 min 60.00 Lab | **new** `svc-lab-cbc` | clinic: none in seed (no lab clinic) → `clinicId: null`, category lab. **UNSURE** |
| جلسة علاج طبيعي / Physiotherapy session 45 min 180.00 Live, **hidden** | **new** `svc-pt-session` (keep knee/back/rehab rows live for the Wave 2 case) | `visible: false`; log hidden 29 Jumada II 4:15 PM by Sarah |
| زيارة تمريض منزلية / Home nursing visit 60 min 300.00 home | **new** `svc-hhc-nursing` (clinic `cl-az-hhc`) | log duration 45 → 60 on 27 Jumada II |
| محلول وريدي بالبيت / IV drip at home 45 min 220.00 pending | **new** `svc-hhc-iv` | `status: 'pending'`, visible false, request SR-1 (sent 2 Rajab 11:20 AM by Sarah, reply by 6 Rajab), Nabdi specialty «التمريض» / Nursing, branches Aziziyah · Al Naseem. **INCONSISTENT**: Naseem has home care off |
| فلورايد للأطفال / Fluoride for children 20 min 120.00 declined | **new** `svc-dent-fluoride` | `status: 'declined'`, request SR-3 (sent 28 Jumada II, declined 1 Rajab 2:40 PM, reason «نبضي: السعر أعلى من المعتاد بالمنطقة، المعتاد من 80 إلى 100 ر.س.») |

- 16 existing + 6 new = 22 → **fill 10 more** (e.g. dental filling exists; add ENT, eye, cardiology consults, X-ray, lab panels, home physio…). Mark them `filled: true`.
- Hidden rows: only physio, IV (pending) and fluoride (declined) are drawn → hide **2 more** filled/live rows to reach 5 hidden.
- Sanity: 27 visible + 5 hidden = 32; waiting 2 = IV (pending) + Teeth cleaning (price-review, still visible).

**Requests** (`serviceRequests`): SR-1 new IV, SR-2 price teeth 350 → 450 (+28.6%, reason «تغيّر سعر المواد» / Supply costs went up, sent 3 Rajab 9:05 AM by Abdullah, reply by 7 Rajab), SR-3 declined fluoride.

**Change log** (`serviceLog`): the 7 drawn rows (§2.8) + the 12 Jumada II duration row. Times are Riyadh (+03:00). Dates: 4 Rajab = 2026-12-13, 3 Rajab = 12-12, 2 Rajab = 12-11, 1 Rajab = 12-10, 29 Jumada II = 12-09, 27 Jumada II = 12-07, 25 Jumada II = 12-05, 12 Jumada II = 11-22 (verify with Umm al-Qura; Jumada II 1448 starts ≈ 2026-11-11).

**Service detail stats (Dermatology):** bookings this month 86 (+12), revenue 21,500.00, rating 4.8 · 64. The seed has **0 derm bookings**. Either compute (→ 0) or add a `stats` seed block on the service (`stats: { bookingsMonth: 86, bookingsDelta: 12, rating: 4.8, ratingCount: 64 }`) used until Finance/Reviews exist. Recommend the seed block, marked demo.

**People on Services:** Dr. Rim Al-Shehri (Sun–Thu 8 AM–4 PM) and Dr. Sultan Al-Nufaie (Sat 4–10 PM) offer derm. Under D1 Rim is internal medicine → "When it can be booked" lists the **derm clinic's doctors** (`u-sultan` + whoever the lead adds, e.g. Dr. Rim Al-Zahrani from the Clinics page). Senders: Sarah (admin), Abdullah Al-Harbi (receptionist: role clash, §0.2-7).

### 6.3 Shown vs claimed
| Thing | Claimed | Drawn | Seed today | Gap |
|---|---|---|---|---|
| Staff on the Aziziyah grid | 6 | 6 | 22 Aziziyah users | shifts for every doctor the bookings use |
| Weekly hours | 228 | — | — | computed (254 for the drawn 6) |
| Approx slots | 194 | — | — | computed |
| Leave requests | 4 + 1 history | 4 | 0 | 5 rows |
| Bookings affected by LV-1 | 6 | 3 named | 0 | 6 bookings + 3 patients |
| Bookings moved by LV-3 | 9 | 0 | 0 | 9 bookings |
| Holidays 1448 | 3 | 3 | 0 | 0 |
| Services | 32 | 9 | 16 | +6 drawn-new, +10 filled |
| Categories | 6 | 6 | `group` (7 clinic groups) | add `category` |
| Change log rows | 7 (+1 from detail) | 7 | 0 | 8 |
| Derm bookings this month | 86 | — | 0 | stats seed block |

### 6.4 Conflicts with existing seed (users / clinics / bookings)
| # | Figma B | Seed / file A | Recommendation |
|---|---|---|---|
| C1 | Rim = Dermatology, consultant dermatologist, 15-min | u-rim internal medicine (`cl-az-int`), EN "Reem", A shows «كشف باطنة · د. ريم الشهري» | Seed wins (D1). EN name: A uses "Reem", B uses "Rim": use the seed "Reem" everywhere |
| C2 | Fahad = Internal medicine | u-fahad paediatrics | Seed wins |
| C3 | Nouf = Pediatrics | u-nouf dental | Seed wins |
| C4 | Khalid = Dentistry | u-khalid orthopaedics | Seed wins |
| C5 | Mona = Nursing on the Aziziyah staff grid | u-mona field practitioner (home care) | OK: show her with title «ممارسة ميدانية» or «تمريض»; she can have clinic shifts |
| C6 | Abdullah Al-Harbi (Reception) | not in seed | D3 swap u-yousef |
| C7 | Dr. Sultan Al-Nufaie (Dermatology) | not in seed | D3 swap u-asma |
| C8 | Malaz branch | not a branch | D2 → Al Naseem |
| C9 | Fahad sick today | 7 Wave 2 items today | D4 |
| C10 | Rim morning-only shifts | Rim bookings 2:00 PM (Omar NB-B-4818), 4:00 PM (Hind request NB-B-4821), Mon 5:30 PM | Keep bookings; give Rim **morning + evening** shifts on Sun/Mon so they sit inside a shift (recommended), or accept them outside. Figma's Rim page shows only morning |
| C11 | Teeth cleaning 350 (B) | 250 (A, seed, NB-B-4824, NB-B-4813…) | Catalog 350 (B); bookings keep 250 |
| C12 | Pediatrics consultation 200 / 20 min | 180 / 30 | Catalog 200 / 20; bookings keep 180 / 30 |
| C13 | Knee MRI 45 min | 30 min | 45; NB-C-2207 unaffected (stored) |
| C14 | Dr. Rim Al-Zahrani (Settings › Clinics, derm staff line) vs Dr. Rim Al-Shehri | WAVE1_MAP §4.3 already flagged | Keep both names: Al-Zahrani = derm (new user only if the lead wants a 2nd derm doctor), Al-Shehri = internal medicine |
| C15 | Cover doctor choice in Review leave «ننقلها لد. ريم الشهري» for Nouf | Under D1 Rim isn't dental | Cover computed (same clinic); the drawn copy is a template «ننقلها لد. <name>» |

### 6.5 Existing bookings that fall outside the new schedule (kept as they are, D6)
Computed against the Aziziyah working days (Sun–Wed 8–22, break 13:00–13:30, Thu 8–16, Sat 16–22) and the step grid. **None is moved.** New offers just skip these times.
| Booking | Doctor | When | Why outside |
|---|---|---|---|
| NB-B-4568 (confirmed) | Nouf | Sun 13 Dec 1:00 PM | inside the 1:00 PM break |
| NB-B-4813 (confirmed) | Nouf | Mon 14 Dec 1:00 PM | inside the break |
| NB-B-4589 (confirmed) | Nouf | Sat 19 Dec 3:00 PM | Sat opens 4:00 PM |
| NB-B-4818 (Omar, confirmed), NB-B-4821 (Hind, request 4:00 PM), Rim Mon 5:30 PM | Rim | Sun/Mon afternoon | outside Rim's drawn morning shift (C10) |
| NB-B-4563 10:20, NB-B-4567 10:35 | Fahad, Rim | Sun | off the 25-min step grid (8:00, 8:25, 8:50, 9:15, 9:40, 10:05, 10:30…) |
| Wave 2 grid times (9:30, 10:00, 11:00, 16:30, 17:00…) | all | — | most are off the 25-min step; this only matters for **new** offers. Wave 2's 13 bookings outside the old fixed grid (08:00–08:30, 10:20, 10:35, 12:00–15:00) were already outside |

- **Consequence:** `offeredSlot` must accept only grid times from the new engine. The Wave 2 unit tests that book 09:30 / 16:30 (`tests/unit/routes.test.js`) need their times updated, or the scratch store must seed a schedule whose grid contains them. **Lead: update those tests in the plumbing step.**

---

## 7. Flow chains + end-to-end acceptance

### 7.1 Chains
1. **Working hours:** `/schedule` → change Thu «إلى» to 6:00 PM → «احفظ التغييرات» → toast T1 → New booking (Thu) now offers 4:00–6:00 PM slots; existing Thursday bookings unchanged.
2. **Special hours:** Working days «أضف فترة» → dialog → save (toast T1) → a date in the period shows 8 PM–2 AM slots.
3. **Shift:** `/schedule/staff` → «أضف دوام» → Khalid, Tue 6 Rajab, Evening → warning (other branch 4 PM) → «احفظ الدوام» → Resolve conflict → option 1 → toast T7 → grid chip no longer «تعارض»; 2 later bookings moved to a same-clinic doctor.
4. **Copy week:** next week (empty) → Empty state «انسخ الأسبوع اللي قبل» → alert → «انسخ» → toast T8 «انتسخ الأسبوع / <n> دوام انضاف» → grid filled.
5. **Rules:** `/schedule/rules` → slot length 30 → «احفظ القواعد» → T3 → New booking grid step changes (clinics without an override).
6. **Clinic slot:** Rules «أضف عيادة» → Dental 40 → T3.
7. **Leave request (non-admin):** `?as=doctor` → Leave «أضف إجازة» → own name locked → save → pending row (toast T9). Approve/Decline disabled with the tooltip.
8. **Leave approval (admin):** row «وافق» → Review leave lists the 6 affected → move to cover → «وافق وانقل المواعيد» → T4 → row «موافق عليها · 6 مواعيد انتقلت» → those bookings show the cover doctor in Bookings › List / Detail (activity «انتقل من د. نوف»), and slots of the doctor on leave are closed (`reason: 'leave'`).
9. **Leave decline:** «ارفض» → reason → «ارفض الطلب» → T5 → row «مرفوضة».
10. **Holiday:** «أضف عطلة» → Eid al-Fitr 1–4 Shawwal, all branches, closed, ER open → info «فيه <n> موعد…» → save → T6 → a card appears; New booking on 1 Shawwal shows the day closed.
11. **Service price ≤ 15%:** `/services` row ⋯ «عدّل السعر» → 260.00 → success alert + «+4%» + «227.50» → «احفظ السعر» → toast price → row 260.00 Live; log «السعر من 250.00 إلى 260.00 ر.س · طبّق على طول»; existing bookings keep their price; a new booking created after it stores 260.00.
12. **Service price > 15%:** 300.00 → warning + «+20%» → reason required → «أرسل للمراجعة» → toast review → status «تعديل سعر بالمراجعة», still bookable at 250.00 → Pending review card with timeline → (dev) nabdi-decide approve → 300.00 Live, log «اعتمدها نبضي».
13. **New service:** «أضف خدمة» → sheet → «أرسل للمراجعة» → toast sent → row «بانتظار المراجعة», Visible switch disabled, not in New booking / case plan → Pending card → Withdraw → toast withdrawn (row gone, log kept).
14. **Hide/show:** Visible switch off → Hide alert → «اخفها» → toast hidden → not «visible» (still in front-desk New booking and the case plan).
15. **Declined service:** card «عدّل وأرسل من جديد» → sheet prefilled → resend; or «احذفها» → toast deleted.

### 7.2 Acceptance (brief "done when": *Leave approval moves affected bookings; the 15% price rule works*)
1. Seed reset (`/api/dev/reset`).
2. As admin at Aziziyah open `/ar/schedule/leave`: 2 pending, LV-1 «6 مواعيد تتأثر».
3. Approve LV-1 with move:
   - the 6 bookings now have the cover doctor (same clinic) in `/ar/bookings/list`, with activity rows and notified channels;
   - Nouf's 20–22 Dec slots in New booking show closed «إجازة»;
   - the row reads approved + «6 مواعيد انتقلت».
4. Repeat with a fresh reset using «نلغيها ونرجّع المبلغ»: the bookings are cancelled with an auto refund record.
5. Open `/ar/services`:
   - Dermatology 250.00 → 287.50 applies at once;
   - → 287.51 goes to review (boundary);
   - 300.00 → review; the price stays 250.00 for new bookings until approved;
   - every change appears in `/services/log`;
   - an existing booking's `priceHalalas` never changes.
6. Wave 2 regression:
   - New booking and Reschedule still work, with slots now from the schedule;
   - the case plan Add service still lists the physio / MRI / ortho rows with their ranges;
   - `npm test` is green, including new Vitest suites for `availability.dayPlan`, the leave-affected computation, `priceChangeDecision` boundaries (already present) and `addWorkingDays`.
7. AR/EN at 1440/768 match the frames (Playwright), with the documented differences (§0.2) listed in the report.

---

## 8. DS gaps (don't invent; report to the design chat)
| Need | Where | Status |
|---|---|---|
| **Multi-select** (Branches «العزيزية · النسيم») | Add service sheet | **Gap.** The DS has Select (single) and Command. Build it as Popover + Command + Checkbox rows (DS parts) showing the joined value in a Select-styled trigger, and report it |
| **Time-of-day picker** | Working days from/to/break, Add shift, Special hours | Drawn as **Select** with time options; use `ui/select` (via `responsive-select`). No gap |
| Date Field long Hijri value («الثلاثاء 6 رجب 1448») | All date fields | `nabdi/date-field` + shared Hijri Date Picker; check the display format. The DS description says dd/mm/yyyy, but Figma shows the long form. **Report** |
| Time Slot at h26 / Booked without strikethrough | Doctor detail today's slots | Use the DS `time-slot` as is (100×40, Booked struck). **Report** the Figma override |
| Shift chip / staff week grid | Staff schedules | Built in Wave 0 (`shift-chip.jsx`, `staff-week-grid.jsx`) |
| Mini status timeline (dot + label + caption) | Pending review cards | Reuse `visit-timeline.jsx` (Wave 0 composition) if its API fits; else a local composition from DS tokens |
| Compare tiles (two soft boxes) | Resolve conflict | Composition (Card-like divs with info-soft / destructive-soft) |
| Holiday card | Leave tab | Card composition (equal height, badge at the foot) |
| Reminder chips (info-soft pill + icon) | Booking rules | Composition. Not the Badge component; Badge Soft Info would fit and is preferred. **Report** |
| Leave table with stacked 768 rows | Leave tab | `data-table` + the Wave 2 stacked-row pattern (`list-row`) |
| Week summary "money rows" | Working days side card | `summary-box.jsx` (Wave 0) |
| Change-log result badges, status badges | Services | `ui/badge` tones; add a `SERVICE_STATUS_BADGE` map in the domain |
| Price breakdown card | Service detail | `nabdi/order-summary.jsx` or `summary-box` with `commission.breakdown` |
| Currency input | Edit price / Add service | Figma draws a plain Input with «(ر.س)» in the label. Use `ui/input` (inputMode decimal) as drawn; `nabdi/currency-input` exists if the user prefers. **Report** |
| Pagination | My services | `nabdi/pager.jsx`; compute pages (8 per page → 4 pages for 32) |

No gold anywhere: the Nabdi channel badge is Primary Soft, warnings are amber `warning`.

---

## 9. Suggested split + exact schemas

### 9.1 Step 1: lead plumbing (main chat only)
1. **Seed** `scripts/seed/schedule.mjs` (new) → `schedules`, `specialHours`, `shifts`, `leaves`, `holidays`, `bookingRules`. Extend `scripts/seed/bookings.mjs` (or a new `services.mjs`):
   - services merge (§6.2), `serviceRequests`, `serviceLog`;
   - the extra bookings/patients for LV-1/LV-3;
   - D3 user swaps in `core.mjs`.
2. Add every new collection to `COLLECTIONS` in `lib/server/repo.js` + `data/seed`.
3. **Domain** (pure, unit-tested):
   - `src/lib/domain/availability.js`: `dayPlan`, `slotTimes`, `hourCapacityLeft`, `affectedBookings(rows, {staffId, from, to, branchId})`, `shiftConflicts(shifts)`, `weekTotals`;
   - `src/lib/domain/services.js`: `SERVICE_STATUS`, `serviceStatusBadge`, `addWorkingDays`, `applyPriceDecision`, `rebaseRange`;
   - extend `pricing.js` only if needed (keep its API).
4. **Server reads:**
   - `src/lib/server/schedule.js`: `requireSchedule(s)`, `workingDaysFor(s, {branchId})`, `staffWeekFor(s, {branchId, weekStart})`, `rulesFor(s, {branchId})`, `leavesFor(s, {status})`, `holidaysFor(s)`, `staffDetail(s, id)`, `scheduleContext(rowsets, {branchId})`;
   - `src/lib/server/services.js`: `requireServices(s)`, `catalogPage(s, {q, category, visitType, page})`, `serviceStats(s)`, `pendingFor(s)`, `logFor(s, {from, serviceId, result})`, `serviceDetail(s, id)`.
5. **Actions:**
   - `POST /api/actions/schedule/<name>`: `save-working-days`, `save-special-hours`, `delete-special-hours`, `save-shift`, `delete-shift`, `copy-week`, `resolve-conflict`, `save-rules`, `save-clinic-slot`, `add-leave`, `approve-leave`, `decline-leave`, `add-holiday`.
   - `POST /api/actions/services/<name>`: `add`, `edit-price`, `hide`, `show`, `withdraw`, `delete`, `resend`, `nabdi-decide` (dev only), `export-log` (GET, CSV).
   - Reuse the `bookingRoute` pattern (generalise to `actionRoute(flow, handler, {need})` in `booking-actions.js` or a new `actions.js`; keep `bookingRoute` as an alias).
   - Error keys: `invalidBody`, `forbidden`, `notFound`, `conflict` (409, shift overlaps), `coverBusy` (409), `notPending` (409), `outOfRange` (422), `reasonRequired` (422), `wrongStatus`.
6. **The Schedule → slots change** (§9.2) + calendar closed-days + breaks, and the Wave 2 test updates.
7. i18n skeleton `messages/{ar,en}/schedule.json` + `services.json` sub-objects per builder (as Wave 2).
8. `roles.js` additions (§5.7: read partials) and `routes.js` icon/actions fixes (§1.3).
9. Write `docs/WAVE3_PLUMBING.md` with D1–D11 settled.

### 9.2 Slots: Schedule becomes the source (exact change)
**Today** (`lib/server/bookings.js`): `SLOT_TIMES` (9:00–11:30, 16:00–18:30), `CLOSED_WEEKDAYS = [5]`, `isClosedDay(date)`, `slotGrid(rows, now, {doctorId, date, durationMin, ignoreId})`, `offeredSlot(rows, now, …)`, `slotsFor`, `slotsForDays`. The `create`/`reschedule` routes call `isClosedDay` + `offeredSlot`. The calendar's `calendar-data.js` has its own `CLOSED_WEEKDAYS`. `breaksFor` reads `breaks.json`.

**New:**
```
// domain/availability.js (pure)
dayPlan(ctx, { date, doctorId, clinicId }) → {
  closed: bool, reason: null|'closed'|'holiday'|'leave'|'no-shift',
  windows: [{ from: 'HH:MM', to: 'HH:MM' }],      // shift ∩ branch hours (or special period) − break
  stepMin, bufferMin, capacityPerHour, breaks: [{ from, to }]
}
ctx = { branchDay: schedules[branch].days[weekday], special, holiday, leave, shifts, rules }
slotTimes(plan, durationMin) → ['08:00', '08:25', …]   // start + durationMin ≤ window end
```
- `slotGrid(rows, now, {doctorId, date, durationMin, ignoreId, channel}, ctx)` keeps its **return shape** `{date, closed, reason, morning, evening}`: morning = starts before 12:00, evening = the rest (the TimeSlotPicker groups). Each slot is `{time, startsAt, disabled, reason: 'booked'|'past'|'full'|'notice'|'window'|null}`.
- `offeredSlot(rows, now, opts, ctx)` uses the same grid. `slotsFor`/`slotsForDays` read `schedules`, `shifts`, `leaves`, `holidays`, `specialHours`, `bookingRules`, `users` (clinicId) **once** with bookings + requests (keep the one-read rule from the Wave 2 review), then build ctx per date.
- `isClosedDay(date)` → `closedReason(ctx, date, doctorId)`. The create/reschedule `closedDay` check uses it (keep the `closedDay` error key; add `onLeave` 422 and `holiday` 422 or fold them into `closedDay` with a `reason`).
- Remove `SLOT_TIMES` / `CLOSED_WEEKDAYS` exports, or keep them deprecated for tests only.
- **Calendar:** `calendar-data.js` gets `closedWeekdays` + day hours from `workingDaysFor` (Fri closed stays as the data). The grid's visible range is 8 AM–7 PM (Wave 1 decision). **UNSURE:** with hours to 10 PM the Day/Week grid should extend to the branch's latest close; keep 8–7 if the lead wants pixel parity with file A.
- **Breaks:** `breaksFor(s, {from, to, doctorId})` returns the computed break per doctor-day with a shift (13:00, 30 min on Sun–Wed), merged with `breaks.json` rows as extra one-off breaks. Rewrite the `breaks.json` seed to the schedule's break, or empty it. Its shape `{id, branchId, doctorId, startsAt, durationMin}` is unchanged, so the Day view keeps working.
- **Wave 2 data that sits outside the new grid** stays (§6.5); `slotTaken` still sees it, so those times stay blocked.
- **Tests:** add unit tests for `dayPlan` (closed Fri, holiday, leave, no shift, break split, special hours crossing midnight, clinic override step, capacity full). Update `routes.test.js` slot times to on-grid times (e.g. Sun 8:00/8:25, or a dental 40-min step).

### 9.3 Services catalog ownership (schema merge, back-compatible)
`services.json` row, **after Wave 3** (new fields bold; existing ones kept for Wave 2):
```
{
  id, branchId,                      // kept: first branch, Wave 2 scope filter
  **branchIds: ['aziziyah', …]**,    // Figma "Branches"; inScope for services = branchIds ∩ scope
  clinicId,                          // kept (null allowed for Lab)
  name: {ar, en}, group: {ar, en}, sub, kind,   // kept (case-plan search / grouping)
  **category: 'consult'|'dental'|'imaging'|'lab'|'physio'|'home-care'**,
  **nabdiSpecialty: {ar, en}**, **visitType: 'clinic'|'home'**, **description: {ar, en}|null**,
  durationMin, priceHalalas,          // the LIVE list price (new bookings read it)
  minHalalas, maxHalalas,             // case-plan allowed range (Wave 2 withinLineRange)
  **status: 'live'|'price-review'|'pending'|'declined'**,
  approved,                           // kept, DERIVED on every write: status ∈ {live, price-review}
  **visible: true|false**, **pendingRequestId: null|'SR-…'**,
  **stats: {bookingsMonth, bookingsDelta, rating, ratingCount}|undefined**,  // demo only
  **createdAt, updatedAt, deletedAt: null**, filled?
}
```
- `servicesFor` (Wave 2) keeps working: `approved !== false` excludes pending/declined. Also exclude `deletedAt`.
- **Range re-base** when a price goes live (apply or Nabdi approve): `rebaseRange(oldPrice, newPrice, {min, max})` = scale min/max by newPrice/oldPrice, rounded to the halala, then clamp so min ≤ newPrice ≤ max. Existing case lines keep their stored min/max (Wave 2 lines copy them).
- For the drawn rows whose seed price changes (peds 180 → 200, teeth 250 → 350): re-base at seed time.

`serviceRequests`:
```
{ id: 'SR-1', serviceId, branchId, type: 'new'|'price',
  fromHalalas: null|int, toHalalas: int, changePct: null|number, reason: {ar,en}|string|null,
  proposed: { name, category, nabdiSpecialty, visitType, durationMin, priceHalalas, branchIds }|null,   // new
  sentBy: userId, sentAt, replyBy: 'YYYY-MM-DD',
  status: 'pending'|'approved'|'declined'|'withdrawn', decidedAt: null, nabdiReason: {ar,en}|null }
```
`serviceLog`:
```
{ id, at, serviceId, serviceName: {ar,en},        // snapshot, survives delete
  kind: 'price'|'new'|'hidden'|'shown'|'duration'|'withdrawn'|'deleted'|'approved'|'declined',
  from: int|string|null, to: int|string|null, by: userId,
  result: 'applied'|'waiting'|'approved'|'declined'|'hidden'|'shown'|'withdrawn'|'deleted' }
```
Result badge copy (from the log frame): «طبّق على طول» / Applied at once · «بانتظار نبضي» / Waiting for Nabdi · «اعتمدها نبضي» / Approved by Nabdi · «رفضها نبضي» / Declined by Nabdi · «انخفت» / Hidden. Exact strings are in §2.8.

### 9.4 Schedule collections
```
schedules:    { id: 'wd-<branch>', branchId, days: [{ weekday: 0..6, open, from: 'HH:MM', to: 'HH:MM', breakAt: 'HH:MM'|null, breakMin: 30, capacityPerHour }], updatedAt, updatedBy }
specialHours: { id, branchId, name: {ar,en}, from: 'YYYY-MM-DD', to, opens: 'HH:MM', closes: 'HH:MM', overnight: bool, capacityPerHour, sameEveryDay: true }
shifts:       { id, branchId, staffId, date: 'YYYY-MM-DD', kind: 'morning'|'evening'|'custom', from, to, repeatId: null|string, createdBy, createdAt }
bookingRules: { id: 'rules-<branch>', branchId, slotMin: 20, bufferMin: 5, clinicSlotMin: { [clinicId]: 40 }, windowDays: 30, minNoticeMin: 120,
                sameDay: true, waitlist: true, noShowAfterMin: 15, autoRelease: true, blockAfterNoShows: { on: false, count: 3 },
                freeCancelHours: 6, lateFeeHalalas: 5000, policy: {ar,en}, confirm: 'auto'|'review', reviewReplyMin: 30,
                reminders: [{ before: 'P1D', channel: 'sms' }, { before: 'PT2H', channel: 'whatsapp' }] }
                // channels live in branches[].channelsOff (D11)
leaves:       { id, branchId, staffId, type: 'annual'|'sick'|'emergency', from, to, fromTime: null|'HH:MM',
                reason: {ar,en}|string|null, note: string|null, submittedAt, via: 'app'|'portal', requestedBy,
                status: 'pending'|'approved'|'declined', decidedBy, decidedAt, declineReason,
                handling: null|'move'|'patient-picks'|'cancel-refund', coverId: null|userId,
                affectedIds: [], movedCount: int }         // 'ended' is derived (to < today)
holidays:     { id, name: {ar,en}, from, to, branchIds: 'all'|[...], mode: 'closed'|'short', shortHours: {from,to}|null, erOpen, createdBy, createdAt }
```
Booking additions (back-compatible): `notice: null|{kind:'pick-new-time', at, channels}`, `cancelReason`, `refund`, activity kinds `moved` / `notice`. Add `moved` to the Wave 2 activity copy.

### 9.5 Step 2: parallel builders (each owns only these folders)
| Builder | Owns | Builds |
|---|---|---|
| **A · Schedule week** | `src/app/[locale]/(app)/schedule/page.jsx`, `schedule/staff/page.jsx`, `schedule/rules/page.jsx`, `src/components/portal/schedule/{working-days,staff,rules,overlays/{shift-sheet,conflict-dialog,copy-week-alert,special-hours-dialog,clinic-slot-dialog}}/*`, i18n `schedule.{workingDays,staff,rules,dialogs.{shift,conflict,copyWeek,specialHours,clinicSlot},toasts.week}` | §2.1–2.3, overlays 3.1, 3.5–3.8, toasts T1–T3, T7, T8 |
| **B · Leave + doctor** | `schedule/leave/page.jsx`, `schedule/staff/[id]/page.jsx`, `src/components/portal/schedule/{leave,staff-detail,overlays/{review-leave,decline-leave,add-leave,add-holiday}}/*`, i18n `schedule.{leave,detail,dialogs.{reviewLeave,declineLeave,addLeave,addHoliday},toasts.leave}` | §2.4–2.5, overlays 3.2–3.4, 3.9, toasts T4–T6, T9; Schedule states |
| **C · Services** | `src/app/[locale]/(app)/services/**`, `src/components/portal/services/**`, i18n `services.*` | §2.6–2.9, overlays 3.10–3.16, 6 toasts, states |

Lead keeps: `lib/**`, `app/api/**`, seeds, `messages` skeleton, `routes.js`, `roles.js`, Bookings files touched by the slots change, and tests. Builders ask the lead for any change there.

Connect step: cross-module links (§5.8), the Dashboard alert targets, the branch-menu «ساعات العمل» link, then Playwright AR/EN × 1440/768 for the 9 routes + overlays.
