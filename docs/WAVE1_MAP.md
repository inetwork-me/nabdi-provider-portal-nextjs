# Wave 1 map: Foundation (read-only survey, 2026-12-14)

Scope: the shell, routes, page tops, Empty/Loading/Error states and the core seed data that Wave 1 needs. Component internals are in `WAVE0_DS_MAP.md` and are not repeated here.

Sources:
- Portal files: A `WZGuyPZFRyksd2LHFG5gAY` (Dashboard 5:3, Bookings + Cases 5:2), B `3jPeXmDynM5uXdatzI7m7Y` (Schedule 2003:2, Services 2003:3, Home care 2003:4), C `WgW8TmYfbGcn6XhGnMy2Ux` (Finance 2002:2, Reviews 2002:3, Settings + Notifications + Help 2002:4).
- Method: get_metadata, get_screenshot, and get_design_context in a few places.
- Brief §5b–§8 and `docs/DESIGN_LOG.md`.

Notation:
- `a / b` = AR / EN.
- Frame ids are listed as "1440 / 768". EN frames are listed separately where known.
- **FIGMA** = the design differs from the brief and the design wins.
- **UNSURE** = not verified or ambiguous. The lead decides.
- **INCONSISTENT** = Figma contradicts itself. A suggested fix is given.

`DEMO_TODAY` = Sun 4 Rajab 1448 / 13 Dec 2026.

---

## 1. Shell

### 1.1 Header (all pages)
| Slot (from the start side) | AR | EN | Notes |
|---|---|---|---|
| Breadcrumb | see §2 | see §2 | chevron separators; last crumb `text-foreground` semibold, others muted |
| Status pill + Switch | «تستقبل حجوزات» (green dot) | Accepting bookings | Paused = «الحجوزات موقّفة» / Bookings paused (warning). Clicking it opens the Pause dialog (§1.4) |
| Search (⌘K) | «دوّر على مريض، حجز أو فاتورة» | Search patients or bookings | **hidden at 768** |
| Language button (globe icon, outline) | «English» | «العربية» | goes to the same page in the other locale (§6) |
| Bell (red dot) | n/a | n/a | goes to /notifications. **UNSURE**: a popover is not drawn |
| Avatar | سع | SA | opens the User menu (§6). **INCONSISTENT**: the file A Bookings/Cases EN headers read "SO". Use SA |

768: breadcrumb · pill · language · bell · avatar, plus a hamburger that opens the overlay sidebar. **UNSURE**: the overlay sidebar shows no user card.

### 1.2 Sidebar
- Header: logo tile + «مستشفى طيبة» / Taiba Hospital, sub-line «فرع العزيزية» / Aziziyah branch. Clicking it opens the Branch switcher (§1.5).
- User card at the bottom: سارة العتيبي / مديرة النظام, or Sarah Al-Otaibi / System admin.

| Group | Item AR | Item EN | Icon (Iconsax) | Count | Route |
|---|---|---|---|---|---|
| العمل اليومي / Daily work | الرئيسية | Home | category | n/a | `/` |
| | الحجوزات | Bookings | calendar-2 | **4** | `/bookings` |
| | الجدول والتوفر | Schedule & availability | calendar-tick | n/a | `/schedule` |
| | الرعاية المنزلية | Home care | routing-2 | **3** | `/home-care` |
| الخدمات والمال / Services & finance | الخدمات والأسعار | Services & prices | tag | n/a | `/services` |
| | المالية والتسويات | Finance & settlements | wallet-money | n/a | `/finance` |
| | التقييمات | Reviews | star-1 | **2** | `/reviews` |
| النظام / System | الإشعارات | Notifications | notification | **5** | `/notifications` |
| | بيانات المنشأة | Settings | setting-2 | n/a | `/settings` |
| | المساعدة | Help | message-question | n/a | `/help` |

- **INCONSISTENT**: the file A Dashboard EN frames label Settings "Facility details". Every other EN frame says "Settings". Use **Settings**.
- Count meanings:
  - Bookings 4 = new Nabdi requests awaiting reply (Requests tab: 4 cards, KPI "Awaiting reply 4").
  - Home care 3 = visits awaiting assignment.
  - Reviews 2 = awaiting reply.
  - Notifications 5 = unread.
- **INCONSISTENT**: the Dashboard KPI shows "awaiting reply 3" while the sidebar shows 4. Derive both from the same seed, which gives 4.
- Counts are hidden on the Dashboard Empty frame (new account) and the Notifications count is hidden on the Notifications Empty frame. In other words, a count of 0 hides the badge.

### 1.3 Paused state (A 11:2092 / EN 13:10917)
- Pill reads «الحجوزات موقّفة» / Bookings paused, and the Switch is off.
- Warning banner under the header, on every page:
  - AR title «استقبال الحجوزات موقّف»
  - AR body «المرضى ما يشوفون مواعيدك في نبضي لين ترجّعه. الحجوزات المؤكدة باقية زي ما هي.»
  - EN "Bookings are paused / Patients can't see your slots on Nabdi until you resume. Confirmed bookings stay as they are."
  - Button «رجّع الاستقبال» (refresh icon) / Resume bookings
- Toasts:
  - Paused: «وقّفنا استقبال الحجوزات» / «ترجّعه من نفس الزر متى ما بغيت»; EN "Bookings paused / Resume it from the same switch anytime".
  - Resumed: «رجعنا نستقبل الحجوزات» / «مواعيدك ظاهرة للمرضى في نبضي الحين»; EN "Bookings resumed / Your slots are visible to patients on Nabdi now".

### 1.4 Pause dialog (A 11:2781 / EN 13:11528)
- Title «توقّف استقبال الحجوزات؟» / Pause bookings?
- Description:
  - AR «نوقف عرض مواعيدك للمرضى في نبضي. الطلبات اللي وصلت قبل تبقى تنتظر ردك.»
  - EN "We stop showing your slots to patients on Nabdi. Requests that already arrived still wait for your reply."
- Radio group (the first option is selected by default):

| # | AR label / hint | EN label / hint |
|---|---|---|
| 1 | لين أرجّعه بنفسي / ما يرجع إلا من نفس الزر | Until I resume it / Only from the same switch |
| 2 | لمدة ساعة / يرجع الاستقبال الساعة 11:40 ص | For 1 hour / Resumes at 11:40 AM |
| 3 | لين نهاية اليوم / يرجع بكرة الساعة 8:00 ص | Until end of day / Resumes tomorrow at 8:00 AM |

- The hint times are computed: now + 1 h, and tomorrow at 8:00 AM. The demo "now" is 10:40 AM.
- Footer: «أوقف الاستقبال» (primary) + «إلغاء» / Pause bookings + Cancel. In RTL the primary is rightmost.

