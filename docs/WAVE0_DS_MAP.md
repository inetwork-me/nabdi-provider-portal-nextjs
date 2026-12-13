# Wave 0 map — Provider Portal (read-only survey, 2026-12-13)

Scope: only what the Provider Portal needs on top of Supply's Wave 0 map (`D:\INetwork\Nabdi\Nabdi Supply\nabdi-supply-web\docs\WAVE0_DS_MAP.md`). Everything already in Supply's `src/components/{ui,nabdi}` + `globals.css` is reused and is NOT repeated here.

Sources: DS file `dzx4lpdiQ1hhQP6wON2mLX` (get_metadata + get_design_context per variant), Portal files A `WZGuyPZFRyksd2LHFG5gAY`, B `3jPeXmDynM5uXdatzI7m7Y`, C `WgW8TmYfbGcn6XhGnMy2Ux` (get_metadata + get_design_context + screenshots), coding brief §4–§5, DESIGN_LOG.md, DS briefs W1–W4, Supply code.
Notation as in Supply's map: `p` padding, `g` gap, colours = DS variable names (= CSS vars). Type style names: `EN/*` for LTR, `AR/*` for RTL (same size, taller line-height: EN Body sm 14/20 ↔ AR Body sm 14/24, EN Label 16/24 ↔ AR Label 16/28, EN Title 18/28 ↔ AR Title 18/30, Label xs 12/16 ↔ 12/20). "Figma wins" values are marked **FIGMA**. Anything not verified is marked **UNSURE**.

Target folders: DS sets → `src/components/nabdi/<name>.jsx` (same place Supply would put them); portal-local + compositions → `src/components/portal/<name>.jsx`.

---

## A. DS sets Supply does not have (DS file dzx4lpdiQ1hhQP6wON2mLX)

### A1. Input OTP — set 10:219 → `src/components/ui/input-otp.jsx` (shadcn `input-otp`) + `src/components/nabdi/otp-field.jsx` (optional wrapper)
| Prop | Values (variant ids) |
|---|---|
| State | Empty 10:175 · Typing 10:182 · Filled 10:193 · Invalid 10:206 |

- Row: 6 slots, `flex gap-2`, 304×48. **No Dir variant: always LTR**, also inside Arabic (wrap with `dir="ltr"`).
- Slot: `w-11 h-12` (44×48) `rounded-md bg-card border border-input`, digit centred, **EN/Heading 4** (Inter SemiBold 20/28, tracking −1 %) `text-foreground` (Latin digits in both languages).
- Typing: active slot `border-ring` + `Focus/Ring` (0 0 0 3px ring/50) + 1×20 caret `bg-foreground`.
- Invalid: every slot `border-destructive` (pair with `aria-invalid` + Field error text; ring = `Focus/Ring destructive`).
- Figma description: "shadcn InputOTP, 6 digits, 44×48 slots for touch. Digits are always LTR, also in Arabic. Auto-advance; paste fills all."
- Portal use: Check-in dialog «سجّل حضور برمز المريض» (scan or 6-digit code), visit «patient confirms with 6-digit code», bank change OTP.
- Demo copy in the set: digits 4 8 2 9 1 6 (no label text in the set).

### A2. Doctor Card — set 38:263 → `src/components/nabdi/doctor-card.jsx`
| Prop | Values (variant ids) |
|---|---|
| Layout × Dir | Grid·LTR 38:124 (296×376) · Grid·RTL 38:179 (296×376) · List·LTR 38:232 (358×102) · List·RTL 38:248 (358×114) |
| Text prop | `Name` / `Name (AR)` |

**Grid:** `w-[296px] h-[376px] p-5 gap-3.5 flex-col rounded-xl bg-card border border-border shadow-sm overflow-hidden`.
1. Top row (`gap-3 items-center`): Avatar lg 56 (Image type; fallback Icon `user` 24 on `gradient-from→gradient-to` 135°) + Name column (gap 0.5): name **Label** (16) `text-foreground`; specialty **Body sm** `text-muted-foreground`.
2. Rating row (gap 1): `star-1` 16 (**amber `warning`**, never gold) · «4.9» Label sm foreground · «(312 reviews)» Body sm muted · «·» · «12 yrs».
3. Meta row (gap 1.5): `translate` 16 + languages Body sm muted.
4. Next-slot pill: `bg-success-soft rounded-md px-2.5 py-1.5 gap-1.5`, `calendar-tick` 16 + Label sm `text-success-soft-foreground`.
5. Fee row (gap 2): label Body sm muted + Price Tag (**Price** style 16/24 SemiBold).
6. Spacer (grows) → Actions row `gap-2 w-full`: Button Outline default (flex-1) + Button Default (flex-1). **Book is rightmost in both languages.**

| Element | EN | AR |
|---|---|---|
| Name | Dr. Sara Al-Qahtani | د. سارة القحطاني |
| Specialty | Consultant orthodontist | استشارية تقويم الأسنان |
| Rating | 4.9 · (312 reviews) · 12 yrs | 4.9 · (312 تقييم) · 12 سنة خبرة |
| Languages | Arabic, English | عربي، إنجليزي |
| Next slot | Next: Today 4:30 PM | أقرب موعد: اليوم 4:30 م |
| Fee | Consultation · SAR 250 | الكشفية · 250 ر.س |
| Buttons | Profile · Book | الملف · احجز |

**List (mobile):** `w-[358px] p-4 gap-3 items-center rounded-xl border bg-card shadow-sm`: Avatar default 40 · text column (name Label, specialty Body sm muted, rating row star + 4.9 + (312 …)) · chevron `arrow-right-2` / RTL `arrow-left-2` 20 at the logical end. Whole row is one link.
States (Figma description, code only): hover `shadow-md border-primary/40`; focus-visible Focus/Ring (2 px ring, offset 2); whole card is one link/button.
Portal use: New booking step «الطبيب» (UNSURE whether the drawn step 3 uses Doctor Card; step 4 is the only drawn step).

### A3. Clinic Card — set 38:403 → `src/components/nabdi/clinic-card.jsx`
| Prop | Values |
|---|---|
| Dir | LTR 38:264 · RTL 38:334 (both 296×396) · text prop `Name` / `Name (AR)` |

- Card `w-[296px] h-[396px] flex-col rounded-xl border bg-card shadow-sm overflow-hidden`.
- Image area `h-[120px] bg-primary-soft`, centred `hospital` 48 (primary) placeholder; open badge **Badge Success Soft** at top-start 12/12 (LTR left 12; RTL right 12).
- Body `p-4 gap-2`: name **Title** (18) foreground · meta row `location` 16 + Body sm muted · rating row `star-1` 16 (warning) + «4.9» Label sm + «(312 …)» Body sm muted · specialties wrap `gap-1.5`: Badge **Secondary Soft** (= `bg-muted border-border text-muted-foreground`, Label xs) ×3 + «+5».
- Spacer → Footer `px-4 pb-4`: Outline «Directions» (flex-1) + Default «Book» (flex-1), Book rightmost.

| Element | EN | AR |
|---|---|---|
| Name | Al Noor Medical Center | مجمع النور الطبي |
| Open badge | Open now | مفتوح الحين |
| Meta | Olaya, Riyadh · 2.4 km | العليا، الرياض · 2.4 كم |
| Rating | 4.9 (312 reviews) | 4.9 (312 تقييم) |
| Specialties | Dental · Dermatology · Pediatrics · +5 | الأسنان · الجلدية · الأطفال · +5 |
| Buttons | Directions · Book | الاتجاهات · احجز |

States: hover `shadow-md border-primary/40`, focus ring. Portal use: probably none in the drawn frames (patient-facing) — build for DS completeness only (UNSURE whether any portal frame places it).

### A4. Appointment Card — set 38:734 → `src/components/nabdi/appointment-card.jsx`
| Prop | Values (LTR / RTL ids, all 380×306) |
|---|---|
| Status × Dir | Upcoming 38:404 / 38:448 · Checked in 38:492 / 38:535 · Completed 38:578 / 38:621 · Cancelled 38:664 / 38:699 |
| Text prop | `Doctor` / `Doctor (AR)` |

- Card `w-[380px] h-[306px] p-4 gap-3 flex-col rounded-xl border bg-card shadow-sm`.
- Top row (`gap-3 items-start`): **Date block** `w-[72px] px-1 py-2 rounded-lg bg-primary-soft text-primary`, centred: day **Heading 3** (24/32 EN, 24/40 AR) · Hijri month **Caption** · Gregorian date **Caption** (both `text-primary`; W4 fix: never muted on primary-soft). Cancelled: date block turns `bg-muted text-muted-foreground` (from screenshot). Info column (`gap-1`): status Badge Soft · doctor **Label** foreground · clinic line **Body sm** muted · time row `clock` 16 + Body sm foreground.
- Status line (`gap-1.5`, icon 16 + Body sm muted) or pill (Checked in: `bg-success-soft text-success-soft-foreground rounded-md`, `people` icon (UNSURE icon name), Label sm).
- Spacer → actions row `gap-2` (each flex-1). Primary is rightmost in both languages. Cancelled = a single full-width primary.
- Badge tones: Upcoming `info` · Checked in `success` · Completed `secondary` · Cancelled `destructive` (all Soft).

