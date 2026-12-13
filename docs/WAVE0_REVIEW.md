# Wave 0 review: Provider Portal DS page (`/ar/ds`, `/en/ds`)

Reviewer: fresh read-only pass, 2026-12-13. Repo HEAD 7b282c5. Nothing in the repo or Figma was edited.
Screenshots: `C:\Users\MIRO\AppData\Local\Temp\claude\s\831781336439\scratchpad\shots\<section>__<ar|en>__<1440|768>.png` (78 sections × 4) and `x-*.png` (interaction runs).
Scripts: `shots.mjs`, `inter.mjs`, `small.mjs`, `gold.mjs`, `dbg*.mjs` in the same scratchpad.

## Checked and passing
- **Bookings status flow** (header A): the switch opens the Pause dialog. «لمدة ساعة» → «أوقف الاستقبال» sets the status to paused and shows the toast «وقّفنا استقبال الحجوزات / ترجّعه من نفس الزر متى ما بغيت». Switching it on again resumes and shows the toast «رجعنا نستقبل الحجوزات…». Space on the focused switch also opens the dialog. The paused header (B) resumes at once.
- **Pause dialog** matches 11:2781 word for word. In the AR footer the primary is to the right of Cancel (x=555 vs 489).
- **Paused banner** matches 11:2092. **Portal Header** matches 8:1267 and Shell 9:54 / 13:7524 (the search copy follows the shell frames). **Rail** matches 7:5420 (no count badges in Figma either). The rail tooltip shows the count («الرعاية المنزلية · 3 بانتظار الإسناد»).
- **Branch switcher** matches 12:2528, and **user menu** items are correct (Logout is in the menu).
- **Sidebar AR** matches 7:3779. **Booking Stepper** matches 39:585. **Doctor Card** matches 38:263, **QR Check-in Card** 40:863, and **Payment code (live state)** 37:20988.
- **Time-slot picker keyboard**: roving arrows (RTL-aware) work on day chips, Space selects, Tab goes to the slots, arrows + Enter select a slot.
- **§7 greps** on all files in scope:
  - no physical classes;
  - no raw hex;
  - no native `<input>`/`<select>`/`<textarea>`;
  - no `offer`/gold class rendered on the page (a DOM scan found 0 elements);
  - no Arabic-Indic digits in the page text;
  - no unnamed buttons, links or switches (0 found);
  - ghost is used only on icon buttons, all with an `aria-label`.
- **AR button order** in `send-to-patient.jsx`, `payment-code-card.jsx` and every dialog footer in `c-overlays-shell.jsx` follows the rule (reading order [secondary, primary]; the footer renders the primary rightmost).
- **Money** in `c-overlays-shell.jsx:343-346` uses halalas: 2,590.00 − 259.00 − 64.75 = 2,266.25 ✔. VAT 15% is in `lib/money.js:5`.
- **`design-sync.json`**: every code path it lists exists, and all the new DS sets plus the portal-local map are there.

---

## BLOCKER

### B1. Input OTP digits are reversed in Arabic (codes render right-to-left)
- **Where:**
  - `src/components/ui/input-otp.jsx:41-52`: `dir="ltr"` is passed to `<OTPInput>`, and input-otp spreads it onto the hidden `<input>`, not onto the slot container.
  - The pre-mount branch (`:30-36`) does put `dir="ltr"` on the container, so the page renders correctly on the server and then flips after hydration.
- **Evidence:**
  - `shots/x-otp__ar__1440.png` and `shots/input-otp__ar__1440.png`: "482916" shows as `6 1 9 2 8 4` left→right; the Typing state «482» shows `_ _ | 2 8 4` with the caret on the left. Typing `12346` fills from the right.
  - DOM check (`gold.mjs`): `INPUT dir=ltr parentDir=rtl` (the container computes to rtl).
  - Figma 10:219 shows `4 8 2 9 1 6` left→right in both directions.