### 1.5 Branch switcher (A 12:2528 / EN 13:11586)
- Heading «فروعك» / Your branches.
- Items: فرع العزيزية ✓ (current), فرع النسيم, فرع الشرائع. Each has a hospital icon.
- «كل الفروع» / All branches (category icon).
- Separator, then «إدارة الفروع» / Manage branches (setting icon). Target **UNSURE**; suggested `/settings/branches`.
- EN item labels: "Al Aziziyah branch", "Al Naseem branch", "Al Sharaie branch".
- **INCONSISTENT**: the sidebar sub-line says "Aziziyah branch" without "Al". Use "Al Aziziyah branch" everywhere.

### 1.6 Al Sharaie pause
- The Branches table shows status «متوقف مؤقتًا · يرجع 10 رجب» / Paused · back 10 Rajab (warning badge).
- Channels per branch: Sharaie's Nabdi channel is off, with «متوقف مؤقتًا في نبضي لين 10 رجب» / Paused on Nabdi until 10 Rajab.
- Branch row menu (C 2029:9179 / EN 2031:28790):
  - «عدّل الفرع» (edit) / Edit branch
  - «ساعات العمل» (clock) / Working hours
  - «وقّف الحجوزات مؤقتًا» (timer) / Pause bookings
- The branch-level pause uses the same dialog as §1.4. **UNSURE**: a branch-scoped version is not drawn. Seed it as paused until 10 Rajab 1448.

---

## 2. Routes, breadcrumbs, tabs and page actions

General rules:
- There is no title block. The last crumb is the page title.
- The tabs row carries the page actions on the end side. In LTR they read left to right as export · secondary · primary, and RTL mirrors that, so the primary is always at the far end.
- At 768 only the primary action shows, as a round icon button with the same icon.
- A detail page with no tabs keeps an actions-only row.
- **Collapsed crumb at 768** = the first crumb, then `…`, then the last crumb.

### 2.1 Dashboard `/` (A 5:3)
- Frames: 56:5028 / 56:5989. EN 61:6721 / 61:7995.
- Crumb «الرئيسية» / Home (a single crumb, at both 1440 and 768).
- Greeting row (the only page that has one):
  - «صباح الخير يا سارة» / Good morning, Sarah
  - Date line AR «الأحد 4 رجب 1448 · 13 Dec 2026 · فرع العزيزية»
  - Date line EN "Sunday 4 Rajab 1448 · 13 Dec 2026 · Al Aziziyah branch"
- Actions:
  - Primary «سجّل حضور مريض» (tick-circle) / Check in a patient
  - Outline «حجز جديد» (add) / New booking
  - 768: round tick-circle

### 2.2 Bookings (A 5:2)
| Route | Frames (1440 / 768) | Crumb AR / EN | Tabs | Actions (1440) | 768 |
|---|---|---|---|---|---|
| `/bookings` (Requests) | 17:5726 / 17:6451 · EN 33:11387 / 33:12366 | الرئيسية › الحجوزات / Home › Bookings | «الطلبات الجديدة · التقويم · القائمة · الحضور اليوم» / New requests · Calendar · List · Today's check-ins | primary «حجز جديد» (add) / New booking + export outline «تصدير» / Export | round + |
| `/bookings/calendar` (day/week/month) | day 21:6651 · week 21:7769 · month 22:7741 | same | same | same | same |
| `/bookings/list` | 18:5745 | same | same | same | same |
| `/bookings/check-ins` | 23:8286 | same | same | same. **UNSURE**: only Requests and List were verified | same |
| `/bookings/[id]` | 27:9003 | الرئيسية › الحجوزات › NB-B-4821 / Home › Bookings › NB-B-4821 (full crumb at 768 too) | none (actions-only row) | primary «سجّل حضوره» (tick-circle) / Check in + «غيّر الموعد» (calendar) / Reschedule | round tick-circle |
| `/bookings/new` | 29:9575 | … › حجز جديد / Home › Bookings › New booking | none | form footer | n/a |
| `/bookings/cases/[id]` | 37:17795 | الرئيسية › الحجوزات › الحالة NB-C-2207 / Home › Bookings › Case NB-C-2207 | none | primary «أرسل الخطة للمريض» (send) + «احفظ مسودة» | round send |
| `/bookings/cases/[id]/pay` | 37:20988 | … › الحالة NB-C-2207 › الدفع في العيادة / … › Case NB-C-2207 › Pay at clinic | none | n/a | Collapsed (see note) |

- 768 Pay crumb: AR is Collapsed as `… › الحالة NB-C-2207 › الدفع في العيادة`.
- **INCONSISTENT**: the 768 EN Pay crumb reads "Case NB-C-2207 Pay at clinic" with no separator. Apply the Collapsed rule instead.
- Route slugs follow brief §5c. Only the frames come from Figma.

### 2.3 Schedule (B 2003:2)
- Frames: 2005:55 / 2005:2939. EN 2016:6925 / 2016:7843.
- Crumb «الرئيسية › الجدول والتوفر» / Home › Schedule & availability.
- Tabs «أيام العمل · جداول الطاقم · قواعد المواعيد · الإجازات والعطل» / Working days · Staff schedules · Booking rules · Leave & holidays.

| Tab | Primary | Secondary |
|---|---|---|
| Working days | «احفظ التغييرات» / Save changes | n/a |
| Staff schedules | «أضف دوام» (add) / Add shift | «انسخ الأسبوع اللي قبل» (copy) / Copy last week |
| Booking rules | «احفظ القواعد» / Save rules | n/a |
| Leave & holidays | «أضف إجازة» (add) / Add leave | «أضف عطلة» (calendar) / Add holiday |

- Doctor detail `/schedule/staff/[id]` (2012:2994):
  - Crumb «الرئيسية › الجدول والتوفر › د. ريم الشهري» / Home › Schedule & availability › Dr. Rim Al-Shehri. Full crumb at 768.
  - **INCONSISTENT**: the EN 768 header overflows. Use the Collapsed rule.
  - Actions: «عدّل الدوام» (edit) primary + «أضف إجازة» / Edit shifts + Add leave.

### 2.4 Services (B 2003:3)
- Frames: 2017:54 / 2017:1282. EN 2023:3872 / 2023:5281.
- Crumb «الرئيسية › الخدمات والأسعار» / Home › Services & prices.
- Tabs «خدماتي · بانتظار المراجعة · سجل التغييرات» / My services · Pending review · Change log.

| Tab | Primary | Export |
|---|---|---|
| My services | «أضف خدمة» (add) / Add service | «صدّر القائمة» / Export list |
| Pending review | «أضف خدمة» | n/a |
| Change log | «أضف خدمة» | «صدّر السجل» / Export log |

- Detail `/services/[id]` (2020:2285):
  - Crumb «… › الخدمات والأسعار › كشف جلدية» / … › Dermatology consultation.
  - 768: AR shows the full crumb; EN is Collapsed "Home › … › Dermatology consultation". **UNSURE**: pick one rule. The Collapsed rule is suggested for long crumbs.
  - Actions: «عدّل الخدمة» (edit) + «اخفِ الخدمة» (eye-slash) / Edit service + Hide service.