| Status | Badge EN / AR | Status line EN / AR | Buttons (secondary · primary) EN / AR |
|---|---|---|---|
| Upcoming | Upcoming / قادم | `sms` Reminder sent by SMS and WhatsApp / وصلك تذكير برسالة وواتساب | Reschedule · Check in / غيّر الموعد · سجّل حضورك |
| Checked in | Checked in / تم تسجيل حضورك | pill: You're #3 in line · about 15 min / دورك رقم 3 · تقريباً 15 دقيقة | Directions · Show QR code / الاتجاهات · اعرض الرمز |
| Completed | Completed / مكتمل | `document-text` (UNSURE) Report and prescription ready / التقرير والوصفة جاهزة | View report · Book again / عرض التقرير · احجز مرة ثانية |
| Cancelled | Cancelled / ملغي | refund icon (UNSURE name) Cancelled by you · refund in 5–7 working days / ألغيته · المبلغ يرجع خلال من 5 إلى 7 أيام عمل | Book again / احجز مرة ثانية (full width) |

Common copy: Dr. Sara Al-Qahtani / د. سارة القحطاني · Dental clinic · Al Noor, Olaya branch / عيادة الأسنان · مجمع النور، فرع العليا · Wed · 4:30 PM / الأربعاء · 4:30 م · date 29 · Jumada II / جمادى الآخرة · 9 Dec / 9 ديسمبر.
Portal note: this is a patient-facing card; the portal's booking rows/cards are compositions (see C). Build for the DS page; equal height per row.

### A5. Time Slot — set 39:282 → `src/components/nabdi/time-slot.jsx`
| Prop | Values |
|---|---|
| State × Dir | Available 39:270 / 39:272 · Selected 39:274 / 39:276 · Booked 39:278 / 39:280 · Hover 52:447 / 52:451 · Focus 52:449 / 52:453 |
| Text props | `Time` "4:30 PM" / `Time (AR)` «4:30 م» |

- `w-[100px] h-10 rounded-md`, text centred **Label sm** (EN 14/20, AR 14/24).
- Available: `bg-card border border-input shadow-xs`, text foreground.
- Hover: `bg-accent` + same border.
- Focus: `bg-card border-ring` + Focus/Ring.
- Selected: `bg-primary text-primary-foreground`, no border.
- Booked: `bg-muted text-muted-foreground`, no border; description says **line-through**, `aria-disabled`, announced "booked" (the line-through is not visible in the get_design_context output; apply it per description — UNSURE whether it's drawn).
- Mobile: 44 hit area. Arabic: Latin digits + ص/م.

### A6. Day Chip — set 39:307 → `src/components/nabdi/day-chip.jsx`
| Prop | Values |
|---|---|
| State × Dir | Default 39:283 / 39:287 · Selected 39:291 / 39:295 · Disabled 39:299 / 39:303 · Hover 52:455 / 52:463 · Focus 52:459 / 52:467 |
| Text props | `Weekday` "Wed" / `Weekday (AR)` «أربعاء», `Day` "29" (Hijri), `Alt day` "9" (Gregorian) |

- `w-14 h-[76px] rounded-lg flex-col items-center justify-center`. Weekday **Caption** muted · day **Title** (18) foreground · alt day **Caption** muted.
- Default `bg-card border border-border`; Hover `bg-accent border-border`; Focus `border-ring` + Focus/Ring; Selected `bg-primary text-primary-foreground` (all three lines); Disabled `bg-muted opacity-60 text-muted-foreground` (closed or fully booked, not selectable).

### A7. Time-slot Picker — set 39:508 → `src/components/nabdi/time-slot-picker.jsx`
| Prop | Values |
|---|---|
| Dir | LTR 39:308 (480×517) · RTL 39:410 (480×531) |

Structure (card `w-[480px] p-5 gap-4 rounded-xl border bg-card shadow-sm`):
1. **Header** (`gap-2 items-center`): Titles (fill; title **Title** 18, sub **Body sm** muted) + 2 Icon Buttons Outline sm 32 «Previous week» (`arrow-left-2`) / «Next week» (`arrow-right-2`) at the logical end; arrows flipped in RTL (log gotcha: EN Previous = `arrow-left-2`).
2. **Days**: 7 Day Chips, `justify-between gap-2`, Sun→Sat order in reading direction. Demo: Tue 28/8 · **Wed 29/9 (Selected)** · Thu 1/10 · Fri 2/11 (Disabled) · Sat 3/12 · Sun 4/13 · Mon 5/14 (the strip starts at today, not Sunday).
3. **Group / Morning**: label row `sun-1` 16 + **Label sm** muted; rows of Time Slots `gap-2`, 4 per row (start-aligned). Slots 9:00, 9:30, **10:00 Booked**, 10:30 / 11:00, 11:30 AM.
4. **Group / Evening**: `moon` 16; 4:00, **4:30 Selected**, 5:00, **5:30 Booked** / 6:00, 6:30 PM.
5. Separator → **Footer** (`gap-3`): summary **Label sm** foreground (fills, start) + Button Default «Continue» at the end.

| Element | EN | AR |
|---|---|---|
| Title | Choose a time | اختر الوقت |
| Sub (other calendar range) | Jumada II – Rajab 1448 AH | جمادى الآخرة – رجب 1448هـ |
| Weekdays | Tue Wed Thu Fri Sat Sun Mon | ثلاثاء أربعاء خميس جمعة سبت أحد إثنين |
| Groups | Morning · Evening | الصباح · المساء |
| Summary | Wed 29 Jumada II · 4:30 PM | الأربعاء 29 جمادى الآخرة · 4:30 م |
| Button | Continue | كمّل |
| Arrow aria-labels (layer names) | Previous week · Next week | (AR labels not drawn; use «الأسبوع اللي قبل» / «الأسبوع الجاي» — UNSURE, not in Figma) |

Behaviour (description + W4): arrows move one week; "More dates" opens the shared Date Picker (**not drawn** in the set; add as Link button — UNSURE placement); slots come from the doctor's schedule; mobile: full width, strip scrolls, Continue pinned bottom. Portal: New booking step 4 «الموعد» (29:9575 / EN 35:21119; log gotcha lists EN slot rows: 9:00…10:30 / 11:00, 11:30 / 4:00…5:30 / 6:00, 6:30; 10:00 AM + 5:30 PM booked, 4:30 PM selected).

### A8. Booking Stepper — set 39:585 → **reuse Supply `src/components/nabdi/stepper.jsx`** (already the generic form of this set)
| Prop | Values |
|---|---|
| Variant × Dir | Horizontal LTR 39:509 (720×58) / RTL 39:540 (720×62) · Compact LTR 39:571 (358×36) / RTL 39:578 (358×40) |

- DS steps: Service · Doctor · Date & time · Details · Payment / الخدمة · الطبيب · الموعد · بياناتك · الدفع; compact: "Step 3 of 5" + current label + Progress / «الخطوة 3 من 5» + «الموعد».
- Supply's stepper.jsx already matches markers (done primary+check, current primary-soft + primary ring + number, upcoming card+border+muted), 2 px connectors and the Compact layout. **Portal only changes the labels:** New booking = 5 steps المريض · الخدمة · الطبيب · الموعد · التأكيد / Patient · Service · Doctor · Date & time · Confirm (EN labels from the log's "New booking = 5 steps"; EN wording UNSURE — check frame 35:21119). Tablet shows Compact with Progress 60 (Progress Value is a 25|60|100 variant in Figma; code uses real %).

### A9. QR Check-in Card — set 40:863 → `src/components/nabdi/qr-checkin-card.jsx` (`qrcode.react`)
| Prop | Values |
|---|---|
| Dir | LTR 40:566 (358×549) · RTL 40:613 (358×555) |

- Card `w-[358px] p-6 gap-4 flex-col items-center rounded-xl border bg-card shadow-sm`.
- Title **Title** centred · description **Body sm** muted centred · QR 180×180 (drawn inside a white rounded frame with a `border` hairline, in the SVG) · Code block (gap 0.5): label **Caption** muted + code **Heading 3** (24) foreground, always LTR · Summary chip `bg-muted rounded-md px-3 py-2 gap-1.5`: `calendar-tick` 16 + Body sm foreground · Separator · "Send it to me by" **Label sm** (start-aligned) · 3 equal Outline **sm** buttons (h-8, px-3, gap-1.5, icon start 16): SMS `message-text`, WhatsApp `whatsapp`, Email `sms`.