- **Impact:** check-in by 6-digit code, the visit-confirm code and the bank-change OTP would all show reversed codes to Arabic staff.
- **Fix:** wrap the slot row in an LTR box. Either put `dir="ltr"` on `InputOTPGroup` (`<div dir="ltr" …>`), or add `containerClassName` with `[direction:ltr]` in `InputOTP`. Re-screenshot `#input-otp` in AR.

---

## SHOULD-FIX

### S1. Payment code card: the "expired" state is invented, but Figma draws it (38:20845)
- **Where:** `src/components/portal/payment-code-card.jsx:26-31, 82-104, 58-62` (the comment says "expired state not opened in Figma").
- **Figma 38:20845 vs code:**

| Part | Figma 38:20845 | Code |
|---|---|---|
| Sub text | Unchanged («خلّ المريض يمسح الرمز…») | Swaps in invented copy («انتهى وقت الرمز. اطلع رمز جديد…») |
| Waiting pill | Replaced by «انتهت صلاحية الرمز بعد 10 دقائق. سوّ رمز جديد للمريض.» | Removes the pill |
| QR | Faded only | Faded, plus an «انتهى الرمز» label over it |
| «اطبع الرمز» | Enabled | Disabled |

  The chip «انتهى الرمز» and the primary «رمز جديد» match.
- **Evidence:** `shots/payment-code-card__ar__1440.png` vs Figma 38:20845.
- **Fix:**
  - Use the Figma copy word for word; get the EN twin from the log.
  - Keep the sub text and replace the pill text.
  - Drop the QR overlay label.
  - Keep Print enabled.

### S2. OTP drops Arabic-Indic digits instead of normalising them
- **Where:** `ui/input-otp.jsx:21` uses `pattern = REGEXP_ONLY_DIGITS` (`^\d+$`, ASCII only).
- **Evidence:** typing `12a34٥6` gives `12346` (`inter.mjs` output); «٥» is lost silently.
- **Why it matters:** staff on an Arabic keyboard or numpad would type ٠–٩.
- **Fix:** map `[٠-٩۰-۹]` → `0-9` in `onChange` (or `pasteTransformer`) before the pattern check, so the shown value stays Latin (§7.3).

### S3. Formal «تم» in the Appointment Card (copied word for word from Figma)
- **Where:** `src/components/nabdi/appointment-card.jsx:15`, `badge: 'تم تسجيل حضورك'`. It renders on `/ar/ds` (`#appointment-card`).
- **Conflict:** Figma 38:734 does draw «تم تسجيل حضورك», so rule 7.4 ("no formal «تم»") clashes with word-for-word copy.
- **Fix:** don't change it silently. List it for the design chat, for example «سجّلنا حضورك» / «حضورك مسجّل».
- **Related:** the card's copy is patient-facing («سجّل حضورك», «دورك رقم 3», «اعرض الرمز»). Before Wave 2 uses it in the portal, confirm the provider-side copy.

### S4. The 1440/768 shell states can't be compared, and the tablet overlay is missing from the DS page
- **What's missing:**
  - The Wave 0 "done when" asks `/ds` to match the Figma sets at 768 and 1440. The page shows the sidebar, rail and header only as separate boxes inside a 1280-wide column. There is no shell composition (Expanded 9:54 / collapsed 9:2808 / tablet rail 9:3815 / tablet overlay 9:4225).
  - Collapse/expand is not interactive: `e-portal-shell.jsx:78,81,89` pass `onCollapse={noop}` and `onExpand={noop}`.
  - Nothing renders the tablet overlay (sidebar as an overlay with a scrim, opened from the rail brand).
- **Fix:** add a small framed shell demo:
  - state toggles for expanded ⇄ rail (real collapse/expand);
  - the paused state;
  - a "tablet" frame with the rail plus a Sheet overlay sidebar.
  
  Otherwise, tell the user these states land in Wave 1.