### 2.5 Home care (B 2003:4)
- Frames: 2025:54 / 2025:1151. EN 2037:5402 / 2037:6738.
- Crumb «الرئيسية › الرعاية المنزلية» / Home › Home care.
- Tabs «التوزيع اليومي · الزيارات · خطط الرعاية · الممارسون» / Daily dispatch · Visits · Care plans · Practitioners.

| Tab | Primary | Secondary / export |
|---|---|---|
| Daily dispatch | «وزّع تلقائي» (magic-star) / Auto-assign | n/a |
| Visits | Auto-assign | «صدّر» / Export |
| Care plans | «خطة جديدة» (add) / New plan | n/a |
| Practitioners | «أضف ممارس» (user-add) / Add practitioner | n/a |

- Visit detail (2027:2910):
  - Crumb «… › الرعاية المنزلية › NB-HV-4821». 768 is Collapsed: «الرئيسية › … › NB-HV-4821» / Home › … › NB-HV-4821.
  - Actions: «بدّل الممارس» (arrow-swap) primary + «ألغِ الزيارة» (close-circle) / Change practitioner + Cancel visit.
- Care plan (2028:3478):
  - Crumb «… › عبدالرحمن العتيبي» / … › Abdulrahman Al-Otaibi.
  - Actions: «عدّل الخطة» + «وقّف الخطة» (timer) / Edit plan + Pause plan.

### 2.6 Finance (C 2002:2)
- Frames: 2003:54 / 2003:2775. EN 2011:5212 / 2011:6476.
- Crumb «الرئيسية › المالية والتسويات» / Home › Finance & settlements.
- Tabs «التسويات · الفواتير · المدفوعات والمرتجعات · الكشوف والتقارير» / Settlements · Invoices · Payments & refunds · Statements & reports.
- Action on every tab: primary «حمّل كشف» (document-download) / Download statement. 768: round download icon.
- Settlement detail (2007:2914):
  - Crumb «… › تسوية 26 جمادى الآخرة» / … › Settlement 26 Jumada II. 768 AR is Collapsed.
  - Actions: «حمّل PDF» + «عندي ملاحظة» (message-question) / Download PDF + Report an issue.
- Invoice detail (2008:3537):
  - Crumb «… › INV-1448-02415». 768 EN is Collapsed.
  - Actions: «أرسل للمريض» (send) + «استرداد» (refresh) / Send to patient + Refund.

### 2.7 Reviews (C 2002:3)
- Frames: 2012:54 / 2012:1164. EN 2017:3234 / 2017:4589.
- Crumb «الرئيسية › التقييمات» / Home › Reviews.
- Tabs (`?tab=`) «الكل · بانتظار الرد · المُبلّغ عنها» / All · Awaiting reply · Reported.
- **No page actions.**

### 2.8 Settings (C 2002:4)
- Crumb on a section page: «الرئيسية › بيانات المنشأة» / Home › Settings. **The section name is NOT in the crumb.** Each section starts with an in-content Section head (title + description + section actions).
- Exception: the Permissions sub-page (AR 1440 header 2023:3877, 768 header 2023:4599) shows «الرئيسية › بيانات المنشأة › الصلاحيات», at both 1440 and 768. It is verified in AR. **UNSURE**: the EN crumb (frame 2031:14833) was not checked; expected Home › Settings › Permissions.
- There is no tabs row. The side nav is a card 248 px wide. At 768 it becomes a «القسم» / Section Select (Menu · Sections 2030:8652, same 8 items).

| # | Route | AR | EN | Icon | AR frames | EN frames |
|---|---|---|---|---|---|---|
| 1 | `/settings` (= facility) | معلومات المنشأة | Facility info | hospital | **UNSURE** (in 2002:4) | 2031:8469 / 2031:9596 |
| 2 | `/settings/branches` | الفروع | Branches | location | n/a | 2031:10398 / 2031:11104 |
| 3 | `/settings/clinics` | العيادات والتخصصات | Clinics & specialties | health | n/a | 2031:11630 / 2031:12427 |
| 4 | `/settings/users` | المستخدمون والصلاحيات | Users & permissions | profile-2-user (layer wrongly named "setting-2") | n/a | 2031:13031 / 2031:14031 |
| 4a | `/settings/users/permissions` | (sub-page, not in the nav) | | n/a | header 2023:3877 / 2023:4599 | 2031:14833 / 2031:15835 |
| 5 | `/settings/contract` | العقد والعمولة | Contract & commission | document-text | n/a | 2031:16680 / 2031:17379 |
| 6 | `/settings/bank` | الحساب البنكي والتحصيل | Bank & collection | wallet-money | n/a | 2031:17922 / 2031:18645 |
| 7 | `/settings/notifications` | الإشعارات | Notifications | notification | n/a | 2031:19212 / 2031:20079 |
| 8 | `/settings/channels` | قنوات الحجز | Booking channels | calendar-1 | n/a | 2031:20786 / 2031:21518 |

- EN overlays start at 2031:28171 (Add branch sheet) and run to 2031:29180.
- EN states: 2031:26257 · 2031:26946 · 2031:27557.
- **UNSURE**: the route slugs are suggested. Check them against brief §5c.

Section heads:

| Section | Title / description AR | EN | Section actions |
|---|---|---|---|
| Facility | معلومات المنشأة / اللي تكتبونه هنا يطلع للمرضى في ملفكم بنبضي | Facility info / What you enter here shows to patients on your Nabdi profile | Sticky save bar: «احفظ التغييرات» + «تراجع» / Save changes + Back; «آخر تعديل: سارة العتيبي · 2 رجب» / Last edited by Sarah Al-Otaibi · 2 Rajab |
| Branches | الفروع / 3 فروع · كل فرع له ساعاته وعياداته ووحداته | Branches / 3 branches · each with its own hours, clinics and modules | «أضف فرع» / Add a branch |
| Clinics | العيادات والتخصصات / 27 عيادة في 3 فروع · الأسماء من قائمة تخصصات نبضي | Clinics & specialties / 27 clinics in 3 branches · names from the Nabdi specialty list | «أضف عيادة» / Add a clinic |
| Users | المستخدمون والصلاحيات / فريقكم اللي يدخل البوابة، وكل واحد على قد دوره | Users & permissions / Your team on the portal, each with just what their role needs | primary «ادعُ مستخدم» / Invite a user + «الصلاحيات» (shield) / Permissions |
| Permissions | الصلاحيات حسب الدور / وش يقدر يسوي كل دور. صلاحيات المدير كاملة وما تتعدل. | Permissions by role / What each role can do. The admin has full access, which can't be changed. | «احفظ» / Save + «رجّع الافتراضي» / Reset to default |
| Contract | العقد والعمولة / شروط شغلكم مع نبضي. أي تعديل يصير عن طريق مدير حسابكم. | Contract & commission / Your terms with Nabdi. Any change goes through your account manager. | «حمّل العقد» / Download contract |
| Bank | الحساب البنكي والتحصيل / وين تنزل تسوياتكم، وكيف يدفع المرضى | Bank & collection / Where your settlements go, and how patients pay | n/a (see «غيّر الحساب» in the content) |
| Channels | قنوات الحجز / من وين يحجز المرضى عندكم، ولكل فرع | Booking channels / Where patients book with you, per branch | n/a |
| Notifications | **UNSURE**: the head was not captured. Frame 2031:19212 | n/a | n/a |