| Element | EN | AR |
|---|---|---|
| Title | Check in at reception | سجّل حضورك من الاستقبال |
| Description | Show this code at the kiosk or the reception desk. | اعرض الرمز على جهاز الاستقبال أو للموظف. |
| Code label / value | Booking code / NB-48213 | رقم الحجز / NB-48213 |
| Summary | Dr. Sara Al-Qahtani · Wed 4:30 PM | د. سارة القحطاني · الأربعاء 4:30 م |
| Send label | Send it to me by | أرسله لي عبر |
| Channels (reading order) | SMS · WhatsApp · Email | رسالة · واتساب · إيميل |

- Description says the code is "copyable": **no copy button is drawn** (W4 brief says "copy button"); add an Icon Button Ghost sm `copy` next to the code — UNSURE (not in Figma).
- Portal use: patient-facing. The portal's **Payment-code QR card** (C6) is a separate composition, not this set.

### A10. Calendar / Calendar Day / Calendar Switch / Date Picker / Order Summary — already in Supply
Supply's `calendar.jsx`, `calendar-switch.jsx`, `date-picker.jsx`, `date-field.jsx`, `order-summary.jsx` cover sets 30:1290, 30:151, 31:737, 31:1388, 37:445 (Hijri/Gregorian × Single/Range, 44 px cells with alt day, Sunday start, popover 356 `rounded-xl p-3 gap-2` + «اليوم», sheet with «أكّد التاريخ» / «تراجع», readout; order summary 380 card with VAT 15 %). **Reuse unchanged.** Small differences found in Calendar Day 30:151 vs `calendar.jsx` (FIGMA wins; cosmetic):

| Cell state | Figma | Supply code |
|---|---|---|
| Default / Hover / Outside / Disabled / In range day number | **Regular** (Body sm 400) | `font-medium` on every day |
| Hover | `bg-accent`, number `text-accent-foreground` | `hover:bg-accent`, number stays foreground |
| Outside | whole cell `opacity-55`, `text-muted-foreground` | `text-muted-foreground/70` |
| Today alt day | `text-muted-foreground` | `text-primary/80` |
| In range alt day | `text-muted-foreground` | `text-primary/80` |
| Today ring | 1 px `border-primary` | `inset-ring inset-ring-primary` (same look) |

Order Summary 37:445: Dir LTR 37:357 (380×417) / RTL 37:401 (380×443) only; Supply's file follows it. Portal uses it for the case plan + invoice totals; the portal also needs extra rows (Nabdi commission 10 %, payment 2.5 %, "you earn") → pass `extraLines`, or use the money rows of the page (UNSURE which the frames use; Case draft 37:17795 shows a "what you'll earn" box — treat it as a composition of money rows inside a Card).

### A11. Calendar views (day / week / month booking grid)
**There is no such set in the DS.** Page "Calendar & date picker" 24:173 holds only Calendar Day 30:151, Calendar 30:1290, Calendar Switch 31:737, Date Picker 31:1388 and an example frame 31:1389. The booking day/week/month grids are **portal compositions** (C2).

### A12. Token check (get_variable_defs on Time-slot Picker RTL 39:410 and Appointment Card RTL 38:448)
Every value matches Supply's `globals.css`: foreground #2e1d52 (purple-950), primary #5b3a8e (purple-700), primary-soft #eae2f8 (purple-100), accent #f6f2fc (purple-50), ring #8a63d6 (purple-500), card #fff, border #e5e3ec (neutral-200), input #d5d2de (neutral-300), muted #f5f3f8 (neutral-100), muted-foreground #6c677a (neutral-500), info-soft #eff6ff / info-soft-foreground #1d4ed8, success-soft #f0fdf4 / -foreground #15803d, destructive #bb392e; radius md 8 / lg 10 / xl 14; spacing 4 px scale; Shadow/xs and Shadow/sm identical to `--shadow-xs` / `--shadow-sm`. **No differences.**

---
## B. Portal-local components (file A WZGuyPZFRyksd2LHFG5gAY, page "Components · local" 5:4)
Copies in file B (Sidebar 2003:3569 · Rail 2003:3570 · Header 2003:4129) and file C (2002:3571 · 2002:3572 · 2002:4131) are the same components: build once.

### B1. Portal Sidebar — set 7:5419 (RTL 7:3779 / LTR 7:4916, 256×1024) → `src/components/portal/portal-sidebar.jsx`
Figma description: "Nabdi Provider Portal sidebar, expanded 256. Header: Nabdi tile → provider logo + name/branch → Collapse sidebar (→ Portal Rail). Item layer name = English module name; set State=Active per page."

Container: `w-64 p-3 gap-4 flex-col bg-sidebar`, 1 px `sidebar-border` on the inner edge (RTL: left border; LTR: right border → `border-e`), full height.

**Header** (`flex items-center gap-2 px-1 py-2`, 60 high), logical order start → end: **Nabdi tile** `w-11 h-8 rounded-md bg-primary` (Nabdi Logo On dark 34×13.9) · **Provider logo** `size-8 rounded-md bg-primary-soft` + `hospital` 20 (primary) · **Provider** column (fills, gap 0): name **Label sm** foreground (truncate; EN wraps to 2 lines, maxLines 2, header 72 high in EN per log) + branch **Caption** muted (truncate) · **Collapse sidebar** Icon Button Ghost sm 32, `sidebar-left` 16 (mirrored in RTL).
Copy: «مستشفى طيبة» / «فرع العزيزية» · "Taiba Hospital" / "Aziziyah branch". Provider name/block opens the **Branch switcher** (B5).

**Groups** (`flex-col gap-0.5`, 16 between groups): Group label `p-2` (36 high), text **Label xs** (12 Medium) `text-muted-foreground`. Items = DS Sidebar Item h-10 `px-3 gap-3 rounded-md`, icon 20, label **Body sm** `text-sidebar-foreground`, count = Badge Primary Soft (`bg-primary-soft text-primary`, Label xs, `px-2 py-0.5 rounded-md`) at the logical end. **Active item:** `bg-sidebar-accent`, label Label sm, icon `sidebar-primary`, and the count badge turns **solid** (`bg-primary text-primary-foreground`) — seen on the Bookings item in every module frame (e.g. 9:54).

| Group EN / AR | Item (layer) | EN label | AR label | Iconsax | Count in mocks | Route |
|---|---|---|---|---|---|---|
| Daily work / العمل اليومي | Dashboard | Home | الرئيسية | `category` | — | `/` |
| | Bookings | Bookings | الحجوزات | `calendar-2` | 4 | `/bookings/requests` |
| | Schedule & availability | Schedule & availability | الجدول والتوفر | `calendar-tick` | — | `/schedule/working-days` |
| | Home care | Home care | الرعاية المنزلية | `routing-2` | 3 | `/home-care/dispatch` |
| Services & money / الخدمات والمال | Services & prices | Services & prices | الخدمات والأسعار | `tag` | — | `/services` |
| | Finance & settlements | Finance & settlements | المالية والتسويات | `wallet-money` | — | `/finance/settlements` |
| | Reviews | Reviews | التقييمات | `star-1` | 2 | `/reviews` |
| System / النظام | Notifications | Notifications | الإشعارات | `notification` | 5 | `/notifications` |
| | Settings | Facility settings (UNSURE exact EN; AR is «بيانات المنشأة») | بيانات المنشأة | `setting-2` | — | `/settings/facility` |
| | Help | Help | المساعدة | `message-question` | — | `/help` |

EN group labels read from 9:54/13:7524: "Daily work" (confirmed in screenshot); "Services & money" and "System" are from the layer names "Group / Services & finance", "Group / System" — EN text UNSURE, read the EN frame 13:7524 before coding. EN item labels confirmed in screenshot for Home, Bookings, Schedule & availability, Home care; the rest are from layer names (UNSURE for Settings).

**Spacer** (grows) → **Footer user card** `p-2 gap-2.5 rounded-md border border-sidebar-border`, 62 high: Avatar sm Initials (`bg-primary-soft text-primary`, «سع» / "SA") · name **Label sm** foreground + role **Caption** muted · `more` 16 muted at the logical end. Copy: «سارة العتيبي» / «مديرة النظام» · "Sarah Al-Otaibi" / role EN UNSURE ("System admin"?). Card (and the header avatar) opens the **User menu** (B5). **No Logout item in the sidebar** — it lives in the user menu.

**What the portal must change vs Supply `supply-sidebar.jsx` / `nav-config.js`:**
1. New nav config (3 groups above, Iconsax names, routes, counts for bookings/homeCare/reviews/notifications); Dashboard icon `category` (Supply `element-3`).
2. Group label: Supply uses `h-7 px-3 py-1.5 type-caption`; portal = `p-2` (36 h) **Label xs (medium)**. FIGMA.
3. Header padding: portal `px-1 py-2` (Supply `p-2`); name/branch gap 0 (Supply 0.5).
4. Provider block is a button → Branch switcher (Supply: static text).
5. Active count badge solid primary (Supply always soft).
6. User card menu items differ (B5); `useAccountItems` → portal list.
7. Provider data: Taiba Hospital / branches Al Aziziyah · Al Naseem · Al Sharaie; module hiding per branch/provider type (home-care centre hides cases tab; Al Naseem has no home care).