### S5. Intermittent hydration mismatch on `/ds`
- **Evidence:**
  - First run (`shots.mjs`): each of the 4 loads (ar/en × 1440/768) logged "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties…".
  - The Next dev indicator shows "1 Issue" in `shots/page-top__ar__768.png` and `shots/portal-sidebar__ar__1440.png`.
  - Three later runs were clean, so it couldn't be reproduced on demand.
- **Likely causes:**
  - input-otp's mount swap (`ui/input-otp.jsx:21-37`);
  - `todayISO()` / `new Date()` in `nabdi/calendar.jsx:37` around a date edge;
  - an HMR recompile while the builder was editing.
- **Fix:** open `/ar/ds` fresh after a dev-server restart and read the diff in the overlay. If it's the OTP swap, B1's fix is a good moment to check it again.

### S6. Countdown chip thresholds don't match the brief
- **Where:** `portal/countdown-chip.jsx:62-63`. The defaults are `warnBelowSec = Infinity` (always amber) and `urgentBelowSec = 300` (red under 5 min).
- **Brief:** §5a says "warning → destructive under 15 min".
- **Code comment:** notes that Figma is inconsistent (Bookings 8:15 amber / 3:05 red; Dashboard 12 min red).
- **Fix:**
  - Confirm one rule with the design chat.
  - Put the 15-min reply window and the 10-min payment-code validity in one constants module (Wave 1 helpers) instead of per-call props.
  - Today nothing in the code says 15 or 10 min; only demo deadlines exist.

---

## NIT

- **N1. Time Slot "Booked" adds a line-through that Figma doesn't draw.**
  - Where: `nabdi/time-slot.jsx:49` (`line-through`).
  - Figma 39:282 / 39:508 show booked slots as a muted fill only. The W4 brief (`CODE_CHAT_NABDI_DS_W4.md:33`) asks for "muted + line-through".
  - Figma wins (§4): drop the line-through or get the design chat to add it. Evidence: `shots/time-slot__ar__1440.png`, `shots/time-slot-picker__ar__1440.png`.
- **N2. Figma copy inconsistency, to report rather than fix:** the EN sidebar master 7:4916 says "Dashboard", while the Shell frames (13:7524) and the code say "Home".
- **N3. Branch switcher group label:** «فروعك» is Label sm foreground (bold) in 12:2528, but caption muted in code (`shots/x-branch__ar__1440.png`).
- **N4. Duplicate send patterns:**
  - `portal/channel-rows.jsx` (Supply pattern) sits next to `portal/send-to-patient.jsx`.
  - ChannelRows labels differ from SendToPatient («الإيميل» / «رسالة SMS» vs «البريد» / «رسالة نصية»).
  - Its JSDoc example passes a raw phone/email as `details`, which invites showing unmasked contacts (§7.10).
  - Fix: route all patient sends through SendToPatient, or pass masked values only and align the labels.
- **N5. Hard-coded copy in components:** countdown, payment code, send-to-patient and time-slot-picker copy lives in `T` objects inside the components, not in `messages/*`. That's fine for Wave 0, but it's harder to keep word for word with Figma.
- **N6. The DS page catalogues the `ghost` text Button variant** (`ds-showcase/a-actions-forms.jsx:41,134`). Label it "not for screens (§7.5)", or hide it on the portal DS page.
- **N7. Below md (390 px):**
  - The showcase avatar trigger in `#user-menu` is 32×32; the header one is padded to 44, so this only affects the demo.
  - Booking-calendar blocks are 24–38 px high (the layout isn't designed below md).
  - The copied sections `#switch`, `#choice-row` and `#filter-bar` overflow horizontally (`small.mjs`).
- **N8. Commission is hard-coded in the showcase** (`c-overlays-shell.jsx:344-345`, `* 0.1` / `* 0.025`). Move the rates to `lib/money` (Wave 1) so tests and UI share them.