### 2.9 Notifications `/notifications` (C 2002:4)
- Frames:
  - AR: 2026:5575 / 2026:6204; Unread 2026:6667 / 2026:7120
  - EN: 2031:22097 / 2031:22899; Unread 2031:23523 / 2031:24206
- Crumb «الرئيسية › الإشعارات» / Home › Notifications.
- Segmented tabs «الكل · غير المقروءة 5» / All · Unread 5 (`?tab=unread`).
- Actions:
  - Primary «علّم الكل مقروء» (tick-circle) / Mark all as read
  - Secondary «إعدادات الإشعارات» (setting) / Notification settings, which goes to `/settings/notifications`
- Day groups: «اليوم · 4 رجب» / Today · 4 Rajab; «أمس · 3 رجب» / Yesterday · 3 Rajab; «قبل كذا» / Earlier.
- Seed rows (the first 5 are unread):

| Group | Title (EN) | Meta (EN) | Row action AR / EN |
|---|---|---|---|
| Today | New Nabdi booking awaiting your reply | Salma Al-Shehri · Dermatology visit · Sun 11 Rajab 4:30 PM · 12 min left | «رد على الطلب» / Reply to request (primary) |
| Today | Home visit running late | Nawaf · visit to Munira Al-Ghamdi · 18 min late | «تابع الزيارة» / Track visit |
| Today | New 2-star review | Fahd S. · Teeth cleaning · 20 h left | «رد» / Reply |
| Today | Settlement of SAR 18,545.00 paid | Week of 26 Jumada II to 3 Rajab · Al Rajhi Bank | «شوف التسوية» / View settlement |
| Today | New refund request | Munira Al-Ghamdi · SAR 150.00 · within 2 days | «راجع الطلب» / Review request |
| Yesterday | Schedule conflict | Dr. Khalid Al-Mutairi · Tue 6 Rajab, Al Aziziyah and Al Malaz | «حل التعارض» / Resolve |
| Yesterday | Nabdi approved a new service | IV drip at home · SAR 220.00 | n/a |
| Yesterday | Sign-in from a new device | Sarah Al-Otaibi · Chrome on Windows · Riyadh | «مو أنا» / Not me |
| Earlier | Hind Al-Shammari hasn't accepted the invite yet | n/a | «أرسلها مرة ثانية» / Resend invite |
| Earlier | New in the portal | module per branch | n/a |

- The AR titles are in the screenshots of 2026:5575. **UNSURE**: they were not transcribed word for word, so read them from the frame when building.
- **INCONSISTENT**: "Al Malaz" appears in the conflict row but is not one of the 3 branches. It is the demo name in the Add branch sheet. Suggested: keep it as the 4th branch being added, or change the row to Al Naseem.
- **INCONSISTENT**: in EN, the "Notifications" item in the Settings sub-nav is not a link. Wire it anyway.

### 2.10 Help `/help` (C 2002:4)
- Frames: 2027:6668 / 2027:7307. EN 2031:24751 / 2031:25574.
- Crumb «الرئيسية › المساعدة» / Home › Help. No tabs.
- Action «كلّم الدعم» (headphone) / Contact support.
- Content:
  - Search «وش تبي تسوي؟» + most-searched chips.
  - 6 topics with article counts: الحجوزات والحالات 14 · الجدول والتوفر 9 · الخدمات والأسعار 7 · الرعاية المنزلية 11 · المالية والتسويات 10 · الحساب والإعدادات 8.
  - «جولات تعريفية» / Guided tours, with the badge «خطوة بخطوة». There are 4 tours, each with «ابدأ» / Start. These are DS-only tours (see memory/brief).
  - Top 5 questions (accordion).
  - Contact: live chat · call 920000123 · ticket.
  - My tickets: NB-T-30418 «قيد المراجعة» / In review; NB-T-30377 «انحلّت» / Solved.
- **Help has no states frame.**

---

## 3. Empty, Loading and Error states

Common pattern (every module):
- One centred Card: a 48 round icon circle (`primary-soft` bg), a title (Title), a description (Body sm, muted), then the action(s).
- Error uses a `destructive-soft` circle with a danger icon.
  - AR buttons: «جرّب مرة ثانية» (refresh, primary, rightmost) + «كلّم الدعم» (headphone, outline).
  - EN buttons: Try again + Contact support.
- **The crumb, tabs row and page actions stay visible in every state.**
- Loading = Skeleton blocks that keep the page layout.