### B2. Portal Rail — set 7:5420 (RTL 7:4282 / LTR 7:5418, 64×1024) → `src/components/portal/portal-rail.jsx`
- Container `w-16 p-3 gap-4 bg-sidebar`, inner-edge border, items centred.
- Header (stacked, gap 2, py-2, 128 high): Nabdi tile **40×32** (logo 32×13) · Provider logo 32 · **Expand sidebar** Icon Button Ghost sm (`sidebar-left`, mirrored).
- Groups: Rail Items 40×40 (gap 0.5), **no labels, no count badges, no dot badges drawn**. **Between groups: a Separator (1 px `bg-border`, 39 wide) with 16 px above and below** — Supply's rail has no separators (portal change).
- Footer: Avatar sm only (`py-2`, 48 high) → User menu.
- Rail Item description: "Collapsed sidebar (rail, 64 wide) item: 40×40 icon only. Tooltip with the module name on hover/focus (side = logical end); aria-label required."
- **Tooltip with count** (Shell 9:3376): the Home care tooltip reads «الرعاية المنزلية · 3 بانتظار الإسناد» (dark `bg-foreground` tooltip, Label xs/Caption white, arrow). So counts move into the tooltip + aria-label instead of a badge. EN wording (13:8813) UNSURE: likely "Home care · 3 awaiting assignment". The brief's "dot badges" are **not drawn**; if wanted, use an 8 px `bg-destructive` dot with 2 px card ring like the header bell (UNSURE — design gap).
- Active rail item: `bg-sidebar-accent` + `sidebar-primary` icon (Bookings in 9:3376).

Portal change vs `supply-rail.jsx`: separators between groups; tooltip label = module + count text; nav config.

### B3. Portal Header — set 8:1267 → `src/components/portal/portal-header.jsx` (wrap/extend Supply `dashboard-header.jsx`)
| Variant | id |
|---|---|
| Dir=RTL, Status=Accepting | 8:1022 |
| Dir=RTL, Status=Paused | 8:1094 |
| Dir=LTR, Status=Accepting | 8:1194 |
| Dir=LTR, Status=Paused | 8:1266 |