| Module | Empty (icon · title · body · action) AR / EN | Error (title · body) AR / EN | Loading | Frame ids |
|---|---|---|---|---|
| Dashboard | see 3.1 | «ما قدرنا نجيب ملخص اليوم» · «الحجوزات والطلبات شغالة وتوصلكم عادي، بس صار خلل في عرض الملخص. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load today's summary · Bookings and requests still come in as usual; only the summary failed to load. Try again, and if it keeps happening, contact support. | 4 KPI skeleton cards, then 2 rows × 2 cards | Empty 59:6342 / EN 61:9842; Error 59:6790 / EN 61:10529 |
| Bookings | calendar-tick · «ما فيه طلبات جديدة» · «أي حجز يجيك من نبضي يطلع هنا وتقدر تقبله خلال 15 دقيقة.» · «افتح التقويم» / No new requests · Bookings from Nabdi land here. You have 15 minutes to accept. · Open calendar | «ما قدرنا نجيب الحجوزات» · «فيه مشكلة في الاتصال. تأكد من النت وجرّب مرة ثانية.» / We couldn't load bookings · There's a connection problem. Check your internet and try again. **FIGMA**: only one outline «جرّب مرة ثانية» / Try again button, no Contact support | 8 list rows (avatar circle + 2 lines) | Empty 31:11986 / EN 35:23389; Error 31:12385; Loading 31:11425 |
| Schedule (Staff tab) | calendar · «ما فيه دوامات هالأسبوع» · «المواعيد ما تنفتح للحجز إلا بعد ما تحط دوامات للطاقم. انسخ الأسبوع اللي قبل أو أضف دوام.» · «انسخ الأسبوع اللي قبل» / No shifts this week · Bookings only open once staff have shifts. Copy last week or add a shift. · Copy last week | «ما قدرنا نجيب ساعات العمل» · «صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load working hours · A connection problem. Try again; if it keeps happening, contact support. | 7 table rows; the action row shows only «أضف دوام» | Empty 2013:5964 / EN 2016:15900; Error 2013:6372 |
| Services | tag · «لسا ما أضفت خدمات» · «أضف خدماتك بأسعارها ومددها، ونبضي يراجعها خلال يومين عمل وبعدها تطلع للمرضى.» · «أضف أول خدمة» / No services yet · Add your services with prices and durations. Nabdi reviews them within 2 working days, then patients can book. · Add your first service | «ما قدرنا نجيب خدماتك» · «صار خلل بالاتصال. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load your services · A connection problem. Try again; if it keeps happening, contact support. | 8 rows; the state frames show only «أضف خدمة» (no export) | Empty 2022:3590 |
| Home care | home · «ما فيه زيارات منزلية اليوم» · «أول ما يحجز مريض زيارة منزلية من نبضي أو تضيفها أنت، تطلع هنا عشان توزعها على الممارسين.» · «شوف خطط الرعاية» / No home visits today · When a patient books a home visit on Nabdi or you add one, it shows here so you can assign it. · View care plans | «ما قدرنا نجيب زيارات اليوم» · «صار خلل بالاتصال. الممارسين يقدرون يكملون زياراتهم من تطبيقهم. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load today's visits · A connection problem. Practitioners can carry on from their app. Try again; if it keeps happening, contact support. | 4 KPI cards + a table + a side card | Empty 2034:4951 |
| Finance | wallet-money · «لسا ما عندك تسويات» · «أول ما يأكد مريض جلسته برمزه، مبلغها يدخل تسوية الأسبوع وينصرف لحسابك يوم الأحد.» · «شوف الفواتير» / No settlements yet · Once a patient confirms a session with their code, it joins the week's settlement and is paid to your account on Sunday. · View invoices | «ما قدرنا نجيب تسوياتك» · «صار خلل بالاتصال، وتحويلاتك ما تتأثر. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load your settlements · A connection problem; your transfers aren't affected. Try again, and if it keeps happening, contact support. | 4 KPI cards + 2 cards + a table | Empty 2010:6349 |
| Reviews | star-1 · «لسا ما جاكم تقييمات» · «بعد كل زيارة عن طريق نبضي، نطلب من المريض يقيّم تجربته. أول ما يوصل تقييم، يطلع لك هنا وتقدر ترد عليه.» · «شوف ملفك في نبضي» / No reviews yet · After every visit through Nabdi, we ask the patient to rate it. As soon as a review comes in, it shows here and you can reply. · View your Nabdi profile | «ما قدرنا نجيب التقييمات» · «صار خلل بالاتصال، والتقييمات والردود محفوظة. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load your reviews · A connection problem; reviews and replies are safe. Try again, and if it keeps happening, contact support. | 3 summary cards + 3 review cards | Empty 2015:3971 |
| Settings | **none drawn** (Settings is never empty) | «ما قدرنا نجيب بيانات المنشأة» · «صار خلل بالاتصال، وبياناتكم محفوظة. جرّب مرة ثانية، وإذا تكرر كلّم الدعم.» / We couldn't load your facility details · A connection problem; your details are safe. Try again, and if it keeps happening, contact support. | 3 form cards with skeleton field pairs; the side nav stays visible. **INCONSISTENT**: the skeleton lines overflow the cards in Figma, so keep them inside | Error 2029:10842 / EN 2031:27557; Loading 2029:9924 / EN 2031:26257 |
| Notifications | notification · «ما عندك شي جديد» · «أول ما يوصل حجز نبضي أو تقييم أو تسوية، يطلع لك هنا وفي الجرس فوق.» · «إعدادات الإشعارات» / You're all caught up · When a Nabdi booking, review or settlement comes in, it shows here and on the bell above. · Notification settings | **UNSURE**: not drawn; reuse the generic Error pattern | **UNSURE**: not drawn | Empty 2029:10414 / EN 2031:26946 |
| Help | not drawn | not drawn | not drawn | n/a |

**UNSURE**: where no EN frame id is listed, the EN twin sits next to the AR frame in the same file's EN section. The copy above was read from the EN frames.

### 3.1 Dashboard Empty (new account), 59:6342 / EN 61:9842
- Greeting «أهلًا يا سارة» / Welcome, Sarah. Sub-line «مستشفى طيبة · حسابكم جديد في نبضي» / Taiba Hospital · your Nabdi account is new.
- Sidebar counts are all hidden.
- Checklist card «جهّزوا حسابكم عشان تطلعون للمرضى» / Get set up so patients can find you, with progress «1 من 5» / 1 of 5:

| # | Step | Action / state |
|---|---|---|
| 1 | Facility details | Done «خلصت» |
| 2 | «أضف خدماتك وأسعارك» | primary «أضف خدمة» → `/services` |
| 3 | «حدد أيام وساعات العمل» | «جهّز الجدول» → `/schedule` |
| 4 | «أضف الحساب البنكي» | «أضف الحساب» → `/settings/bank` |
| 5 | «ادعُ فريقك» (اختياري / optional) | «ادعُ مستخدم» → `/settings/users` |

- Help card «تحتاجون مساعدة؟» / Need a hand?:
  - Account manager Abdullah Al-Shehri.
  - Tour «جولة سريعة في البوابة».
  - 3 questions.
  - Buttons «ابدأ الجولة» + «كلّم مدير الحساب» / Start the tour + Contact your manager.
- **INCONSISTENT**: in the Dashboard Error EN frame, the button order is Contact support then Try again (primary last). That matches LTR end-placement, so it is fine as long as the primary is always at the end.

---

## 4. Core seed data (word for word)

### 4.1 Facility
| Field | AR | EN |
|---|---|---|
| Name | مستشفى طيبة | Taiba Hospital |
| Logo tile | ط | T |
| Type | مستشفى عام | General hospital |
| Profile sub-line | مستشفى عام · 3 فروع · 27 عيادة | General hospital · 3 branches · 27 clinics |
| Rating | 4.6 · 1,284 تقييم | 4.6 · 1,284 reviews |
| Badge | موثّق من نبضي | Verified by Nabdi |
| Profile link | شوف ملفك في نبضي | View your Nabdi profile |
| MOH licence (locked) | 1448-RYD-20417 · «يتغير عن طريق دعم نبضي» | Changed through Nabdi support |
| CR | 1010458821 | n/a |
| VAT | 300458821700003 · «يطلع في فواتير المرضى» | Printed on patient invoices |
| Unified number | 920012345 | n/a |
| Email / website | care@taiba.sa · taiba.sa | n/a |
| Main address | الرياض، حي العزيزية، طريق ديراب | Riyadh, Al Aziziyah, Dirab Rd |
| Contact note | أرقام موظفيكم ما تطلع للمرضى… | Staff numbers never show to patients. Patients reach you through Nabdi or the unified number. |
| About | مستشفى طيبة يخدم الرياض من 1427، فيه 27 عيادة وزيارات منزلية في أحياء الجنوب والغرب. | Taiba Hospital has served Riyadh since 2006, with 27 clinics and home visits across the south and west. |
| Logo hint | صورة مربعة PNG أو SVG، أقل من 2 ميجا. تطلع في ملفكم وفي الفواتير المطبوعة. + «غيّر الشعار» | **UNSURE**: EN wording not captured |
| Photos | 4 placeholders + «أضف صورة» | Add photo |