Bar `w-[1184px] h-16 px-6 gap-3 bg-card border-b border-border`. Logical order start → end:
**Breadcrumb** · spacer · **Bookings status pill** · **Search** (Input Group Search, w-280 at 1440; component default 300) · **Language Switch** · **Notifications** (Ghost 36, `notification` 16 + 8 px unread dot at top 6 / start 24 — `bg-destructive` with card ring) · **Avatar** sm initials.
No sidebar toggle, **no 1×20 divider** (portal header has none — Supply's "orphan divider" question is resolved here).

**Bookings status pill** (between search and breadcrumb): `rounded-full px-3 py-1.5 gap-2`, 36 high; contents (logical order, start→end in reading direction): 8 px status dot · label **Label sm** · Switch **sm** (28×16).
| Status | Pill bg | Label colour | Dot | Switch | AR | EN |
|---|---|---|---|---|---|---|
| Accepting | `success-soft` | `success-soft-foreground` | `success` | On (primary) | تستقبل حجوزات | Accepting bookings |
| Paused | `warning-soft` | `warning-soft-foreground` | `warning` | Off | الحجوزات موقّفة | Bookings paused |

Behaviour: Accepting + click → Pause dialog (B5); Paused + click → resumes at once + toast "resumed". Whole pill is the switch's label (one control, `role="switch"`, `aria-checked`). Switch RTL: On thumb on the left.

Copy in the header frames:
- Search placeholder: AR «دوّر على مريض، حجز أو فاتورة» (module frames) · EN "Search patients or bookings" (log: kept short). Component default «دوّر على طبيب، خدمة أو عيادة» / "Search doctors, services, c…" is NOT used in frames. ⌘K kbd.
- Language Switch: AR page "English", EN page «العربية» (`global` 16).
- Initials: AR «سع», EN "SA" (component default "SQ" — not used).
- Breadcrumb: «الرئيسية › الحجوزات» / "Home › Bookings"; last crumb = page name (B6 page-top rule); separator `arrow-left-2` in AR. Tablet long crumbs → Breadcrumb Variant Collapsed (log gotcha).
- **768:** search hidden; breadcrumb hidden behind the overlay in 9:4225 (UNSURE whether visible at 768 — Supply hides it below md only, keep that).

Portal change vs Supply `dashboard-header.jsx`: add `status` + `onStatusChange` pill, search placeholder, account menu items (B5), crumbs from portal nav, no divider.

### B4. Shell states (Shell page 0:1, section Navigation states 9:52; EN twins in the log)
| State | AR id | EN id | What it shows |
|---|---|---|---|
| Expanded 1440 | 9:54 | 13:7524 | Sidebar 256 (logical start = right in AR) + main 1184: header 64, content `p-8 gap-6`. Example = Bookings › New requests with tabs row + filter bar + placeholder «محتوى الوحدة يظهر هنا» / module placeholder. |
| Collapsed 1440 | 9:2808 | 13:8212 | Rail 64 + main 1376. |
| Rail tooltip | 9:3376 | 13:8813 | Tooltip at the logical end of the hovered rail item: «الرعاية المنزلية · 3 بانتظار الإسناد». |
| Tablet rail 768 | 9:3815 | 13:9421 | Rail 64 + main 704; content `p-6`; header without search. |
| Tablet overlay | 9:4225 | 13:9948 | Full Portal Sidebar 256 over the page from the logical start, scrim over the rest (purple tint ≈ `foreground` at 40 % — use `bg-overlay` or `bg-foreground/40`, same open question as Supply map §4.4), no user card visible in the frame (cut at 928 h — UNSURE). Tablet page top: tabs + a round primary Icon Button (`add`), mobile Filter Bar (filter icon button + chips). |

Behaviour (brief §5d): 1440 sidebar ↔ rail via the collapse/expand buttons, remembered per user; 768 rail by default, expand opens the overlay (Sheet from logical start, scrim, closes on navigate/scrim/Esc).

### B5. Header & menus (section 11:2090)
**Paused page** 11:2092 / EN 13:10917: under the header, a **Paused banner** card `p-4 rounded-xl bg-warning-soft` (1120×108 AR, 100 EN) = DS Alert **Warning** (icon `warning-2`, title + description in `warning-soft-foreground`) + primary Button «رجّع الاستقبال» with `refresh`-type icon (Iconsax name UNSURE: `refresh` / `rotate-left`) at the logical end. Then the tabs row 24 px below.
| | AR | EN |
|---|---|---|
| Alert title | استقبال الحجوزات موقّف | Bookings are paused |
| Alert text | المرضى ما يشوفون مواعيدك في نبضي لين ترجّعه. الحجوزات المؤكدة باقية زي ما هي. | Patients can't see your slots on Nabdi until you resume. Confirmed bookings stay as they are. |
| Button | رجّع الاستقبال | Resume bookings |

**Pause dialog** 11:2781 / EN 13:11528 (Dialog default 512: `p-6 gap-5 rounded-xl border shadow-lg`): header = Title (**Title** 18) + description (Body sm muted) + Close Icon Button Ghost sm (`nabdi-x`/close) at the logical end; body = 3 **Choice Rows with Radio** (gap 4, label Label sm + description Body sm muted; Radio leads); footer gap 2 at the logical end, primary rightmost.
| | AR | EN |
|---|---|---|
| Title | توقّف استقبال الحجوزات؟ | Pause bookings? |
| Description | نوقف عرض مواعيدك للمرضى في نبضي. الطلبات اللي وصلت قبل تبقى تنتظر ردك. | We stop showing your slots to patients on Nabdi. Requests that already arrived still wait for your reply. |
| Option 1 (default selected) | لين أرجّعه بنفسي — ما يرجع إلا من نفس الزر | Until I resume it — Only from the same switch |
| Option 2 | لمدة ساعة — يرجع الاستقبال الساعة 11:40 ص | For 1 hour — Resumes at 11:40 AM |
| Option 3 | لين نهاية اليوم — يرجع بكرة الساعة 8:00 ص | Until end of day — Resumes tomorrow at 8:00 AM |
| Buttons | إلغاء · أوقف الاستقبال | Cancel · Pause bookings |
(The times are computed: now + 1 h; tomorrow's opening time from the branch schedule.)

**Branch switcher** 12:2528 / EN 13:11586 (Dropdown Menu 224 wide, opened from the provider name): label + items with `hospital`-type icon (Iconsax name UNSURE: `hospital` / `building`), check on current, separator, settings item.
| AR | EN |
|---|---|
| فروعك (label) | Your branches |
| ✓ فرع العزيزية | ✓ Al Aziziyah branch |
| فرع النسيم | Al Naseem branch |
| فرع الشرائع | Al Sharaie branch |
| كل الفروع (`category` icon) | All branches |
| — separator — | |
| إدارة الفروع (`setting-2`) | Manage branches |
"Manage branches" → Settings › Branches (log: branch menu → Schedule was a prototype stand-in; UNSURE which — brief §5d says "branch menu → Schedule"; label says Manage branches → Settings › Branches is the logical target).

**User menu** 12:2529 / EN 13:11677 (Dropdown Menu 224, from header avatar and sidebar user card):
| AR | EN | Icon |
|---|---|---|
| سارة العتيبي (label) | Sarah Al-Otaibi | — |
| ملفي الشخصي | My profile | `profile-circle` (UNSURE) |
| تغيير كلمة المرور | Change password | `lock` |
| تفضيلات الإشعارات | Notification preferences | `notification` |
| المساعدة | Help | `message-question` |
| — separator — | | |
| تسجيل الخروج (destructive) | Log out | `logout` |

**Toasts** (DS Toast 360×76 AR / 68 EN; icon in a soft circle at the start, title Label sm + description Caption muted):
| Toast | Tone / icon | AR | EN |
|---|---|---|---|
| Paused 12:2530 / 13:11765 | warning, `warning-2` | وقّفنا استقبال الحجوزات — ترجّعه من نفس الزر متى ما بغيت | Bookings paused — Resume it from the same switch anytime |
| Resumed 12:2531 / 13:11781 | success, `tick-circle` | رجعنا نستقبل الحجوزات — مواعيدك ظاهرة للمرضى في نبضي الحين | Bookings resumed — Your slots are visible to patients on Nabdi now |
Supply's `notify.js` already has `success / info / warning / error`; Supply only drew Success, the portal uses Warning here (reuse as is).

### B6. Compact page top → `src/components/portal/page-top.jsx` (`TabsRow`, `ActionsRow`, `GreetingRow`); do not change Supply's `page-header.jsx`
**Tabs row** (Bookings › New requests 17:5726 node 17:6129; EN 33:11387): `flex items-center justify-between`, 1120 × 37 at 1440, first child of the content (content `p-8 gap-6`, so the row sits 32 below the header).
- **Tabs** (logical start): DS Tabs **Segmented (glass)** default size, exactly Supply map §4.1: track `rounded-lg p-[3px] gap-1 bg-white/55 border border-white/80` + soft shadow (`0 2px 5px rgb(41 23 74/.08)` in this file), triggers `h-[29px] px-3 py-1 rounded-md` Label sm foreground; active `bg-white/92 border-white/90 shadow-sm text-primary`. Tabs = links (one route per tab).
- **Page actions** (logical end): `flex gap-2`; Buttons default size (36). **Left→right in both languages: export · secondary · primary** (AR: actions on the left; EN: on the right). New requests: Outline «تصدير» / "Export" (`export` icon) + Default «حجز جديد» / "New booking" (`add` icon). Primary's icon at the start.
- Copy: tabs «الطلبات الجديدة · التقويم · القائمة · الحضور اليوم» / "New requests · Calendar · List · Today's check-ins".
- Below the row: module content (here: Info Alert "Reply within 15 minutes", Stat Cards, request cards).
- Pages **without tabs** → actions-only row at the end; pages **without actions** → nothing (content starts with the first card).

**Tablet 768** (17:6451): same row, tabs at the start; **actions = only the primary as a round Icon Button Default 36 (`add`)** with `aria-label` = primary label; export/secondary dropped. Header at 768: breadcrumb + status pill + Language + bell + avatar, **no search**. Stat cards 2×2; request cards 1 column; Filter Bar mobile variant.

**Greeting row** (Dashboard only; 56:5028 node 64:26474; EN 61:6721): `flex justify-between items-center`, 1120 × 52.
- Start: Greeting column (gap 0.5): title **Title** (18 SemiBold) foreground + date line **Caption** muted.
- End: Page actions gap 2: Outline «حجز جديد» / "New booking" (`add`) + Default «سجّل حضور مريض» / "Check in a patient" (`tick-circle`) → Check-in dialog; New booking → `/bookings/new`.
- Copy: «صباح الخير يا سارة» / "Good morning, Sarah"; «الأحد 4 رجب 1448 · 13 Dec 2026 · فرع العزيزية» / "Sunday 4 Rajab 1448 · 13 Dec 2026 · Al Aziziyah branch" (Gregorian part Latin-only in AR). Greeting varies by time (مساء الخير / Good evening — UNSURE, only morning drawn).
- Breadcrumb on Dashboard: «الرئيسية» / "Home" only (single crumb).

---

## C. Compositions (build from DS primitives in `src/components/portal/`)

### C1. Countdown chip → `portal/countdown-chip.jsx`
Drawn: Bookings New requests 17:5726 (nodes 17:6307 warning, 17:6255 destructive) and Dashboard 56:5028 (56:5504 …).
- Pill `rounded-full px-2.5 py-1 gap-1`, 28 high; `timer-1` 14 at the start (AR: icon to the right of the text) + **Label xs** (12 Medium).
- Tones: warning = `bg-warning-soft text-warning-soft-foreground`; urgent = `bg-destructive-soft text-destructive-soft-foreground`.
- Copy and thresholds as drawn:
  | Frame | Values (tone) | AR format | EN format |
  |---|---|---|---|
  | Bookings › New requests (mm:ss inside the 15-min window) | 3:05 (destructive) · 8:15, 12:40, 14:20 (warning) | «باقي 8:15» | "8:15 left" / "3:05 left" |
  | Dashboard › Awaiting your reply (minutes) | 12 min (destructive) · 38 min, 1 h 5 min (warning) | «باقي 12 د» · «باقي 38 د» · «باقي 1 س 5 د» | "12 min left" · "38 min left" · "1 h 5 min left" |
- **UNSURE / inconsistent:** the brief says "warning → destructive under 15 min", but New requests shows 8:15 and 12:40 as warning (destructive only at 3:05), and the Dashboard shows 38 min / 1 h 5 min although the rule is a 15-minute reply window (log: "nearest 12 min"). Suggest: destructive under 5 min within the 15-min window; ask the design chat to align the Dashboard values.
- Behaviour: ticks every second (mm:ss) / minute; at 0 the request leaves the list (passed to another provider); `aria-live="off"` on the ticking text with an `aria-label` like "8 minutes 15 seconds left".

### C8 (drawn on Dashboard). Stacked channel bar chart → `portal/channel-bar-chart.jsx` (inside a Card; Recharts BarChart stacked, or plain flex bars)
Dashboard 56:5028 node 56:5612 «الحجوزات آخر 7 أيام» / "Bookings, last 7 days"; EN 61:6721.
- Card `p-6 gap-4 rounded-xl border bg-card shadow-sm`, 552 × 514 (row height equalised with the Awaiting card).
- Head: title **Title** + total «229 حجز» / "229 bookings" (Label sm muted) at the end.
- Legend (gap 4; dot 10 + Caption muted): Nabdi 58% (`chart-1` purple-700) · Online 27% (`chart-2` purple-300) · Walk-in 15% (`chart-3` blue-500). AR order (reading): «نبضي 58%» · «أونلاين 27%» · «حضوري 15%».
- Chart: 7 day columns, `justify-between`, each column `w-9` (36): track 255 high, bars 28 wide stacked bottom→top chart-1 / chart-2 / chart-3, **top segment `rounded-t-[6px]`**, 4 px gap then the day total (EN/Caption 12 foreground) on top. Day label Caption muted under the track (gap 1.5); **today's label `text-primary`**. Closed day (Fri): no bar, «مقفل» / "Closed" Caption muted in place of the total.
- Order: EN left→right Mon … Fri, Sat, Today (oldest left); AR mirrored (oldest on the right, «اليوم» on the left).
- Data drawn: Mon 52 · Tue 47 · Wed 55 · Thu 34 · Fri closed · Sat 29 · Today 48 (per-segment heights in Figma ≈ 58/27/15 % split).
- Note under chart (Caption muted): «الجمعة مقفل في فرع العزيزية. اليوم لين الحين 48 حجز.» / "Friday is closed at Al Aziziyah. Today so far: 48 bookings."
- Foot (spacer pushes it down): Outline **sm** «تقرير القنوات» / "Channels report" (`document-text`) → Finance › Statements (revenue by channel).
- No gridlines / y-axis drawn. Tooltip on hover per segment (DS Chart Tooltip) — not drawn (UNSURE). Never gold. One chart per card.
- 768 (56:5989): the card stacks full width (UNSURE exact width; tablet rows stacked per log).


### C2. Booking calendar grid (Bookings › Calendar tab) → `portal/booking-calendar/{calendar-toolbar,day-grid,week-grid,month-grid,booking-block,calendar-legend}.jsx`
Drawn: day per doctor 21:6651 (AR 1440), week 21:7769, Hijri month 22:7741, tablet day 21:7282; EN month 35:16165. No DS set; compose from Card, Segmented glass tabs, Button, Select, Badge.

**Toolbar (21:7137)**, one row under the tabs row (gap 16 to grid):
| Part | Spec | AR | EN |
|---|---|---|---|
| Date nav | Previous / Next = Outline icon buttons 32 (`arrow-right-2` / `arrow-left-2`, mirror in EN), «اليوم» Outline sm between them, then title Title 18 semibold | title day: «الأحد 4 رجب 1448 · 13 ديسمبر 2026»; week: «من 4 إلى 10 رجب 1448 · 13 إلى 19 ديسمبر»; month: «رجب 1448 · ديسمبر 2026 إلى يناير 2027» | "Today"; month: "Rajab 1448 · Dec 2026 – Jan 2027" (EN day/week titles not drawn: UNSURE, follow same pattern) |
| Group by | Drawn as Outline sm button + `arrow-down-2` in AR; in EN month it reads like a Select trigger (chevron). Build as DS **Select** (sm) | day «حسب الطبيب»; week «عيادة الأسنان»; month «كل العيادات» | "All clinics" (others UNSURE: "By doctor", "Dental clinic") |
| View | Segmented glass tabs (sm) | يوم · أسبوع · شهر | Day · Week · Month |
Position: EN = date nav at start (left), Group-by centre, view tabs at end (right). AR mirrored (date nav right, view tabs left).

**Day grid (21:6651)** — Card `rounded-xl border bg-card`, 1120×683 at 1440:
- Head row 64: one column per doctor (4 at 1440, each ~265), centred: name Label sm «د. ريم الشهري», sub Caption muted «الباطنة · 5 حجوزات» (specialty · N bookings). Time column 56 at logical start (AR right / EN left), empty head.
- Body 616: hour rows 56 px, 8:00 → 18:00 (labels «8:00 ص» … «12:00 م» … «6:00 م» Caption muted, top-aligned in time column); hour lines 1 px `border`; column separators 1 px `border`.
- **Booking block**: absolute in column, inset 4 px each side, top = start time, height = duration (drawn 24 / 38 / 52 for 15 / 30 / 45+ min, UNSURE mapping); `rounded-md px-2 py-1`; patient name Label xs (12 Medium) truncate; optional second line Caption «تقويم · 10:00 ص» (service · time) when tall enough. Click → booking side sheet.
- Tones: Confirmed `primary-soft` / `text-primary` · Checked in `success-soft` / `success-soft-foreground` · Waiting `info-soft` / info text · Awaiting reply `warning-soft` + 1 px **dashed** `warning` border + `warning-soft-foreground` · No-show `destructive-soft` / `destructive-soft-foreground` · Break `bg-muted` `text-muted-foreground` «استراحة» / "Break" (not clickable).
- **Now line**: 2 px `bg-destructive` across the doctor columns (not the time column) at current time.
- Legend under the card (gap 12, swatch 12 rounded-sm with tone fill + border, Caption): «مؤكد · حضر · بالانتظار · بانتظار ردك (dashed) · لم يحضر» / "Confirmed · Checked in · Waiting · Awaiting reply · No-show".

**Week grid (21:7769)** — same card/time column; 7 day columns Sun→Sat (EN left→right, AR right→left). Head: «الأحد 4» Label sm + «4 حجوزات» Caption; **today column**: head and body tinted `primary-soft` (subtle); **Friday column**: whole column `bg-muted` with «مغلق» Caption centred. Blocks as in day view (narrower, name only).

**Month grid (22:7741 AR, 35:16165 EN)** — Card; weekday header row 40 (Caption/Label sm muted centred: Sun … Sat / الأحد … السبت); cells ~160×116, 1 px borders:
- Top row of cell: **Hijri day** Label md semibold at start (EN left / AR right), **Gregorian day** Caption muted at end.
- «18 حجز» / "18 bookings" Caption `text-primary`.
- Optional chip «2 بانتظار ردك» / "2 awaiting" — pill `warning-soft` text `warning-soft-foreground` Caption, px-2.5 py-0.5.
- Load bar at cell bottom: track 4 h `bg-muted` rounded-full, fill `primary`; fill **amber (`warning`)** when the day is near full (drawn for 18 bookings; threshold UNSURE ≈ ≥ 16 or ≥ 85 % capacity). Fill grows from end side in EN screenshot (right-aligned) — UNSURE, likely capacity bar aligned to logical end.
- Today: Hijri number in a 28 filled `primary` circle, white text.
- Friday / days outside the Hijri month: cell `bg-muted`, outside days have numbers only; Fridays show «مغلق» / "Closed".
- Footnote (Caption muted) under card: «الشريط تحت الرقم يوضّح زحمة اليوم · البرتقالي يعني قرّب يمتلي» (EN UNSURE: "The bar shows how busy the day is · amber means it's nearly full").
- Click a cell → Day view for that date.

**768 (21:7282 tablet day)**: tabs row keeps the 4 tabs, primary action becomes round icon button `+` (no Export); toolbar = date nav + Hijri-only title «الأحد 4 رجب 1448» (no Gregorian) + view tabs; **no Group-by**; grid shows **3 doctor columns** + time column, horizontal swipe for the rest; swipe hint under card Caption muted «اسحب يمين ويسار عشان تشوف باقي الأطباء (د. نوف الدوسري)» (EN UNSURE "Swipe to see the other doctors"); legend wraps under it.

### C3a. Week staff-schedule grid (Schedule › Staff schedules) → `portal/staff-week-grid.jsx` + `portal/shift-chip.jsx`
Drawn: file B AR 1440 2007:1075 · AR 768 2007:1868 · EN 1440 2016:8579 (EN 768 2016:9507). Sizes below are read from screenshots (approximate, ±2 px).
- **Tabs row**: Segmented glass tabs «أيام العمل · جداول الطاقم · قواعد المواعيد · الإجازات والعطل» / "Working days · Staff schedules · Booking rules · Leave & holidays"; actions Outline «انسخ الأسبوع اللي قبل» / "Copy last week" (`copy`) + Default «أضف دوام» / "Add shift" (`add`).
- **Toolbar**: week nav (Prev/Next icon buttons 32) + title Title 18 «من 4 إلى 10 رجب 1448» / "4–10 Rajab 1448" + Outline «هالأسبوع» / "This week" + Select «فرع العزيزية» / "Aziziyah branch" (w ~180). Legend at the far end (dot 8 + Caption): «صباحي · مسائي · إجازة · تعارض» / "Morning · Evening · Leave · Conflict" (dots primary / blue-500 / amber-500 / red-600).
- **Conflict banner** (DS Alert, warning, `warning` icon): «فيه تعارض: د. خالد المطيري عنده دوام بفرع الملز يوم الثلاثاء 6 رجب بنفس الوقت.» / "Conflict: Dr. Khalid Al-Mutairi has a shift at Malaz branch on Tue 6 Rajab at the same time."
- **Grid card** `rounded-xl border bg-card`, full width (1120 at 1440). Head row ~72 `bg-muted/50`: first column «الطاقم» / "Staff" (~210 wide at 1440, ~130 at 768), then 7 day columns equal: weekday Caption muted («الأحد» / "Sunday"), Hijri «4 رجب» / "4 Rajab" Label md, Gregorian Caption muted «13 Dec» (Gregorian line hidden at 768). **Today column** head + body cells tinted `primary-soft`-ish (`bg-primary/10`).
- **Staff cell**: Avatar 40 (initials, `primary-soft`) + name Label md («د. ريم الشهري» / "Dr. Rim Al-Shehri", wraps to 2 lines in EN) + role Caption muted («جلدية» / "Dermatology"). Rows ~60–85 high (grow with name), 1 px row borders.
- **Shift chip** (cell padding 6, chip fills cell, `rounded-md px-2 py-1.5`, two lines Caption/Label xs):
| Kind | Fill / text | Line 1 AR / EN | Line 2 AR / EN |
|---|---|---|---|
| Morning | `primary-soft` / `text-primary` | صباحي / Morning | «8:00 ص إلى 4:00 م» / "8 AM–4 PM" |
| Evening | `info-soft` (blue-50) / blue-700 | مسائي / Evening | «2:00 م إلى 10:00 م» / "2 PM–10 PM" (Sat «4:00 م إلى 10:00 م» / "4 PM–10 PM") |
| Leave | `warning-soft` / `warning-soft-foreground` | إجازة مرضية / Sick leave | يوم كامل / Full day |
| Conflict | `destructive-soft` fill + 1 px `destructive` border / destructive text, `info-circle` 12 after label | تعارض / Conflict | «دوام بفرع الملز» / "Shift at Malaz" |
| Day off | transparent, 1 px **dashed** `border`, centred Caption muted | راحة / Day off | — |
| Closed day (Fri) | whole column cell `bg-muted`, centred Caption muted | مغلق / Closed | — |
- Footer (Caption muted, px-4 py-3, top border): «6 من الطاقم · 228 ساعة هالأسبوع · إجازة وحدة · تعارض واحد» / "6 staff · 228 hours this week · 1 leave · 1 conflict".
- Behaviour: click a chip → shift side sheet (edit); click an empty cell → Add shift prefilled; conflict chip → conflict compare dialog.
- **768**: tabs row keeps tabs; actions collapse to one round primary `+` icon button (no Copy last week). Legend moves above the toolbar (own row, start-aligned). Chips show **line 1 only** (no hours, no "Full day"/"Shift at Malaz"); no Gregorian dates in head; staff column narrower; grid fits 768 without horizontal scroll.

### C3b. Permissions matrix (Settings › Users & permissions › Permissions) → `portal/permissions-matrix.jsx`
Drawn: file C AR 1440 2023:3663 · AR 768 2023:4425 (EN twin on page 2002:4, id not checked — EN labels below marked UNSURE).
- Page: Settings side-nav card (start) + content. Content head: title Title 20 «الصلاحيات حسب الدور» + sub Caption muted «وش يقدر يسوي كل دور. صلاحيات المدير كاملة وما تتعدل.»; actions Outline sm «رجّع الافتراضي» (`refresh-2`) + Default sm «احفظ» (`tick-circle`). EN UNSURE: "Permissions by role" / "What each role can do. Admin has full access and can't be changed." / "Reset to default" · "Save".
- Key row (Caption, icon 16): «ما يقدر» (`minus-cirlce`, muted) · «يشوف بس» (`eye`, primary) · «يقدر» (`tick-circle`, success). EN UNSURE: No access · View only · Can do.
- **Table** (DS Table in Card `rounded-xl border`): first column «الإجراء» / "Action" (start, ~250 at 1440), then 6 role columns equal and centred: «المدير» (with `lock` 14 — locked column) · «الاستقبال» · «الطبيب» · «المنشق» (sic — likely «المنسّق» coordinator, UNSURE copy typo) · «الميداني» · «المحاسب». EN UNSURE: Admin · Reception · Doctor · Coordinator · Field staff · Accountant.
- Group rows (`bg-muted/50`, Label sm semibold, full width): «الحجوزات» · «الجدول» · «الخدمات والرعاية المنزلية» · «المالية والتقييمات» · «الإعدادات».
- Rows (49 high, Body sm) and values (Admin · Reception · Doctor · Coordinator · Field · Accountant; ✓ = can, 👁 = view, – = none):
| Action | Values |
|---|---|
| قبول ورفض حجوزات نبضي | ✓ ✓ – – – – |
| حجز وتعديل وإلغاء المواعيد | ✓ ✓ 👁 – – – |
| تسجيل الحضور وعدم الحضور | ✓ ✓ ✓ – – – |
| فتح حالة وخطة علاج | ✓ 👁 ✓ – – – |
| أيام العمل وقواعد المواعيد | ✓ – 👁 – – – |
| طلب إجازة | ✓ ✓ ✓ ✓ ✓ ✓ |
| اعتماد الإجازات والعطل | ✓ – – – – – |
| إضافة الخدمات وتعديل الأسعار | ✓ – 👁 ✓ – 👁 |
| توزيع الزيارات المنزلية | ✓ – – ✓ – – |
| تحديث حالة الزيارة | ✓ – – ✓ ✓ – |
| التسويات والكشوف | ✓ – – – – ✓ |
| الاسترداد | ✓ – – – – ✓ |
| الفواتير وإرسالها للمريض | ✓ ✓ – – – ✓ |
| الرد على التقييمات | ✓ – 👁 – – – |
| المستخدمين والصلاحيات | ✓ – – – – – |
| العقد والحساب البنكي | ✓ – – – – 👁 |
- Cell = 20 px icon button cycling none → view → can (UNSURE: could be a small dropdown; nothing drawn for the open state). Admin column not interactive.
- Info alert under the table (DS Alert info, blue): «الصلاحيات تنطبق على الفروع اللي المستخدم مضاف لها بس. مدير الفرع = مدير بصلاحيات فرعه.»
- **768**: Settings side-nav becomes a Select labelled «القسم» («المستخدمون والصلاحيات»); table keeps all 7 columns (narrow role columns, Caption head), action labels wrap to 2 lines.

### C4. Visit status timeline + map placeholder (Home care) → `portal/visit-timeline.jsx`, `portal/map-placeholder.jsx`
Drawn: file B Visit detail AR 2027:2910 / AR 768 2027:3486 / EN 2037:12389; Daily dispatch AR 2025:54 / EN 2037:5402.
**Map placeholder** (no real map in v1; static block):
- Card title «وين وصل» / "Live location" + status badge `primary-soft` «في الطريق» / "On the way"; dispatch card title «على الخريطة» / "On the map" + badge success-soft «مباشر» / "Live".
- Map area `rounded-lg`, background `card`, blocks of `bg-muted` (neutral-100) rounded-md separated by 8–10 px white "roads" (a 4×3 grid of rectangles of varied widths). Height ~280 (visit) / ~240 (dispatch).
- Pins: 24 circle with white 2 px ring + 14 icon: practitioner `car` on blue-500 (visit, label chip «نواف الزهراني»/"Nawaf Al-Zahrani" Caption on white pill); patient home `location` on amber-500 label «بيت المريضة» / "Patient's home"; branch `hospital` on primary label «الفرع» / "Branch"; practitioner idle `profile-circle` blue-500; late `car` on red-600; awaiting `location` amber.
- Dispatch legend (dot 8 + Caption): «بانتظار التوزيع · متأخر · ممارس» / "Awaiting assignment · Late · Practitioner".
- Stats row under map (visit; icon 16 muted + Body sm): «طلع 9:48 ص» / "Left 9:48 AM" (`timer-1`) · «4.6 كم» / "4.6 km" (`routing-2`) · «يوصل بعد 12 دقيقة» / "Arrives in 12 min" (`clock`).
**Visit timeline** (card title «مراحل الزيارة» / "Visit timeline"): vertical list, gap ~16, each step = dot 10 + title Body sm medium + sub Caption muted. No connector line drawn here (the Booking activity timeline in Booking detail does draw a 1 px line between dots — see C7 note).
| # | AR title · sub | EN title · sub | State drawn |
|---|---|---|---|
| 1 | انطلبت من نبضي · 3 رجب · 8:12 م | Booked on Nabdi · 3 Rajab · 8:12 PM | done (success dot) |
| 2 | توزّعت على نواف الزهراني · 4 رجب · 7:40 ص · تلقائي | Assigned to Nawaf Al-Zahrani · 4 Rajab · 7:40 AM · auto | done |
| 3 | طلع للمريضة · 9:48 ص | Left for the patient · 9:48 AM | done |
| 4 | في الطريق · يوصل تقريبًا 10:12 ص | On the way · ETA 10:12 AM | **current** (primary dot, text foreground) |
| 5 | وصل وسجّل دخول · بالموقع | Arrived and checked in · By location | upcoming (dot `bg-muted`/border, text muted) |
| 6 | المريضة أكدت الجلسة برمزها · 6 أرقام من تطبيق نبضي أو رسالة | Patient confirmed with her code · 6 digits from the Nabdi app or SMS | upcoming |
| 7 | خلصت وسجّل خروج · المبلغ يدخل تسوية الأسبوع | Done and checked out · Amount joins the weekly settlement | upcoming |
- **768**: single column; order map → timeline → patient → practitioner → send link; page actions collapse to one round icon button (`arrow-swap`, change practitioner) — Cancel visit moves to the overflow (UNSURE).

### C5a. Rating breakdown bars (Reviews) → `portal/rating-breakdown.jsx`
Drawn: file C AR 2012:54 / AR 768 2012:1164 / EN 2017:3234. Three equal-height cards in a row.
- **Overall rating** «التقييم العام» / "Overall rating": big number EN/Display «4.6» (~36 bold) + 5 stars 16 (`star-1`, amber-500 outline; filled stars UNSURE — drawn as outlines) + Caption «من 1,284 تقييم» / "from 1,284 reviews". Then 5 rows (gap ~8): star label Caption («5»…«1»), track 6 high `bg-muted` rounded-full, fill **amber-500 (`warning`)** from logical start, count Caption muted at the end (892 / 241 / 78 / 41 / 32). Width = count / max-count share (892 ≈ 70 % of track drawn, so likely count/total; UNSURE).
- **What patients rate** «وش يقولون عنكم» / "What patients rate": 4 rows label Body sm + value Label sm at end, full-width bar 4 high under it (amber fill = value/5): «التعامل» Staff manner 4.8 · «النظافة» Cleanliness 4.7 · «الالتزام بالموعد» Punctuality 4.2 · «وضوح الأسعار» Price clarity 4.5.
- **Your replies** «ردودكم» / "Your replies": key-value rows: Reply rate 92% · Avg. reply time «5 ساعات»/"5 hours" · Awaiting your reply 2 · Under Nabdi review «تحت المراجعة بنبضي» 1; note Caption «الرد السريع يرفع ظهوركم في نتائج البحث بنبضي.» / "Quick replies raise your place in Nabdi search results."
- Per-doctor list card «حسب الطبيب والممارس» / "By doctor and practitioner": name · specialty, Caption «214 تقييم» / "214 reviews", rating + `star-1` amber at end; foot Caption «ما تقدرون تحذفون تقييم. لو فيه مخالفة بلّغوا عنه ونبضي يراجعه.» / "You can't delete a review. If it breaks the rules, report it and Nabdi reviews it."
- Never gold: stars and bars use `warning` amber (per DS). **768**: the three cards stack (UNSURE; not opened).

### C5b. Load bar «2 من 5 زيارات» → `portal/load-bar.jsx`
Drawn: Home care › Practitioners today (B 2025:54 / EN 2037:5402) and Dashboard 57:5753 (`Bar |r=0.400`, 140×6 — ratio carried in the layer name).
- Caption muted label above «2 من 5 زيارات» / "2 of 5 visits"; track 80×6 (Home care) / 140×6 (Dashboard) `bg-muted` rounded-full; fill `primary` from logical start (right in AR, left in EN), width = done / capacity.
- Fill turns **amber** on Majed «3 من 4» (75 %) while Nawaf «4 من 6» (67 %) stays purple → threshold ≈ ≥ 75 % (UNSURE).
- Next to it a status badge: «متاحة» Available (success-soft) · «في زيارة» On a visit (info-soft) · «في الطريق» On the way (primary-soft) · «متأخر» Late (destructive-soft).

### C6. Payment-code QR card (Case › Pay at clinic) → `portal/payment-code-card.jsx` (`qrcode.react`)
Drawn: file A AR 37:20988 / EN 41:23057 (EN 768 41:23697; AR 768 37:21398).
- Card (wide column ~684 at 1440, p-7, centred content): title «رمز الدفع» / "Payment code" + countdown chip at end (C1, amber) «ينتهي بعد 9:42» / "Expires in 9:42" (`timer-1`).
- Sub Body sm muted centred: «خلّ المريض يمسح الرمز بكاميرا جواله، ويدفع من صفحة نبضي الآمنة.» / "Have the patient scan it with their phone camera and pay on Nabdi's secure page."
- QR tile 232×232 `rounded-xl border bg-card p-4`, QR modules in `purple-950` (#2e1d52).
- Amount EN/Display ~30 bold «2,590.00 ر.س» / "SAR 2,590.00"; payment no. row Caption muted «رقم الدفع» / "Payment no." + Label md «NB-P-5531».
- Waiting pill `bg-muted rounded-full px-4 py-2` + spinner `loading` 14 + Caption muted «ننتظر المريض يدفع... الصفحة تتحدّث لحالها» / "Waiting for the patient to pay... this page updates itself".
- Methods Caption muted «مدى · بطاقات ائتمانية · Apple Pay · تمارا» / "mada · credit cards · Apple Pay · Tamara".
- Actions Outline sm: «رمز جديد» / "New code" (`refresh-2`) · «اطبع الرمز» / "Print code" (`printer`).
- Side column: «وش بيدفع» / "What they're paying" (Order-summary style rows: «جلسة علاج طبيعي للركبة × 8» 1,440.00 · «رنين مغناطيسي للركبة × 1» 850.00 · «مراجعة عظام × 2» 300.00; total «الإجمالي شامل الضريبة» / "Total incl. VAT" 2,590.00); card «دفع كاش؟» / "Paying cash?" + Caption «سجّل المبلغ اللي استلمته. عمولة نبضي تنضاف على فاتورتك الشهرية.» / "Record the amount you received. Nabdi's commission is added to your monthly invoice." + full-width Outline «سجّل دفع كاش» / "Record a cash payment" (`money`); full-width Outline «رجوع للحالة» / "Back to case" (`arrow-left-2`/`arrow-right-2`).
- Expired state (41:24928 EN / AR in States): code expired → "New code" primary (not opened; UNSURE copy). Countdown < 1 min should switch chip to destructive (C1 rule).

### C7. Send-to-patient block → `portal/send-to-patient.jsx` (one component, props: title, channels[], primary label, secondary action)
Drawn: Booking detail A 27:9003 / EN 35:19692; Invoice detail C 2008:3537 / EN 2011:13956; also Visit detail B 2027:2910 (tracking link). Card p-6, title Title 18, sub Caption muted, then a list of DS **Checkbox** rows (gap 16): label Body md + description Caption muted under it; a channel with no contact = disabled checkbox + muted label + reason.
| Instance | Title AR / EN | Sub AR / EN | Channels (state) | Actions |
|---|---|---|---|---|
| Booking detail | أرسل للمريض / Send to patient | «نعرض الطرق اللي عندنا بياناتها في ملفه» / "Only channels with contact details in their file" | رسالة نصية/SMS ✓ «+966 5• ••• 4821» · واتساب/WhatsApp ✓ same masked no. · البريد/Email disabled «ما عندنا بريده في الملف»/"No email in their file" · تطبيق نبضي/Nabdi app ✓ «يوصله إشعار في التطبيق»/"Gets an in-app notification" | Default «أرسل التفاصيل»/"Send details" (`send-2`) + Outline «اطبعها»/"Print" (`printer`), equal width side by side |
| Invoice detail | أرسل الفاتورة للمريض / Send the invoice to the patient | «القنوات من بيانات المريض في ملفه» / "Channels from the patient's profile" | SMS ✓ «على جواله المسجّل»/"To his registered mobile" · WhatsApp ✓ «على نفس الرقم»/"Same number" · Nabdi app ☐ «انرسلت 3 رجب · 4:12 م»/"Sent 3 Rajab · 4:12 PM" · Email disabled «ما عندنا بريده»/"No email on file" · مطبوعة/Printed ☐ «اطبعها وسلّمها له بالعيادة»/"Print and hand it over at the clinic" | Default sm «أرسل الحين»/"Send now" (`send-2`) at end |
| Visit detail | أرسل رابط التتبع للمريضة / Send tracking link to patient | «القنوات من بيانات المريضة في ملفها» / "Channels from the patient's profile" | SMS ✓ «على جوالها المسجّل»/"To her registered mobile" · WhatsApp ✓ · Nabdi app ✓ «إشعار بالتطبيق»/"App notification" · Email disabled «ما عندنا بريدها»/"No email on file" | Default sm «أرسل الرابط»/"Send link" |
- Masked phone format `+966 5• ••• 4821` (always LTR). Printed is a channel row (invoice) or a secondary button (booking) — inconsistent between screens (UNSURE which wins; suggest a `printable` prop).
- Booking detail also has the **Booking activity** timeline (C4 style with a 1 px vertical connector between 8 px dots; first dot muted, others primary): «طلب المريض الحجز من تطبيق نبضي» / "Patient requested via the Nabdi app" … «انرسل تذكير قبل الموعد بيوم» / "Reminder sent one day before".
- After send → Success toast (Supply `notify.success`).

## DS gaps (no DS set exists; build as portal compositions, or raise for the DS)
1. Booking calendar grids (day per doctor / week / Hijri month), booking block tones, now line, month load bar (C2).
2. Week staff-schedule grid + Shift chip (C3a).
3. Permissions matrix + tri-state permission cell (C3b).
4. Map placeholder + map pins (C4) — no map component or pin icon set in the DS.
5. Visit / activity timeline (vertical step list with done/current/upcoming) — Booking Stepper is horizontal only (C4, C7).
6. Rating breakdown bars + star row (C5a); Load bar (C5b) — the DS has Progress but no amber-threshold or ratio-label variant.
7. Countdown chip (C1) — threshold inconsistent across screens (Bookings red at 3:05, Dashboard red at 12 min) — UNSURE.
8. Payment-code QR card (C6) and QR Check-in Card has no copy-code button drawn (A9).
9. Send-to-patient block (C7) drawn three ways (Printed as row vs button, different sub copy).
10. Stacked channel bar chart (C8) — no DS chart set beyond tokens; no tooltip drawn.
11. Portal Rail: no dot badges drawn for counts (B2). Group-by in calendar drawn as Outline button (AR) but Select in EN (C2) → use Select.
12. Header initials: EN Bookings/Cases frames show «SO», elsewhere «SA» (Figma inconsistency; use SA).
13. «المنشق» role label in Permissions looks like a typo for «المنسّق» (UNSURE — confirm with design).
14. EN labels for Booking Stepper, calendar Group-by options, month footnote, tablet swipe hint, and the Permissions page are not confirmed from EN frames (UNSURE).