- The full AR contact note is truncated in Figma («…»). **UNSURE**: complete it from the AR frame.
- **INCONSISTENT**: the EN frame shows English text in the Arabic "About" field. Seed AR = AR text, EN = EN text.

### 4.2 Branches (shown 3 / total 3)
| Branch AR | Branch EN | Address AR / EN | Phone | Clinics | Modules | Status |
|---|---|---|---|---|---|---|
| فرع العزيزية «الرئيسي» | Al Aziziyah branch (Main) | الرياض، حي العزيزية، طريق ديراب / Riyadh, Al Aziziyah, Dirab Rd | 011 456 2200 | 12 | «كل الوحدات» / All modules | «تستقبل حجوزات» / Accepting bookings (success) |
| فرع النسيم | Al Naseem branch | الرياض، حي النسيم، شارع حسان بن ثابت / Riyadh, Al Naseem, Hassan bin Thabit St | 011 456 2300 | 9 | «بدون الرعاية المنزلية» / No home care | Accepting bookings |
| فرع الشرائع | Al Sharaie branch | مكة، حي الشرائع، طريق الشرائع / Makkah, Al Sharaie, Al Sharaie Rd | 012 530 7700 | 6 | «العيادات فقط» / Clinics only | «متوقف مؤقتًا · يرجع 10 رجب» / Paused · back 10 Rajab (warning) |

- Table columns: الفرع · الهاتف · العيادات · الوحدات · الحالة, plus a ⋯ row menu (§1.6).
- Clinic totals: 12 + 9 + 6 = 27 ✓.
- Note:
  - AR «تقدر تخفي وحدة عن فرع (مثل الرعاية المنزلية في النسيم) والباقي يشتغل عادي. ساعات كل فرع تنضبط من «الجدول والتوفر».»
  - EN "You can turn a module off for a branch (like home care in Al Naseem) and the rest keeps working. Each branch's hours are set in Schedule & availability."
- Per-branch hours are **not shown here**. They live in Schedule.

### 4.3 Clinics (shown 8 of 12 for Aziziyah; 27 total)
- Filters: «فرع العزيزية · 12 عيادة», «كل الحالات».
- Columns: العيادة · تخصص نبضي · الأطباء · الخدمات · تطلع في نبضي (Switch).

| Clinic AR | Clinic EN | Staff line AR / EN | Nabdi specialty AR / EN | Doctors | Services | On Nabdi |
|---|---|---|---|---|---|---|
| عيادة الباطنة العامة | General Internal Medicine Clinic | د. ماجد العتيبي وطبيبين / Dr. Majed Al-Otaibi + 2 | الباطنة / Internal Medicine | 3 | 14 | on |
| عيادة العظام والمفاصل | Bone & Joint Clinic | د. خالد المطيري وطبيب / Dr. Khalid Al-Mutairi + 1 | جراحة العظام / Orthopedics | 2 | 11 | on |
| عيادة الأسنان | Dental Clinic | د. نوف الشهري و3 أطباء / Dr. Nouf Al-Shehri + 3 | طب الأسنان / Dentistry | 4 | 22 | on |
| عيادة الجلدية | Skin Clinic | د. ريم الزهراني / Dr. Rim Al-Zahrani | الجلدية / Dermatology | 1 | 9 | on |
| عيادة الأطفال | Children's Clinic | د. فيصل العمري وطبيب / Dr. Faisal Al-Omari + 1 | طب الأطفال / Pediatrics | 2 | 8 | on |
| عيادة النساء والولادة | Women's Health Clinic | د. هيفاء الدوسري وطبيبة / Dr. Haifa Al-Dossari + 1 | النساء والولادة / Obstetrics & Gynecology | 2 | 12 | on |
| وحدة العلاج الطبيعي | Physiotherapy Unit | أخصائيين اثنين / 2 therapists | العلاج الطبيعي / Physiotherapy | 2 | 6 | on |
| قسم الأشعة | Radiology Department | بالتحويل من الأطباء فقط / Referral from doctors only | الأشعة / Radiology | 0 | 5 | **off** |

- Footer «8 من 12 عيادة» + «اعرض الكل» / 8 of 12 clinics · Show all.
- Note:
  - AR «اختاروا اسم العيادة من قائمة تخصصات نبضي (33 تخصص) عشان المرضى يلقونكم بالبحث. العيادة المخفية تظل تستقبل حجوزات الاستقبال والتحويل.»
  - EN "Pick the clinic name from the Nabdi specialty list (33 specialties) so patients find you in search. A hidden clinic still takes front-desk and referral bookings."
- **Not drawn: 19 clinics.** That is 4 more at Aziziyah, 9 at Naseem and 6 at Sharaie. The lead fills them from the Nabdi specialty list. Naseem has no home-care units; Sharaie is clinics only.
- **INCONSISTENT**: Dr. Rim is "Al-Zahrani" here but "Al-Shehri" (د. ريم الشهري) in Schedule. Pick one; Schedule is the more detailed page.

### 4.4 Users (shown 8 of 24)
- Stat cards:
  - المستخدمون 24 «في 3 فروع» / Users 24 · Across 3 branches
  - الأدوار 6 «لكل دور صلاحياته» / Roles 6 · Each with its own access
  - دعوات معلّقة 1 «تنتهي بعد 5 أيام» / Pending invites 1 · Expires in 5 days
  - التحقق بخطوتين «للكل» «إجباري لكل الأدوار» / Two-step verification · Everyone · Required for every role
  - **UNSURE**: the stat-card labels were paraphrased; the values and sub-lines are exact.
- There is no per-user 2-step column.

| Name AR (initials) | Name EN (initials) | Email | Role AR / EN | Branches | Status |
|---|---|---|---|---|---|
| سارة العتيبي (سع) | Sarah Al-Otaibi (SA) | sarah@taiba.sa | مديرة النظام / Admin | كل الفروع / All branches | نشط / Active |
| نورة القحطاني (نق) | Noura Al-Qahtani (NQ) | noura.q@taiba.sa | استقبال / Front desk | العزيزية | Active |
| د. خالد المطيري (خم) | Dr. Khalid Al-Mutairi (KM) | k.mutairi@taiba.sa | طبيب / Doctor | العزيزية · النسيم | Active |
| فيصل الحربي (فح) | Faisal Al-Harbi (FH) | f.harbi@taiba.sa | منسق رعاية منزلية / Home care coordinator | العزيزية | Active |
| منى القحطاني (مق) | Mona Al-Qahtani (MQ) | mona.q@taiba.sa | ممارسة ميدانية / Field practitioner | العزيزية | Active |
| عبدالعزيز السبيعي (عس) | Abdulaziz Al-Subaie (AS) | a.subaie@taiba.sa | محاسب / Accountant | كل الفروع | Active |
| هند الشمري (هش) | Hind Al-Shammari (HS) | hind.s@taiba.sa | استقبال / Front desk | النسيم | «الدعوة معلّقة» / Invite pending (warning) |
| د. بندر الغامدي (بغ) | Dr. Bandar Al-Ghamdi (BG) | b.ghamdi@taiba.sa | طبيب / Doctor | الشرائع | «موقوف» / Paused (destructive) |

- Emails: only `sarah@taiba.sa` is shown in full. The rest are truncated as `name@`. **UNSURE**: the `@taiba.sa` domain is inferred.
- Footer «8 من 24 مستخدم».
- **INCONSISTENT**: the paginator shows page 2 active in `1 2 3 … 10`. With 8 per page there should be 3 pages; use page 1 and 3 pages.
- **Not drawn: 16 users.** The lead fills them (e.g. more doctors per clinic §4.3, practitioners for Home care, front desk for Sharaie).
- Roles (matrix column order): المدير / Admin (lock icon) · الاستقبال / Front desk · الطبيب / Doctor · المنسق / Coordinator · الميداني / Field · المحاسب / Accountant. Per-role counts are **UNSURE** (not shown).

### 4.5 Permissions matrix (`/settings/users/permissions`)
Legend: ✓ «يقدر» / Can do · 👁 «يشوف بس» / View only · – «ما يقدر» / No access.

The Admin column is locked to all ✓.

| Group | Action AR | Action EN | Admin | Front desk | Doctor | Coord | Field | Acct |
|---|---|---|---|---|---|---|---|---|
| الحجوزات / Bookings | قبول ورفض حجوزات نبضي | Accept or decline Nabdi bookings | ✓ | ✓ | – | – | – | – |
| | حجز وتعديل وإلغاء المواعيد | Book, change and cancel | ✓ | ✓ | 👁 | – | – | – |
| | تسجيل الحضور وعدم الحضور | Check-in and no-show | ✓ | ✓ | ✓ | – | – | – |
| | فتح حالة وخطة علاج | Open a case and treatment plan | ✓ | 👁 | ✓ | – | – | – |
| الجدول / Schedule | أيام العمل وقواعد المواعيد | Working days and booking rules | ✓ | – | 👁 | – | – | – |
| | طلب إجازة | Request leave | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| | اعتماد الإجازات والعطل | Approve leave and holidays | ✓ | – | – | – | – | – |
| الخدمات والرعاية المنزلية / Services & home care | إضافة الخدمات وتعديل الأسعار | Add services and edit prices | ✓ | – | 👁 | ✓ | – | 👁 |
| | توزيع الزيارات المنزلية | Dispatch home visits | ✓ | – | – | ✓ | – | – |
| | تحديث حالة الزيارة | Update visit status | ✓ | – | – | ✓ | ✓ | – |
| المالية والتقييمات / Finance & reviews | التسويات والكشوف | Settlements and statements | ✓ | – | – | – | – | ✓ |
| | الاسترداد | Refunds | ✓ | – | – | – | – | ✓ |
| | الفواتير وإرسالها للمريض | Invoices and sending them | ✓ | ✓ | – | – | – | ✓ |
| | الرد على التقييمات | Reply to reviews | ✓ | – | 👁 | – | – | – |
| الإعدادات / Settings | المستخدمين والصلاحيات | Users and permissions | ✓ | – | – | – | – | – |
| | العقد والحساب البنكي | Contract and bank account | ✓ | – | – | – | – | 👁 |

- Note:
  - AR «الصلاحيات تنطبق على الفروع اللي المستخدم مضاف لها بس. مدير الفرع = مدير بصلاحيات فرعه.»
  - EN "Permissions apply only to the branches the user belongs to. A branch manager is an admin for their branch only."
- **UNSURE**: the EN "Invoices and sending them" may be truncated; check 2031:14833.

### 4.6 Contract
- Card «العقد» / Contract, badge «ساري» / Active:

| Field AR | Value AR | EN |
|---|---|---|
| رقم العقد | NB-CT-1447-0381 | Contract no. |
| بداية العقد | 1 محرم 1447 | Start |
| يتجدد تلقائي | 1 محرم 1449 | Auto-renews |
| التسوية | أسبوعية · تنصرف كل أحد | Weekly · paid every Sunday |
| إشعار الإنهاء | 60 يوم قبل التجديد | 60 days before renewal |

- **UNSURE**: the EN field labels are paraphrased.
- Account manager card «مدير حسابكم»:
  - عبدالله الشهري (initials عش / AS), «مدير حسابات المستشفيات · نبضي» / Hospital accounts manager · Nabdi.
  - «يرد عليكم بأيام العمل من 9 الصبح إلى 5 العصر، ويرتب أي تعديل على العقد أو العمولة.» / Replies on working days, 9 AM to 5 PM, and arranges any change to the contract or commission.
  - Buttons «اطلب تعديل» (edit, primary) + «راسله» / Request a change + Message.
- Commission card «العمولة حسب قناة الحجز» / Commission by booking channel:

| Channel AR | EN | Rate | Note AR / EN |
|---|---|---|---|
| حجوزات نبضي | Nabdi bookings | 10% | التطبيق والموقع · تنخصم من التسوية / App and website · taken from the settlement |
| الدفع بالعيادة لحجز نبضي | Pay at clinic for a Nabdi booking | 10% | كاش أو شبكة · تنضاف لفاتورة نبضي الشهرية / Cash or card · added to the monthly Nabdi invoice |
| الحجز أونلاين من موقعكم | Online booking from your website | 0% | بدون عمولة · رسوم الدفع بس / No commission · payment fee only |
| الحضور المباشر | Walk-in | 0% | بدون عمولة / No commission |
| رسوم الدفع | Payment fee | 2.5% | مدى · بطاقات · Apple Pay · تمارا · ما ترجع مع الاسترداد / mada · cards · Apple Pay · Tamara · not returned on refunds |

- Example:
  - AR «مثال: حجز كشف بـ250.00 ر.س عن طريق نبضي، تنخصم منه عمولة 25.00 ورسوم دفع 6.25، ويوصلكم 218.75 ر.س.»
  - EN "Example: a SAR 250.00 consultation booked through Nabdi has 25.00 commission and a 6.25 payment fee taken off, so you receive SAR 218.75."

### 4.7 Bank & collection
- Settlement account card «حساب التسويات» / Settlement account, badge «موثّق» / Verified:
  - مصرف الراجحي / Al Rajhi Bank
  - شركة طيبة للخدمات الطبية / Taiba Medical Services Co.
  - IBAN `SA•• •••• •••• •••• 4417`
  - «آخر تسوية وصلت · 4 رجب» 18,545.00 / Last settlement · 4 Rajab
  - «التسوية الجاية · 11 رجب (تقريبًا)» 5,250.00 / Next settlement · 11 Rajab (approx.)
  - Amounts are SAR, shown with the Riyal symbol per the DS.
- «لو تبي تغيّر الحساب» / If you need to change the account:
  1. أدخل الآيبان الجديد وارفع خطاب البنك / Enter the new IBAN and upload the bank letter
  2. نرسل رمز تحقق لجوال المالك / We send a code to the owner's mobile (OTP, see Wave 0 A1)
  3. نبضي يتحقق خلال يوم عمل ويبلغكم / Nabdi checks within 1 working day and tells you
  - Button «غيّر الحساب» / Change account.
- «طرق الدفع للمرضى» / How patients pay, badge «ماي فاتورة · متصل» / MyFatoorah · connected:

| Method | Switch | Hint AR / EN |
|---|---|---|
| مدى / mada | on | الأكثر استخدامًا · 61% من المدفوعات / Most used · 61% of payments |
| فيزا وماستركارد / Visa & Mastercard | on | بطاقات محلية ودولية / Local and international cards |
| Apple Pay | on | من الجوال بضغطة / One tap from the phone |
| تمارا / Tamara | on | قسمها على 4 دفعات بدون فوائد · تستلمون المبلغ كامل / Split into 4 interest-free payments · you get the full amount |
| الدفع بالعيادة / Pay at the clinic | on | كاش أو شبكة · عمولة نبضي تنضاف للفاتورة الشهرية / Cash or card · Nabdi commission added to the monthly invoice |
| تحويل بنكي للشركات / Bank transfer for companies | **off, disabled** | للتأمين والعقود · يحتاج موافقة نبضي / For insurance and contracts · needs Nabdi approval |

- **UNSURE**: the EN hints for Visa/Tamara/clinic/transfer were translated, not read.
- Note «تغيير الحساب يحتاج تحقق نبضي خلال يوم عمل، وتسوياتكم تنزل في الحساب الحالي لين يتأكد الجديد.»

### 4.8 Booking channels
| Channel AR / EN | Description AR / EN | Last 30 days | Facts | Switch |
|---|---|---|---|---|
| احجز عن طريق نبضي / Book through Nabdi | تطلعون في بحث نبضي وتطبيقه، والمريض يدفع مقدم. / You show in Nabdi search and app, and the patient pays upfront. | 1,912 حجز بآخر 30 يوم · 58% من الكل / 1,912 bookings in 30 days · 58% of all | الرد «خلال 15 دقيقة» / Reply within 15 min · العمولة 10% / Commission 10% | «القناة شغّالة» / Channel on |
| الحجز أونلاين / Online booking | زر حجز في موقعكم يفتح مواعيدكم المتاحة. / A booking button on your website showing your free slots. | 890 · 27% | العمولة «بدون» / None · الدفع «مقدم أو بالعيادة» / Upfront or at the clinic · embed `nabdi.sa/w/taiba` + «انسخ» / Copy | on |
| الحضور المباشر / Walk-in | الاستقبال يسجل الحجز من البوابة ويطلع بالجدول. / Front desk books it in the portal and it joins the schedule. | 495 · 15% | العمولة بدون / None · الدفع «بالعيادة» / At the clinic | on |

- Totals: 1,912 + 890 + 495 = 3,297, and the percentages sum to 100 ✓.
- Per-branch table: every channel × branch is on, **except Al Sharaie × Nabdi = off**, «متوقف مؤقتًا في نبضي لين 10 رجب» / Paused on Nabdi until 10 Rajab.
- Note «لو قفلتوا قناة، الحجوزات اللي فيها تظل زي ما هي، بس ما ينفتح فيها مواعيد جديدة.» / Turning a channel off keeps its existing bookings; it just stops new ones.

### 4.9 Shown vs total counts
| Thing | Claimed total | Drawn | Gap the lead fills |
|---|---|---|---|
| Branches | 3 | 3 | 0 |
| Clinics | 27 (12 / 9 / 6) | 8 (Aziziyah) | 19 |
| Users | 24 | 8 | 16 |
| Roles | 6 | 6 | 0 |
| Pending invites | 1 | 1 (Hind) | 0 |
| Facility reviews | 1,284 | n/a (Reviews module) | Wave of Reviews |
| Nabdi specialties | 33 | n/a | specialty list from Nabdi (memory: Nabdi clinics v15.2) |
| Notifications unread | 5 | 5 | 0 |

---

## 5. Modules switchable per branch

Source: the Add branch sheet (C 2029:7524 / EN 2031:28171), section «الوحدات في هالفرع» / Modules in this branch.

| Module | AR hint / EN hint | Control |
|---|---|---|
| الحجوزات والحالات / Bookings & cases | أساسية · ما تنقفل / Core · always on | Checkbox **checked + disabled** |
| الرعاية المنزلية / Home care | زيارات وممارسين لهالفرع / Visits and practitioners for this branch | Checkbox |
| الخدمات والأسعار / Services & prices | تقدر تنسخ أسعار فرع العزيزية / You can copy Al Aziziyah prices | Checkbox |

- Only these 3 are drawn. **UNSURE**: Schedule, Finance and Reviews are not shown as switchable. Treat them as always on per branch.
- Seed:
  - Aziziyah = all on
  - Naseem = Home care off
  - Sharaie = "Clinics only", i.e. Home care off. **UNSURE**: whether Services is also off for Sharaie. Suggested: Services on, since clinics need prices.
- When a module is off for the current branch, hide its sidebar item and its routes. This follows the modular-system rule: hiding never breaks flow.
- Add branch sheet fields (demo values):
  - Title «أضف فرع» / Add a branch; desc «يطلع للمرضى بعد ما يتحقق نبضي من الترخيص»
  - Name فرع الملز / Al Malaz branch
  - City الرياض
  - District الملز
  - Phone 011 456 2400 «يطلع للمرضى مع الرقم الموحد»
  - Licence 1448-RYD-20533
  - Footer «أضف الفرع» + «إلغاء»

---

## 6. Language switch and user menu

- **Language button**: «English» in AR / «العربية» in EN. In Figma every frame links to its twin, so it is the same page in the other locale. Route = same path with the locale swapped (cookie or prefix per brief). Keep the query (`?tab=`) and scroll position.
- **User menu** (A 12:2529 / EN 13:11677). Header: avatar + سارة العتيبي / Sarah Al-Otaibi.

| Item AR | Item EN | Icon | Target |
|---|---|---|---|
| ملفي الشخصي | My profile | profile-circle | **UNSURE**: not drawn. Suggested: a profile sheet, or `/settings/users/[me]` |
| تغيير كلمة المرور | Change password | lock | **UNSURE**: not drawn. Suggested: a dialog |
| تفضيلات الإشعارات | Notification preferences | notification (bell) | `/settings/notifications` (suggested) |
| المساعدة | Help | message-question | `/help` |
| (separator) | | | |
| تسجيل الخروج | Log out | logout (destructive text) | `/login` or a no-op in the demo. **UNSURE** |

- **Branch switcher targets**: picking a branch sets the current branch (sidebar sub-line, counts, data scope). «كل الفروع» shows aggregated data. «إدارة الفروع» goes to `/settings/branches`.
- **Bell** goes to `/notifications`. **Status pill** opens the Pause dialog when on, and resumes directly when paused (toast).
