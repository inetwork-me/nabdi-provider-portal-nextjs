# V1.1 MAP · design gaps closed (read-only map, 2026-12-15)

Map agent output for `CODE_CHAT_PROVIDER_PORTAL_V1_1_GAPS.md`. Code at `937bba9` (main, clean). Nothing in `src/` was
edited. Sources read: the brief, DESIGN_LOG «v1.1 gaps» → end, DESIGN_CHAT v1.1 §4–§6, WAVE2 §8, WAVE3 §8, WAVE4 (§0.3,
§7.11), WAVE6 §9, WAVE7 §9, GITHUB_PAGES.md. Figma opened with get_metadata / get_design_context / get_screenshot
(DS sets and their descriptions; AR frames of every item; EN copy taken from the log + message files).

**Figma wins.** Every place where Figma differs from the brief or the log is marked **DIFF**. Every open point is under
**Doubts**; the ones that need the lead are collected in §D at the end.

Legend: `msg:` = message key (`<ns>.<path>`; part files under `messages/<l>/<ns>/<part>.json` are deep-merged into the
namespace, see `src/i18n/request.js`). **NEW** = the string is not in `messages/` yet.

---

## Wave 1 · DS components (#1–#8)

General rules for all new DS components (from the DS descriptions):
- Every set has `Dir=LTR|RTL`; code uses logical classes only (no `dir` prop needed).
- Sizes: `md`/`default` = desktop dialogs/forms; `xl` = phones (< 768): 48 px controls, 16 px text, 20 px icons.
  Convention already used by `nabdi/date-field.jsx` (`size="xl"`) and `ui/input controlVariants({ size })`.
- Show each on `/[locale]/ds` (`src/components/ds-showcase/*`, one `<Section id figma code>` each).
- Copy that starts with a Latin word inside Arabic («‏PDF أو JPG…», «‏صورة مربعة PNG…») starts with U+200F (RLM)
  in Figma; keep the RLM in the AR message value.

### #1 File Upload (DS 132:503) + File Row (DS 132:504)

**Figma**
- *File Upload*, axes `Style=Dropzone|Button × State=Default|Drag over|Error × Size=md|xl`.
  - Dropzone md (400 w): card bg, **1.5 px dashed `input` border**, radius-lg 10, p-24, gap-12, centred column:
    type tile 40 round `primary-soft` + `document-upload` 20 (primary) · title AR/Label 16 «اسحب الملف هنا أو اختر من جهازك» ·
    hint Caption 12 muted «‏PDF أو JPG أو PNG · حتى 5 ميجا» · Outline **sm** button «اختر ملف» + `document-upload` 16.
    xl: 342 w, the button is xl/lg (44–48).
  - Drag over: primary dashed border on `primary-soft`, title «افلت الملف هنا» (no button).
  - Error: destructive border; the hint line is replaced by the reason (destructive): wrong type
    «نوع الملف ما ينفع، ارفع PDF أو JPG أو PNG», too big «الملف أكبر من 5 ميجا».
  - Button style (compact; phones default): Outline **default 36** «أرفق ملف» + `document-upload`, hint caption under it
    at the start, gap 8. Error = destructive hint.
  - Description: "The button opens a visually hidden file input (keyboard Enter/Space); after a pick, a File Row
    replaces the trigger. Code: FileUpload (replaces portal/file-pick-button)."
- *File Row*, `State=Uploading|Uploaded|Error × Size=md|xl`: card bg, 1 px border, radius-lg, px-12 py-8, gap-12,
  min-h 44 (xl 56, 44 px buttons). Start → end: type tile 32 (radius-md, primary-soft, `document-text` 18) · info
  column (file name EN/Label sm 14, LTR, one line, truncates; then size or progress) · actions.
  - Uploading: DS Progress (8 px, fills from start) + «نرفع الملف… 60%» Caption + Outline icon 36 cancel `nabdi-x`
    (aria «وقّف الرفع»).
  - Uploaded: size caption + Outline icon trash (aria «شيل الملف»). In the change-bank frame the row reads
    «خطاب البنك (PDF) · 240 ك.ب» (name + size in Arabic units).
  - Error: destructive border + «ما انرفع الملف، جرّب مرة ثانية» + retry (`refresh`) + remove.
- EN: Drag a file here or choose one from your device · Drop the file here · Choose file · Attach file ·
  PDF, JPG or PNG · up to 5 MB · This file type isn’t supported. Upload a PDF, JPG or PNG · Uploading… 60% ·
  Upload failed. Try again. (EN «File too big» line is not in the log: **NEW**, builder copy «This file is over 5 MB».)

**Code today**
- `src/components/portal/file-pick-button.jsx`: `useFilePick({ accept, onPick })` (hidden input) +
  `FilePickButton({ label, accept, value, onChange, removeLabel, icon, invalid, disabled })` = Outline button → row
  (IconTile 32 + name + size "240 KB" + Outline icon trash). No drag & drop, no progress, no error state (errors are
  shown by the caller as FieldError / toast). Upload is metadata only.
- Call sites:
  1. `settings/bank/change-bank-dialog.jsx:216` (bank letter; errors via `err('letter')`, hint `letterHint`).
  2. `help/support-provider.jsx:179` (Support dialog «أرفق صورة»).
  3. `settings/facility/facility-view.jsx:305` (logo «غيّر الشعار», icon export) and `useFilePick` at :151 (photos).
- msg: `common.remove` «شيل الملف» / "Remove file" (exists); `settings.errors.fileType` «نوع الملف ما ينفع»,
  `settings.errors.fileTooBig` «الملف أكبر من المسموح» (exist, shorter than Figma).

**Changes**
- NEW `src/components/nabdi/file-upload.jsx` exporting:
  - `FileUpload({ variant: 'dropzone' | 'button' = 'dropzone', size: 'md' | 'xl' = 'md', accept, maxBytes = 5 MB,
    types = ['application/pdf','image/jpeg','image/png'], value, onChange(fileMeta|null), error: null | 'type' | 'size' | string,
    disabled, label?, hint?, id, 'aria-describedby' })`: validates type/size itself (sets the Error state with the
    Figma reason), drag & drop (`dragenter/over/leave/drop`, `data-state="drag"`), keeps `useFilePick` as its internal
    hook (export it too, facility photos still use it through PhotoTile Add). When `value` is set it renders `FileRow`.
  - `FileRow({ file: { name, size, type }, state: 'uploading' | 'uploaded' | 'error' = 'uploaded', progress, size: 'md'|'xl',
    onRemove, onCancel, onRetry })`. Size formatting localised (AR «240 ك.ب» / «1.2 ميجا», EN "240 KB").
    Uploads stay mocked (§9): `uploading` is shown only if a caller simulates progress; default straight to `uploaded`.
  - `portal/file-pick-button.jsx` becomes a thin re-export (`export { FileUpload as FilePickButton, useFilePick }`) or is
    deleted after the swaps. **Recommend delete** after swapping the 3 call sites (prevents drift).
- Swaps:
  - change-bank dialog → `<FileUpload variant="dropzone" size={isPhone ? 'xl' : 'md'}>` (Figma 2049:29310 shows the
    picked state as a File Row inside the dialog).
  - support dialog → `variant="button"` («أرفق ملف», per DS "Button = compact"). **Doubt**: the support frame
    C 2029:8528 was drawn with «أرفق صورة»; DS copy says «أرفق ملف». Keep «أرفق صورة» label via `label` prop (image only
    accepted there) unless the lead says otherwise.
  - facility logo → LogoTile (#2), not FileUpload.
- msg NEW (put in `common.json` under `upload.*`, both locales): `upload.dropTitle`, `upload.dropOver`, `upload.pick`
  «اختر ملف», `upload.attach` «أرفق ملف», `upload.hint` «‏PDF أو JPG أو PNG · حتى 5 ميجا», `upload.errType`,
  `upload.errSize`, `upload.uploading` «نرفع الملف… {pct}%», `upload.failed`, `upload.cancel` «وقّف الرفع»,
  `upload.retry`, `upload.sizeKb` / `upload.sizeMb`.

**Doubts**: none blocking. Figma error copy («الملف أكبر من 5 ميجا») replaces `settings.errors.fileTooBig` for the 5 MB
uploads; logo/photos keep their own 2 MB / 5 MB limits (`IMAGE_MAX_BYTES`).

### #2 Photo Tile (DS 134:764) + Logo Tile (DS 134:765)

**Figma**
- *Photo Tile* `Type=Photo|Add × State=Default|Hover|Focus` (80×80, radius-lg):
  - Photo: image `object-cover` (placeholder = muted + `gallery` 24). Hover/Focus: scrim `foreground` 35% + round Outline
    icon button 32 `more` at the **top end** (aria «خيارات الصورة») → menu «شيل الصورة» / «خلّها الصورة الرئيسية».
  - Add: card bg, 1.5 px dashed `input`, centred `gallery-add` 20 + «أضف صورة» Label xs 12 **primary**. Opens the
    file picker (JPG/PNG ≤ 5 MB).
  - Strip: gap 12, max 8 photos; 1440 one row; **768 wraps 6 per row; 390 4 per row (tile 72)**.
- *Logo Tile* `Size=72|64 × State=Filled|Empty`: row gap-16: logo box (72 desktop / 64 at ≤768; radius-xl 14, 1 px
  border, logo object-contain; placeholder primary-soft + `hospital` 32) then info column gap-8: «شعار المنشأة» Label 16 ·
  hint «‏صورة مربعة PNG أو SVG · حتى 2 ميجا» Caption muted · actions Outline sm «غيّر الشعار» (`edit-2`) + «شيل الشعار»
  (`trash`); at ≤768 buttons are lg 44. Empty: dashed box with `gallery-add` 22 + one Outline sm «ارفع الشعار»
  (`document-upload`). Removing asks for confirmation; the sidebar then shows the hospital initials.
- EN: Add photo · Facility logo · Square PNG or SVG · up to 2 MB · Change logo · Remove logo · Upload logo.

**Code today** (`settings/facility/facility-view.jsx`)
- Local `LogoTile({ letter, size })` (letter tile, line ~50–66) + info column (`tf('logo.label')`, `tf('logo.help')`,
  filename) + `FilePickButton` «غيّر الشعار» with icon `export` (:291–315). No remove, no empty state.
- Photos (:316–331): grid `grid-cols-3 md:grid-cols-5`, Add = local dashed button (`add` icon, `border-border`), photo =
  muted div with `gallery` 20. No hover ⋯, no remove, no "main photo".
- Actions: `POST settings/logo { file | null }` (null = remove, exists), `POST settings/photo { file } | { remove: index }`
  (exists). No "set main photo" action.
- msg: `settings.facility.logo.title` «الشعار والصور», `logo.label` «شعار المستشفى» (**DIFF** → «شعار المنشأة»),
  `logo.help` «صورة مربعة PNG أو SVG، أقل من 2 ميجا. تطلع في ملفكم…» (**DIFF** → «‏صورة مربعة PNG أو SVG · حتى 2 ميجا»),
  `logo.change` «غيّر الشعار» ✓, `settings.facility.photos.add` ✓ (org.json).

**Changes**
- NEW `src/components/nabdi/photo-tile.jsx`: `PhotoTile({ type: 'photo' | 'add', src?, alt, size: 80 | 72 = 80, menu?: [{ key,
  label, icon, onSelect, disabled }], onAdd, disabled, menuLabel })` (hover/focus-within shows the ⋯; ⋯ uses DS
  DropdownMenu). Plus `PhotoStrip` helper (flex-wrap gap-3; `max-md` 6 per row, `max-sm` 4 per row with tile 72) — or
  leave the grid to the caller.
- NEW `src/components/nabdi/logo-tile.jsx`: `LogoTile({ size: 72 | 64, src?, fallback (letter), title, hint, onChange,
  onRemove, onUpload, disabled, pending })` (filled/empty from `src`/logo presence; responsive size = 72 ≥ 768 else 64,
  buttons `size={isTablet ? 'lg' : 'sm'}`).
- Icons: add `gallery-add` (`GalleryAdd`) to `components/icons.jsx` (iconsax-reactjs exports it).
- `facility-view.jsx`: replace the local LogoTile + FilePickButton block with `<LogoTile>`; remove → AlertDialog
  confirm → `settings/logo { file: null }`; replace the photo grid with PhotoTiles (menu «شيل الصورة» → `settings/photo
  { remove: i }`; «خلّها الصورة الرئيسية» → **new** action `settings/photo { main: i }` (moves the photo to index 0) or
  disabled — see doubt).
- msg NEW (settings/org.json `facility.logo.*`): `title` «شعار المنشأة», `hint` (2 MB copy), `remove` «شيل الشعار»,
  `upload` «ارفع الشعار», `removeConfirm.*` (builder copy), `photos.menu` «خيارات الصورة», `photos.remove` «شيل الصورة»,
  `photos.main` «خلّها الصورة الرئيسية».

**Doubts**
- "Make main photo" has no backend (photo route supports add/remove only). Options: add `{ main: i }` to
  `app/api/actions/settings/photo/route.js` (+ `lib/server/settings-actions.js`), or ship the menu with only «شيل الصورة».
  **Lead decision** (recommend the small action; the Nabdi profile preview uses photo[0]).
- Remove-logo confirmation dialog copy is not drawn (builder copy, report it).

### #3 Two-option toggle = Tabs Segmented (example DS 134:900, EN 135:1758)

**Figma**: no new component. Label «الإشعارات تنطبق على» / "Notifications apply to" (Label 16) above a **Tabs
Segmented** (glass track, p-3, gap-4, radius-lg; segments h-29 px-12; active = white glass + Shadow/sm + primary label;
first tab «لي» at the start (right in AR), then «للمنشأة كلها»). Disabled option: that trigger `State=Disabled`
(50%, muted label) + Tooltip «هذي لمدير النظام بس» / "Only the system admin can change this"; the trigger is
`aria-disabled` but **still focusable** so the tooltip opens on focus. Notification settings frame C 2025:4511.

**Code today**: `settings/prefs/prefs-view.jsx` `ScopeToggle({ scope, show })` (:25–65): two sm Buttons (Secondary /
Outline, `aria-pressed`) in `role=group`, `?scope=facility` via router.replace; disabled option wrapped in
`ReadOnlyTip` with the button `tabIndex=-1 aria-hidden`. msg `settings.prefs.scope.label|mine|facility`
(`mine` = «إشعاراتي» / "Mine" — **DIFF**: Figma «لي» / "Me"; `facility` «للمنشأة كلها» / "Whole facility" ✓), tooltip msg
`settings.readOnlyTip`-style «هذي لمدير النظام بس» (exists in `settings.json`).

**Changes**
- `prefs-view.jsx` only: replace the two Buttons with `ui/tabs` `<Tabs value={scope} onValueChange={go}><TabsList
  aria-label=…><TabsTrigger value="mine">…<TabsTrigger value="facility" aria-disabled …>` wrapped in `SimpleTooltip`
  for the disabled one. Keep `data-tour="prefs-scope"` on the TabsList. Check `ui/tabs.jsx` TabsTrigger supports an
  `aria-disabled` + still-focusable state (Radix `disabled` removes focus → implement as `aria-disabled` +
  `onClick/onKeyDown` guard, or add a `disabledReason` prop to TabsTrigger in `ui/tabs.jsx` (lead, shared)).
- Add the label «الإشعارات تنطبق على» above the toggle if the frame shows it (C 2025:4511 head: check during build;
  DS example shows it). msg NEW `settings.prefs.scope.title` «الإشعارات تنطبق على» / "Notifications apply to".
- msg: `scope.mine` must read «لي» / "Me" (EN example 135:1758 «Me / Whole facility»).

**Doubts**: whether the page head shows the label (DS example does; C 2025:4511 put the toggle in the section-head action
slot). Builder checks the frame; Figma wins.

### #4 Copy Field (DS 133:597)

**Figma** `State=Default|Copied × Size=default|xl`: muted box, radius-md, min-h 36 (xl 48), pe-4 ps-12 py-4 (AR: copy
button at the **start = right**, value fills, LTR, one line, truncates, EN/Body sm Inter 14). Button = Outline sm «انسخ»
with `copy` 16 (xl: lg 44). Copied: icon → `tick-circle` (success), label «انتسخ» for ~2 s, then back; plus the existing
toast «انتسخ الرابط». EN: Copy / Copied, button at the left (start).

**Code today**: `settings/channels/channels-view.jsx` `CopyLink({ url })` (:38–60): muted div + Outline sm (copy icon,
`t('channels.online.copy')`) + URL; `notify` success / `toasts.copyFailed`. `data-tour="channel-copy"` on the button.

**Changes**
- NEW `src/components/nabdi/copy-field.jsx`: `CopyField({ value, size: 'default' | 'xl', copyLabel, copiedLabel,
  onCopied?, onError?, 'aria-label', buttonProps (data-tour) })` — `navigator.clipboard.writeText`, internal `copied`
  state reset after 2000 ms, `aria-live="polite"` on the label.
- `channels-view.jsx`: `CopyLink` → `<CopyField value={card.embed} onCopied={() => notify.success(...)} buttonProps={{
  'data-tour': 'channel-copy' }} />`.
- msg: `settings.channels.online.copy` «انسخ» (exists); NEW `settings.channels.online.copied` «انتسخ» / "Copied"
  (or `common.copied`).

**Doubts**: none.

### #5 Rating Stars (DS 134:766)

**Figma** `Size=12|16|20 × Value=5|4.6|3`, bool `Show value`: 5 **filled** stars (gap 2), filled = `warning` (amber),
empty = `muted-foreground` 30%; the partial star fills proportionally **from the start side** (right in AR); value
label (EN/Label sm Inter 14, Latin digits, one decimal) at the start, gap 4. Sizes: 12 lists, 16 cards, 20 summary.
aria-label «4.6 من 5» / "4.6 out of 5". Display only.

**Code today**
- `components/portal/reviews/shared/rating-stars.jsx` `RatingStars({ value, size=16, label })`: rounds the value to
  an integer, **outline** `star-1` icons, empty = `muted-foreground/40`. Re-exported by `reviews/shared/index.js`.
  Call sites: `reviews/list/review-card.jsx:163` (size 14), `reviews/list/overlays.jsx:157` (14),
  `dashboard/reviews-card.jsx:38` (avg, label) and `:46` (14).
- Other star rows not using it: `portal/rating-breakdown.jsx` `StarRow` (5 outline amber, Reviews summary 2012:54),
  `settings/facility/facility-view.jsx` local `Stars` (14, rounded), `portal/rating.jsx` `Rating` (single star + value;
  keep — it is "Rating", not "Rating Stars").

**Changes**
- NEW `src/components/nabdi/rating-stars.jsx`: `RatingStars({ value, size: 12 | 16 | 20 = 16, showValue = false, label,
  className })`. Star glyph: iconsax `Star1` with `variant="Bold"` for filled; partial star = empty star + a clipped
  filled star (`overflow-hidden` wrapper, `width: frac*100%`, anchored with `start-0` so it fills from the start side in
  RTL). Value label `<bdi dir="ltr">4.6</bdi>` at the start.
- `reviews/shared/rating-stars.jsx` → re-export the DS one (keeps the 4 call sites untouched). Sizes 14 → **12**
  (lists) per DS sizes: change the 3 `size={14}` call sites (review-card, overlays, reviews-card :46) → 12.
- `rating-breakdown.jsx` StarRow → `<RatingStars value={average} size={20} />` (summary). `facility-view.jsx` Stars →
  `<RatingStars value size={12} />`.

**Doubts**: DS draws **filled** stars; the approved Reviews summary 2012:54 (code comment «amber outlines (as drawn)»)
drew outlines. Figma DS wins for the shared component; report the visual change on Reviews/Dashboard.

### #6 Icon/unlock (DS 131:129) + Icon/gallery-add (DS 131:141)

**Code today**: `settings/users/users-view.jsx:58` row menu «رجّع الدخول» (`tm('restoreAccess')`) uses icon `refresh`.
`components/icons.jsx` has no `unlock` / `gallery-add`.

**Changes**
- `components/icons.jsx`: import `Unlock`, `GalleryAdd` from `iconsax-reactjs` (both exported), map `'unlock'`,
  `'gallery-add'`. Not directional.
- `users-view.jsx:58` icon `'refresh'` → `'unlock'`. Check `user-overlays.jsx` for any restore button icon (none found
  with `refresh`).
- msg: **DIFF** brief/Figma says «رجّع الوصول»; code `settings.users.menu.restoreAccess` = «رجّع الدخول». Figma wins →
  change the AR value (EN: check the Figma EN menu; keep "Restore access").

### #7 Multi-select (DS 133:598) + Multi-select Content (DS 133:599)

**Figma**
- Trigger `State=Placeholder|One|Many|Overflow|Open|Disabled|Invalid × Size=default|xl` (default 36, w = field;
  xl 48): Select look (card bg, `input` border, radius-md, Shadow/xs, px-12, gap-8). Value = labels joined « · »; when
  they don't fit: first two + Badge Secondary Soft «+n» (at the end of the text, before the chevron). Placeholder «اختر
  الفروع». Open: ring + `arrow-up-2`. Disabled 50%. Invalid: destructive border + FieldError.
- Content default = popover (w = trigger, p-4, radius-md, Shadow/md): search row h-36 («دوّر على فرع» + `search-normal-1`)
  · separator · checkbox rows h-32 (px-8, radius-sm; hover accent) · footer «2 مختارة» Caption (start) + Outline sm
  «امسح الاختيار» (end). Empty: «ما لقينا فرع بهالاسم». **Desktop applies each tick at once.**
- Content xl = **Bottom Sheet** (390): grabber, title «اختر الفروع» (Title 18), search 48, rows 48 with separators,
  checkbox 20, footer stacked xl buttons: primary «اعتمد (2)» then Outline «امسح الاختيار». **The sheet applies on
  «اعتمد».**
- EN: Choose branches · Search branches · No branch matches that name · 2 selected · Clear selection · Apply (2).

**Code today**
- `components/portal/multi-select.jsx` `MultiSelect({ id, options[{value,label}], value[], onChange, labels: {
  placeholder, search, empty }, invalid, disabled, 'aria-labelledby' })`: Select-styled trigger with joined labels
  (truncates, no «+n»), Popover + Command (search only when > 5 options), Checkbox rows, no footer, no bottom sheet.
  Alias `BranchesMultiSelect`.
- Re-exports: `services/shared/branches-multi-select.jsx`, `home-care/shared/index.js:11`.
- Call sites: `services/overlays.jsx:310` (Add service «الفروع»), `home-care/practitioners/overlays.jsx:656`
  (practitioner «المناطق»), `settings/clinics/clinic-sheet.jsx:144` (Clinic sheet).
- msg: `services.*` «اختر الفروع», «دوّر على فرع» exist (catalog.json); empty/count/clear/apply NEW.

**Changes**
- NEW `src/components/nabdi/multi-select.jsx`: `MultiSelect({ id, options, value, onChange, labels: { placeholder,
  search, empty, title, selected(n), clear, apply(n) }, size: 'default' | 'xl' (auto: xl below 768 via the same
  breakpoint hook ResponsiveSelect uses), invalid, disabled, 'aria-labelledby', searchable = true })`.
  - Trigger measures overflow (ResizeObserver) → first two labels + Badge «+n».
  - ≥ 768: Popover + Command (search always shown per Figma), footer count + clear; ticks apply immediately.
  - < 768: `ui/drawer` (vaul) Bottom Sheet with a local draft; «اعتمد (n)» commits, «امسح الاختيار» clears the draft.
- `portal/multi-select.jsx` → re-export the DS component (`export { MultiSelect, MultiSelect as BranchesMultiSelect }`)
  so **no call site has to change**. Callers pass the new labels (they are optional with common defaults: put
  defaults in `common.multiSelect.*`).
- msg NEW `common.multiSelect.{ selected «{n} مختارة», clear «امسح الاختيار», apply «اعتمد ({n})», empty }` + per-use
  `labels.empty` «ما لقينا فرع بهالاسم» (services), and areas/clinics variants (builder copy for «منطقة» / «عيادة»:
  report).

**Doubts**: the practitioner «المناطق» and clinic-sheet uses need their own placeholder / search / empty strings (Figma
drew branches only). Builder copy, listed.

### #8 Date Field `Display=Short|Long` (DS 10:174)

**Figma**: new axis `Display=Short|Long` (Long symbols 133:603… RTL, 135:865… LTR). Long = weekday + day + month name
+ year + calendar suffix: «الأربعاء 15 جمادى الآخرة 1448 هـ» / "Wednesday 15 Jumada II 1448 AH"; Gregorian
"Thursday 26 November 2026" (AR Gregorian long: «الخميس 26 نوفمبر 2026 م»). Width 280 (xl 320); "the value never
truncates the year". Still opens the shared Date Picker. Description: Long "where the date is read more than typed
(schedule, leave, booking detail)".

**Code today**: `components/nabdi/date-field.jsx` already has `display = 'numeric' | 'long'`, but long = no weekday, no
suffix («1 جمادى الآخرة 1448»). Nobody passes `display`. DateField call sites: `schedule/shared/date-range-field.jsx`
(:23, :27; used by `schedule/hours/special-hours-dialog.jsx`, `schedule/leave/add-holiday-dialog.jsx`,
`schedule/leave/add-leave-dialog.jsx`), `schedule/staff/shift-sheet.jsx:154`, `finance/top/statement-dialog.jsx` (×2),
`home-care/plans/overlays.jsx` (×2).

**Changes**
- `date-field.jsx`: rename values to `display: 'short' | 'long'` (keep `'numeric'` as an alias of `'short'`); long =
  `formatHijri(iso, locale, { weekday: true })` + « هـ» / " AH" (Gregorian: `weekdayName` + `formatGregorian(…, { month:
  'long' })` + AR « م»); add `min-w-[280px]` (xl 320) when long, `truncate` must not cut the year (allow wrap? Figma:
  width grows instead).
- Swap to `display="long"`: `date-range-field.jsx` (both fields → leave, holidays, special hours), `shift-sheet.jsx`
  (then drop the caption `hijriDayLabel` under it, it duplicates the long value — check the frame). Keep short in
  finance/statement-dialog and home-care plans (forms).

**Doubts**: **DIFF** brief example «الثلاثاء 6 رجب 1448» has no « هـ»; the DS Long symbol shows « هـ». Figma DS wins
(suffix on). Check the schedule frames B 2003:2 during build (they were drawn before the axis existed).

---

## Wave 2 · portal patterns (#9–#11)

### #9 ⋯ «More actions» at 768

**Figma**
- A Bookings list 768 AR 18:6784: round **Outline** icon button 36 `more` («More actions» / «المزيد») at index 0 of Page
  actions, i.e. **next to the round primary, on its start-side… visually**: AR `[⋯][+]` with the primary rightmost; EN
  `[⋯][+]` with the primary last. Menu 72:22005 = DS DropdownMenu with «تصدير» (`export`) → toast 72:21996
  «جهّزنا ملف الحجوزات» / «بدأ تحميل ملف Excel بالحجوزات اللي في القائمة الحين.» (EN 78:22849 "Bookings file is ready"
  / "Your Excel file of the bookings in this list is downloading."). Desktop «تصدير» (18:5745 / EN 64:22517) fires the
  same toast.
- C Settlement detail 768 (2007:3697 → menu 2039:10239 «عندي ملاحظة» → Issue dialog). B Care plan detail 768
  (2028:4166 → menu 2044:10616 «وقّف الخطة» → Pause alert). "A page with only a primary shows ⋯ on its detail pages
  when the detail has secondary actions."
- Rule: menu = the actions hidden at < 1024 (secondary, export), in reading order export → secondary (desktop order).

**Code today**
- `components/portal/page-top.jsx` `PageActions({ actions: { export, secondary, primary }, collapse = true, tour })`:
  below `lg` shows only `CompactPrimary` (round); export/secondary vanish. No ⋯.
- Ad-hoc ⋯ already exist (5 places, each with its own ResponsiveMenu, aria «إجراءات ثانية» / "More actions"):
  `finance/settlements/detail-top.jsx:70` (carries `data-tour="page-secondary"`), `finance/invoices/detail-view.jsx:50`,
  `home-care/dispatch/home-care-top.jsx:63` (Visits export), `home-care/plans/plans-top.jsx:~100` (plan detail),
  `home-care/visit/detail-view.jsx:95`.
- **Bookings export is a stub**: `BOOKINGS_TABS.export` (`pages/routes.js:131,136`) has no href → `useResolveAction`
  gives `notify.info(common.comingSoon)` (`route-top.jsx:47`). There is no bookings export route
  (`app/api/actions/*/export` exists only for home-care, services log, finance).

**Every module page top and what goes into the ⋯ at 768** (source `pages/routes.js` + the module tops):

| Route | Top component | export | secondary | primary (round) | ⋯ items at 768 |
|---|---|---|---|---|---|
| `/bookings` · `/calendar` · `/list` · `/check-ins` | RouteTop | تصدير (stub → wire) | — | حجز جديد | تصدير |
| `/bookings/new` | RouteTop | — | — | — | none |
| `/bookings/:id` | `bookings/detail/detail-view.jsx` (ActionsRow) | — | غيّر الموعد (calendar) | سجّل الحضور | غيّر الموعد (+ «ألغِ الحجز» if the page has it in its own menu; check) |
| `/bookings/cases/:id` | `bookings/case/case-view.jsx` (TabsRow) | — | احفظ مسودة | أرسل الخطة | احفظ مسودة (paid case: no actions row, #13) |
| `/bookings/cases/:id/pay` | `pay-view.jsx` | — | — | — | none |
| `/` Dashboard | `pages/dashboard/dashboard-top.jsx` GreetingRow (`tour="greeting"`) | — | ACTIONS.secondary (حجز جديد) | سجّل حضور | secondary (coordinator: no actions, #18) |
| `/schedule` (working days) | `schedule/hours/schedule-top.jsx` | — | — | احفظ التغييرات | none |
| `/schedule/staff` | schedule-top | — | انسخ الأسبوع الماضي | أضف مناوبة | انسخ الأسبوع الماضي |
| `/schedule/rules` | schedule-top | — | — | احفظ القواعد | none |
| `/schedule/leave` | schedule-top | — | أضف عطلة | أضف إجازة | أضف عطلة |
| `/schedule/staff/:id` | `schedule/states/schedule-top.jsx` | — | أضف إجازة | عدّل المناوبات | أضف إجازة |
| `/services` (mine) | `services/services-top.jsx` | صدّر القائمة | — | أضف خدمة | صدّر القائمة |
| `/services/pending` | services-top | — | — | أضف خدمة | none |
| `/services/log` | services-top | صدّر السجل | — | أضف خدمة | صدّر السجل |
| `/services/:id` | services-top | — | أخفِ/اعرض الخدمة | عدّل الخدمة | أخفِ/اعرض |
| `/home-care` (dispatch) | `home-care/dispatch/home-care-top.jsx` | — | — | وزّع تلقائي | none |
| `/home-care/visits` | home-care-top (own ⋯) | تصدير | — | وزّع تلقائي | تصدير (exists → move to PageActions) |
| `/home-care/plans` | `home-care/plans/plans-top.jsx` | — | — | خطة جديدة | none |
| `/home-care/practitioners` | `practitioners-view.jsx` TabsRow | — | — | أضف ممارس | none |
| `/home-care/visits/:id` | `home-care/visit/detail-view.jsx` (own ⋯) | — | ألغِ الزيارة | غيّر الممارس | ألغِ الزيارة (exists) |
| `/home-care/plans/:id` | plans-top detail (own ⋯) | — | وقّف / رجّع الخطة | عدّل الخطة | وقّف الخطة (exists; Figma B 2028:4166) |
| `/finance` + 3 tabs | `finance/top/finance-top.jsx` | — | — | حمّل كشف | none |
| `/finance/settlements/:id` | `finance/settlements/detail-top.jsx` (own ⋯) | — | عندي ملاحظة | حمّل PDF | عندي ملاحظة (exists; Figma C 2007:3697) |
| `/finance/invoices/:id` | `finance/invoices/detail-view.jsx` (own ⋯) | — | استرد | أرسل للمريض | استرد (exists) |
| `/reviews` | RouteTop | — | — | — | none |
| `/settings/*` | Section head `pages/settings/settings-section-page.jsx:24`, `settings/facility/section-head.jsx:42` (`collapse={false}`) | — | per section (e.g. Users: الصلاحيات) | per section (ادعُ مستخدم…) | none (collapse=false keeps the full row; Figma 768 Settings frames keep both buttons — keep) |
| `/notifications` | `notifications/notifications-view.jsx` | — | إعدادات الإشعارات | علّم الكل مقروء | إعدادات الإشعارات |
| `/help` | `help/help-view.jsx` | — | جولة سريعة | كلّم الدعم | جولة سريعة |

**Changes**
- `page-top.jsx` (lead): `PageActions` gets the ⋯ built in. When `collapse` and the primary exists and (export ||
  secondary || `more` items): render below lg `[MoreMenu][CompactPrimary]` through `primaryRightmost` (AR ⋯ left of the
  primary; EN ⋯ before the primary). `MoreMenu` = `ResponsiveMenu` + Outline round icon 36 `more`, `aria-label` =
  `common.more` («المزيد» / "More actions"), Tooltip same text, `data-tour="page-more"`. Items: export (icon `export`),
  secondary (its icon), plus optional `actions.more: [{ key, label, icon, onSelect, disabled, disabledReason, variant }]`
  for pages that have extra items (visit cancel destructive, booking cancel). Disabled reason → `MenuReason` pattern
  (copy from `home-care/visit/detail-view.jsx`).
  - Without a primary (export/secondary only) keep today's behaviour (full buttons).
  - GreetingRow passes through (same component).
- Then **delete the 5 ad-hoc ⋯** and pass their items via `actions` / `actions.more` (owners: B for finance, C for
  home-care). `primaryRightmost([more, <PageActions/>])` wrappers go away.
- Bookings export (Agent A): new GET route `src/app/api/actions/bookings/export/route.js` (CSV like
  `home-care/export/route.js`, `lib/csv.js`; Excel = CSV with BOM, as Visits do), list filters from the query; client
  uses `downloadHref()` (`lib/client/download`, GITHUB_PAGES rule) + toast `bookings.toasts.exported.{title,body}`
  **NEW** «جهّزنا ملف الحجوزات» / «بدأ تحميل ملف Excel بالحجوزات اللي في القائمة الحين.». Wire in a small
  `BookingsTop` or in `useWiredActions` (route-top.jsx) for `route.module === 'bookings'` (route-top is lead-owned →
  do it in the shared step, or give A a `bookings/bookings-top.jsx`).
- msg NEW `common.more` «المزيد» / "More actions". Existing per-module `*.top.more` «إجراءات ثانية» become unused →
  delete after the swap (or repoint). **DIFF**: Figma aria «المزيد» vs code «إجراءات ثانية».
- Tours: anchors `page-secondary` / `page-export` are hidden at 768. Change `tours/tour-engine.js` (`placeFor` /
  anchor lookup): when the anchor id `page-secondary|page-export|greeting-secondary` has no visible match, try
  `page-more` before falling back to centre. The 3 steps: bookings tour S3 `page-secondary` (route `/bookings/:booking`),
  finance S5 `page-secondary` (`/finance/settlements/:week`), plans S5 `page-secondary` (`src/lib/domain/tours.js:37,
  87, 93`); others (staff S5, leave S5, users S3) also benefit.

**Doubts**
- Booking detail: does it also hide a «ألغِ الحجز» at 768? Read `detail-view.jsx` actions during build; put every
  hidden action in the ⋯.
- Bookings export format: brief says Excel; other exports in the portal are CSV for Excel. Keep CSV-for-Excel.

### #10 Module closing down

**Figma**
- A Shell (75:5990): sidebar Home care item: **count hidden**, Badge **Warning Soft** «مقفلة» / "Closing" in the count
  slot (end), Tooltip «الرعاية المنزلية مقفلة بهالفرع، الزيارات المفتوحة بس تكمل» / "Home care is closed at this
  branch. Open visits will still finish." Rail (75:6265): small amber dot on the icon + same tooltip. Tablet 768 (75:6560)
  = rail.
- B Home care (2046:10624): Warning Alert right **after the Tabs row** (full width, icon `danger`/warning, title +
  body): title «الرعاية المنزلية مقفلة بفرع العزيزية», body «فيه 4 زيارات مفتوحة تكمل لين تخلص، وما تقدر تضيف زيارات
  أو خطط جديدة. ترجّعها من بيانات المنشأة › الفروع.» EN "Home care is closed at Al Aziziyah branch" / "4 open visits will
  carry on until they’re done. You can’t add new visits or plans. Turn it back on in Settings › Branches." Care plans:
  «خطة جديدة» disabled + tooltip. 768 Care plans (2046:10880) same alert.
  **DIFF / note**: on Dispatch 1440 (2046:11104) «وزّع تلقائي» and the rows' «عيّنها» are drawn **enabled**.
- C Branch sheet state (2041:16566 / EN 2045:17398): edit-branch sheet with Home care **unticked** and a Warning Alert
  title «فيه 4 زيارات مفتوحة بهالفرع، تكمل لين تخلص.» + body «الوحدة تبقى ظاهرة للفريق لين آخر زيارة، وما ينحجز عليها
  جديد.»; EN title «Edit Al Aziziyah branch» / desc «Changes apply to the branch right away», alert "This branch has 4 open
  visits. They’ll carry on until they’re done." / "Your team still sees Home care until the last visit, but nothing new
  can be booked on it."; footer Cancel · Save changes.
- Plural (AR): 1 «زيارة وحدة», 2 «زيارتين», 3–10 «زيارات», 11+ «زيارة».

**Code today**
- Session: `lib/server/session.js:55–72` computes per-branch `closingModules` and the scope's `closingModules` +
  `closingBranchIds`; `pages/module-gate.jsx` puts `closingModules` in PageContext; `useModuleClosing('home-care')`
  (plans-view) and route-top `spec.create` disable create buttons with `homeCare.closingTip` (exists).
- Sidebar / rail (`portal-sidebar.jsx`, `portal-rail.jsx`, `nav-config.js`) know nothing about closing (count shows).
- Home-care pages: no alert. Dispatch **disables assign** on closing rows (`dispatch/dispatch-view.jsx:73`), practitioners
  overlays `reasons.assign === 'closing'`.
- Branch sheet `settings/branches/branch-sheet.jsx:107` shows Alert (title only) with `settings.branches.sheet.openVisits`
  (ICU plural, exists in org.json:135: one «زيارة وحدة» two «زيارتين» few «# زيارات» other «# زيارة») — no body line.

**Changes**
- Shell (C): the app-shell passes `closingModules` (already in the session) down to `PortalSidebar` / `PortalRail`
  (check `app-shell/app-shell.jsx` props); `nav-config.js` item gets `closing: closingModules.includes(item.module)`;
  sidebar: `closing` → hide count, show `<Badge variant="warning" tone="soft">{t('nav.closing')}</Badge>` + SimpleTooltip
  `homeCare.closingTip`; rail: amber dot (`bg-warning size-2 rounded-full`, ring-card) at the icon's top end + tooltip.
- Home care (C): NEW shared `home-care/shared/closing-alert.jsx` (Alert warning, AlertTitle + AlertDescription) rendered
  after the tabs row in `home-care-top.jsx` and `plans-top.jsx` (and practitioners-view, visits) when closing; needs
  branch name + open count → expose `closingBranches: [{ id, name, openVisits }]` from the session/page context
  (lead: extend `module-gate` context with counts; `closingModulesOf` already loads visits/plans).
- Branch sheet (B, settings owner): add the body line (AlertDescription) under the existing plural title.
- msg NEW: `shell.nav.closing` «مقفلة» / "Closing"; `homeCare.closing.title` «الرعاية المنزلية مقفلة بفرع {branch}» /
  "Home care is closed at {branch} branch"; `homeCare.closing.body` (ICU plural on `count`, AR rule above) / EN;
  `settings.branches.sheet.openVisitsBody` «الوحدة تبقى ظاهرة للفريق لين آخر زيارة، وما ينحجز عليها جديد.» / EN.
  EN `homeCare.closingTip` should read "Home care is closed at this branch. Open visits will still finish." (check value).
  EN plural of `openVisits`: "This branch has {count} open visit(s). They’ll carry on until they’re done." (check).

**Doubts**
- **Lead decision**: Dispatch «وزّع تلقائي» / «عيّنها» enabled in Figma while code (Wave 6 review M3) disables assign for
  closing branches. Open visits still need a practitioner to finish, so Figma's enabled state is reasonable; only
  *creating* (new visit / new plan / add practitioner) should be disabled. Recommend: follow Figma (re-enable assign).
- With «كل الفروع» scope and only one branch closing, the session doesn't mark the module closing (requires *every*
  in-scope branch off). Sidebar badge then hidden — acceptable; alert lists the closing branch only when scoped to it.

### #11 Guided tours

**Figma** (C Help section 2042:16615)
- Anchored step (AR 2042:16618, popover 2042:17173): popover **320 wide**, under the target with an arrow, ring on the
  target (2 px primary + glow). Content top → bottom: role Badge(s) Secondary Soft at the start («مدير النظام») ·
  tour name Caption muted («ادعُ مستخدم وحدد صلاحياته») · step title Label 16 («ادعُ مستخدم») · body Body sm ·
  Progress (primary) · «خطوة 1 من 4» Caption · footer: AR `[سكّر الجولة][التالي]` primary rightmost (EN Close tour ·
  Next, primary last; EN popover right-aligned to the button 2046:17851).
- Centred step (2042:17229, popover 2042:17410): **30% from the top**, horizontally centred, footer
  `[سكّر الجولة][رجوع][خلصت]`.
- Sheet «كل الجولات (33)» (2042:17828, side sheet ~424): description «جولات قصيرة على الشاشة نفسها، كل وحدة تمشي معك
  خطوة بخطوة. تشوف هنا الجولات اللي تخص دورك بس.»; groups البوابة / الحجوزات / الإعدادات… (group title + separator);
  row = IconTile 40 `video` (primary-soft) · title Label · «3 دقايق · 6 خطوات» caption · role badges · Outline sm
  action at the end: new «ابدأ», in progress «كمّل», done «عيدها» + Badge Success Soft «خلصتها» next to the title.
- Toast 2042:18014: «خلصت الجولة» / «تقدر ترجع لها من المساعدة أي وقت.» (EN "Tour finished").
- Help Tours card foot (2027:6668 / 768 2027:7307): Outline **sm** «كل الجولات (33)», foot padding **12/20/20**; Help
  row cards equal height.

**Code today**: built in Wave 7 from DS parts and already close: `tours/tour-popover.jsx` (320, badges, name, title,
body, Progress «خطوة 2 من 5», footer via `primaryRightmost`, ring overlay, centred at "a third down the viewport"
`:70` CENTRE), `tours/tours-sheet.jsx` (TourRow shared with Help), `tours/tour-provider.jsx:99` done toast
`tours.finished.title|body` (exists), `help/help-view.jsx:175–185` card foot «كل الجولات ({n})» (`help.allTours`).

**Changes (C)**
- `tour-popover.jsx`: centred position 33% → **30%** (`CENTRE` top). Check the arrow on anchored steps (Figma draws a
  Popover arrow; add `PopoverArrow` if `ui/popover` has it) and the order of rows (badges first, then tour name, then
  title).
- `tours-sheet.jsx`: compare spacing; add the sheet description if missing (msg `help.toursSheet.description`; check
  `center.json` key `allTours`/`title`).
- `help-view.jsx`: card foot = Outline sm, padding 12/20/20, equal-height row (check).
- Tours anchored to the new ⋯ (see #9).

**Doubts**: none.

---

## Wave 3 · screens that existed only in code (#12–#19)

### #12 New booking steps 1, 2, 3, 5

**Figma** (A 5:2; AR S1 84:23731, S2 84:24338, S3 85:24342, S5 85:24816; 768 S1 86:24899, S5 86:25381; EN 92:25896…)
- 1440: Stepper card (Edges look, 5 markers: done = primary filled with check, current = ring + number, upcoming =
  outline number; connectors primary for done). Body 2 columns: main card (start) + «ملخص الحجز» side card (end, ~316).
- S1: title «مين المريض؟» (Title) with «مريض جديد» Outline sm (`user-add`) **disabled** at the end + Tooltip
  «ملف المريض الجديد ينفتح من نظام المستشفى، وبعدها تلقاه هنا.» · Input Group Search «دوّر بالاسم أو رقم الملف» (no
  Kbd) · Radio Cards **2 columns at 1440, 1 at 768**: avatar tile (user icon, primary-soft; selected = primary) · name ·
  «رقم الملف 208114 · 34 سنة». Footer: only «كمّل» (primary, chevron) at the end.
- S2 «وش الخدمة؟» Radio Cards «الباطنة · 30 دقيقة · ‎250 ر.س» (selected «مراجعة باطنة 250»).
- S3 «مين الطبيب؟» descriptions «غرفة 1 · أقرب وقت فاضي: الاثنين 5 رجب · 9:00 ص».
- S5 «راجع الحجز وأكّده»: muted summary box (label start / value end rows: المريض «عمر باوزير · رقم الملف 208114»,
  الخدمة «مراجعة باطنة · 30 دقيقة», الطبيب, الموعد «الاثنين 5 رجب · 4:30 م», السعر «250 ر.س», طريقة الحجز «حضوري») ·
  bordered «أرسل للمريض» block (title + «نرسل له تفاصيل الموعد أول ما تأكّد الحجز.» + Choice Rows: رسالة نصية ✓
  «على جواله المسجّل», واتساب ✓, البريد disabled «ما عندنا بريده», تطبيق نبضي ✓ «في تطبيق نبضي»). Footer AR
  `[رجوع][أكّد الحجز]` (primary rightmost, `tick-circle`; Back with a chevron), EN Back · Confirm booking.
- Summary card: patient row (avatar «عب», name, file no.) once picked; «—» for steps not done; «طريقة الحجز» Select
  («حضوري»); «ملاحظة للطبيب (اختياري)» textarea.
- 768 (86:24899): compact stepper «الخطوة 1 من 5» + current label at the end + Progress; one column; summary card
  below the main card; footer at the end.

**Code today**: `bookings/new/new-booking-view.jsx` (Stepper `align="edges"` ≥ lg, `variant="compact"` below),
`booking-steps.jsx` (StepPatient/Service/Doctor/Time/Confirm — composed per WAVE2 §8.10 and matching the drawing:
SearchInput `shortcut={false}`, RadioGroup `grid gap-3 lg:grid-cols-2`, Blocked «مريض جديد», SummaryBox,
SendToPatient), `booking-summary-card.jsx`, `new-booking-data.js`, `booking-format.js`. Every Figma string exists in
`messages/<l>/bookings/calendar.json` (newBooking.*).

**Changes (A)** — mostly verification against the frames:
- Compact stepper progress: `nabdi/stepper.jsx:145` fills **finished** steps (step 1 = 0 %, step 4 = 60 %). The log says
  the 768 frames use Progress 25 (S1) / 100 (S5) — **DIFF** with the approved step-4 frame (60 %). Lead decision; the
  stepper is a DS file (lead).
- Radio card grid `lg:grid-cols-2` = 2 columns only ≥ 1024: Figma 1440 2 cols, 768 1 col ✓.
- S5: price «250 ر.س» uses `decimals: 'auto'` ✓; summary row label/value sides ✓ (SummaryBox).
- Footer: verify AR order `[رجوع][أكّد الحجز]` (primaryRightmost) and the Back chevron direction (`arrow-left-2`
  auto-flips: AR shows «›»). Figma AR Back shows «›» before رجوع and Continue «‹» after كمّل ✓ if both use the
  DIRECTIONAL icons.
- Steps 2–3 at 768: stack like S1 (already 1 col below lg).

**Doubts**: Progress formula (above).

### #13 Booking row ⋯ menu + Paid case

**Figma**
- Row menu (A overlays 87:25395 open / 87:25446 closed; EN 92:26632 / 92:26636): DropdownMenu (~234 w) «افتح الحجز»
  (`eye`) · «غيّر الموعد» (`calendar`) · «ألغِ الحجز» (`close-circle`, destructive). Closed booking NB-B-4801: the last
  two disabled. **Rows at 768 have no ⋯.** The ⋯ trigger on rows in the users table and services table is an **Outline**
  icon button (bordered).
- Paid case (87:25519 / 768 87:25723; EN 92:26339): status line Badge Success Soft «مدفوعة» + Badge Success Soft
  «الكشف مدفوع عبر نبضي» + «NB-C-2207» (LTR caption); **no actions row**. Main: «ملاحظات الطبيب» (locked) + «خطة
  العلاج» with hint «المريض وافق ودفع، والخطة صارت فعّالة.», locked table, total. Side column: «وش بيوصلك» (earnings) ·
  «المريض» · «وين وصلت الخطة؟» timeline (… last «دفع المريض» «11:05 ص · ‎2,590.00 ر.س عبر تمارا») · «تفاصيل الدفع»
  (المبلغ 2,590.00 · طريقة الدفع تمارا · رقم الدفع NB-P-5531 · وقت الدفع «الأحد 4 رجب · 11:05 ص»). EN Payment
  details · Amount · Method · Payment no. · Paid at.

**Code today**
- `bookings/list/list-view.jsx:122–138` `rowActions` = ResponsiveMenu with open / reschedule / cancel (disabled when not
  open or no right) ✓. Trigger `variant="ghost" size="icon-sm"` — **DIFF** with the "Outline, never ghost" rule.
- `bookings/case/case-view.jsx`: paid state composed in Wave 2 (badge, `plan.subPaid`, paid timeline row, `paymentCard`
  :337) ✓; it still renders `<TabsRow actions={actions ?? undefined} />` (:362) — check `actions` is null when paid.
- msg all exist (`bookings.case.*`, `bookings.requests.menu.*` / `list.menu.*`).

**Changes (A)**
- list-view row trigger → `variant="outline"` (size icon-sm 32). Confirm the stacked rows (< md, DataTable mobile
  cards) don't render the ⋯ (Figma 768 has none) — DataTable `mobile` columns.
- case-view: ensure `actions` is null for `status === 'paid'` (no actions row). Earnings card rows change with §6a
  (VAT rows) — see §6a.1.

### #14 Services filtered by clinic

**Figma** (B 2052:7631 / 768 2052:7980; EN 2054:8211): under the filters row an **active-filters row** with one Filter
Chip «عيادة الأسنان» (Selected: check icon + remove ×) at the start; no «مسح الكل» drawn. Table card shows the 5 clinic
services; foot «يعرض 5 من 5 خدمات» and **no pager**. Info Alert under the table as before. Removing the chip → the
unfiltered list.

**Code today**: `services/catalog-view.jsx:171–177` (`?clinic=` → chips via `nabdi/filter-bar.jsx` `chips` prop,
remove → `go({ clinic: '' })`), `:251–256` «يعرض …» + `Pager` only when `pages > 1` ✓. Entry point exists:
`settings/clinics/clinics-view.jsx:97` «خدمات العيادة» → `/services?clinic=<id>` ✓ (§6b).

**Changes (C)**: verify only: chip look (Selected + remove), whether FilterBar adds a «مسح الكل» / reset next to the chip
(Figma: none → hide for a single chip), `showing` text «يعرض 5 من 5 خدمات» (msg `services.list.showing` +
`units.services`). No code change expected.

### #15 Finance bank card notes

**Figma** (C 2049:10236 warning / 2049:10559 info / 768 2049:10873; EN 2051:31687…): Alert **inside** the bank card
after the info rows (البنك / الآيبان / باسم) and before the caption «تغيّره من بيانات المنشأة…»; under the alert an
Outline **sm** «شوف الحساب» at the **start** (right in AR). Warning copy «فيه طلب تغيير للحساب اللي آخره 9021 · لين
نتحقق منه تنزل التسويات في هالحساب»; info «تسوية هالأسبوع تنزل في هالحساب · الحساب الجديد اللي آخره 9021 يبدأ من
تسوية الأحد 11 رجب». Bank and collection cards equal height (346 at 1440).

**Code today**: `finance/settlements/settlements-view.jsx:84–101` `BankChangeNote` → `<Alert variant action={<Button
outline sm asChild><Link href="/settings/bank">…}>` — the button sits in the Alert's **action slot** (inside the alert,
at its end). Placed at :127 already after info rows and before the caption ✓. msg `finance.settlements.bank.
changePending | changeStarts | changeLink` exist ✓ (AR/EN match the log).

**Changes (B)**: render `<div className="flex flex-col items-start gap-3"><Alert …><AlertDescription/></Alert><Button
variant="outline" size="sm" asChild><Link href="/settings/bank">…</Link></Button></div>` (button under the alert, start).
Check `changeStarts` date format «الأحد 11 رجب» (weekday + day month) vs code `dayMonth(note.fromPayday)` («11 رجب») →
**DIFF**: prepend the weekday. Keep `h-full` equal-height cards.

### #16 Change-bank dialog states + Bank page while pending

**Figma** (C 2049:29310 sent · 2049:29388 resend · 2049:29471 wrong · 2049:29548 locked; EN 2051:18986…)
- Code sent: OTP Empty (6 boxes), hint «أرسلناه لجوال المالك اللي آخره 2290», countdown line «تقدر تطلب رمز جديد بعد 45
  ثانية»; primary «أرسل للتحقق» **disabled until 6 digits**. Bank letter shows the File Row (#1).
- Countdown done: the line becomes Outline sm «أرسل الرمز مرة ثانية» / "Resend code" → back to Code sent.
- Wrong: OTP `Invalid` (destructive borders), destructive line «الرمز غلط، تأكد منه وجرّب مرة ثانية · باقي لك محاولتين»
  / "That code doesn't match. Check it and try again · 2 tries left".
- Locked: OTP 50% disabled; destructive «وقّفنا المحاولات ربع ساعة، جرّب بعدها» / "We’ve paused attempts for 15
  minutes. Try again after that."; primary disabled.
- Bank page pending (2049:29624 / 768 2049:29811): Warning Alert **right under the card head** (above the bank row)
  «فيه طلب تغيير للحساب اللي آخره 9021 · نتحقق منه خلال يوم عمل»; under «التسوية الجاية · 11 رجب (تقريبًا)» the caption
  «تنزل في الحساب القديم اللي آخره 4417»; «غيّر الحساب» disabled.

**Code today**
- `settings/bank/change-bank-dialog.jsx`: OtpField + hint `otpHint`, resend countdown `resendIn` (ICU plural ✓) / Outline
  sm `resend` ✓ (:244–253); errors → `err('otp')` with `settings.errors.otpWrong` «الرمز غلط» (short), `otpLocked`
  (AR ✓, EN "Too many tries. Try again in 15 minutes" **DIFF**). Primary enabled while the code is incomplete (validated
  on submit). Server returns `triesLeft` (`lib/server/settings-actions.js:493–494`) but the client doesn't show it.
- `settings/bank/bank-view.jsx`: pending Alert placed **after** the info rows (:85) — **DIFF** (Figma: under the head);
  `account.nextOld` caption only when `next.payout.kind === 'starts'` (:80) — Figma shows it while **pending** too.
  «غيّر الحساب» disabled with reason when pending ✓.

**Changes (B)**
- Dialog: primary `disabled={pending || otp.length < 6 || locked}`; wrong → line `settings.bank.dialog.otpWrongTries`
  **NEW** ICU plural on `left` (AR «الرمز غلط، تأكد منه وجرّب مرة ثانية · {left, plural, one {باقي لك محاولة وحدة} two
  {باقي لك محاولتين} few {باقي لك # محاولات} other {باقي لك # محاولة}}»); locked → `OtpField disabled` + 50% + destructive
  line; keep `otpLocked` AR, fix EN to Figma.
- Bank page: move the pending Alert under the head; show `nextOld` with `change.currentLast4` (or `bank.last4`) when
  pending.
- File Row for the letter (#1).

### #17 Help article sheet list views

**Figma** (C 2049:30374 topic · 2049:30422 search · 2049:30466 none · 2049:30502 article-from-list; EN 2051:20292…):
topic list title = topic («المالية والتسويات»), description «3 مقالات»; link rows (Body sm, chevron at the end, ~51 px)
with separators **between** rows (none above the first; the frame also shows a line under the last row — see doubt);
search «نتايج البحث» + ««حجز» · نتيجتين»; none: muted «ما لقينا شي، جرّب كلمة ثانية أو كلّم الدعم»; article from the
list: Outline sm «رجوع للقائمة» at the **start** above the lead, arrow pointing **→ in AR** (arrow-right) and ← in EN.
Footer «سكّر» + «كلّم الدعم» (equal widths, primary rightmost). Help Finance topic cards open the topic list.

**Code today**: all implemented in Wave 6 (`help/article-sheet.jsx` list + article views, `help/link-row.jsx`
separators `i > 0`, `help/help-view.jsx:315–322` `openTopic` / search). msg `help.article.list.*` exist (topicMeta,
searchTitle, searchMeta, back, empty).

**Changes (B)**
- **Bug**: `article-sheet.jsx:52` uses `locale === 'ar' ? 'arrow-right' : 'arrow-left'`, but both are in
  `DIRECTIONAL` (`icons.jsx`) and auto-mirror in RTL → AR renders «←». Use `<Icon name="arrow-left" />` (mirrors to →
  in AR) or pass `flip={false}`.
- Verify the empty-state copy and the search meta plural («نتيجتين»).

**Doubts**: separator after the last row (Figma shows one, brief says between only) — follow the brief/LinkRows (between).

### #18 Coordinator dashboard + phone 390

**Figma** (A 89:10005 / 768 89:10754; EN 92:35567; phone 89:11455 / EN 92:37010)
- Coordinator: greeting «صباح الخير يا فيصل» + date line, **no page actions**; header «تستقبل حجوزات» switch at 50%
  (admin only). KPIs: زيارات اليوم 12 «5 خلصت · 7 باقية» (`home-2`, primary tile) · خلصت 5 «من 12 زيارة اليوم»
  (`tick-circle`, success tile) · بانتظار التوزيع 3 «وزّعها قبل موعدها» (`timer-1`, warning) · متأخرة 1 «تابعها من
  التوزيع» (`clock`, destructive). Home care card full width (4 minis 2×2, late alert, practitioners with load bars,
  «وزّع تلقائي» + «افتح التوزيع»). «يحتاج انتباهك» full width with one item (service approved «محلول وريدي بالبيت ·
  220.00 ر.س · صارت ظاهرة»), count 1. Nav without Bookings / Finance / Reviews; user «فيصل الحربي · منسّق رعاية منزلية».
- Phone 390 (admin): rail 64 + main; content padding 16, **gap 16**; KPIs one column; every card stacked (… Reviews,
  then Money); request rows: countdown **under** the person, actions under that; appointment rows: status badge under
  the patient text; home care minis stay 2×2; card titles wrap; card feet wrap; header: no breadcrumb, Language Switch
  **icon-only**; EN hides the «Accepting bookings» label (dot + switch stay, aria-label keeps it).

**Code today**: coordinator already built (Wave 7 D3): `dashboard/kpi-row.jsx` `layout === 'home-care'` (labels/
icons/tones ✓), `dashboard-home.jsx`, `home-care-card.jsx`, `alerts-card.jsx`, `pages/dashboard/dashboard-top.jsx`
(GreetingRow; actions only when `bookingsOn`). 390: `kpi-row` `grid-cols-1 sm:grid-cols-2` ✓; `app-shell.jsx:174` main
`p-8 max-lg:p-6 max-md:p-4` ✓ but **gap-6 everywhere** (Figma 16 at 390); `bookings-status.jsx:74` label
`max-sm:sr-only` in **both** locales (Figma: EN only); `nabdi/language-switch.jsx` always shows the label
(Figma: icon-only on phones); `dashboard-header.jsx` hides the breadcrumb below md ✓.

**Changes**
- (A) `dashboard/today-card.jsx`, `awaiting-card.jsx` (request rows), `card-bits.jsx`: `max-sm:` stacking — badge /
  countdown under the main text (`flex-col items-start` below sm), actions row under that, `flex-wrap` on card feet and
  titles (`min-w-0 break-words`). Verify coordinator alert kinds filter (`alerts-card.jsx`).
- (lead, shell/DS) `app-shell/app-shell.jsx:174` add `max-md:gap-4`; `language-switch.jsx` label `max-sm:sr-only`
  (keep `aria-label`); `bookings-status.jsx:74` → `max-sm:ltr:sr-only` (EN only) — **DIFF** vs today.
- 390 rule for every module (§6d), see the list in §6d below.

### #19 Invite sheet with «الجنس»

**Figma** (C 2029:8001 patched, pair 2049:30585; EN 2031:28384): Field pair «الدور» (Select «استقبال») + «الجنس»
(Select «ذكر»), equal widths, gap 12, Role first (right in AR); the hint «يحدد وش يقدر يسوي · شوف الصلاحيات» **under the
pair**, full width (Caption muted; «شوف الصلاحيات» drawn as plain muted text).

**Code today**: `settings/users/user-overlays.jsx:174–208` — `grid grid-cols-2 gap-3` Role then Sex, hint
`roleHelpLink` (FieldDescription `-mt-2`, link in primary) under the pair ✓. msg `settings.users.sex|sexM|sexF` exist.

**Changes (B)**: none required; optional: link styling (Figma muted text vs code primary link — keep the link for
a11y, report). Sex disabled on edit ✓.

---

## §6a · user answers (money and permissions)

### 6a.1 15 % VAT on the Nabdi commission **and** on the payment fee (own settlement rows)

**Where the money is computed today**
- `src/lib/domain/commission.js` `breakdown(gross, { channel, payment, rates })` → `{ gross, net, vat, commission,
  paymentFee, billedMonthly, earn = gross − commission − paymentFee }`; `sumBreakdowns`, `refundEffect`,
  `splitForSettlement`. Rates from the contract `data/seed/org.json` `commission: { nabdi 0.1, nabdiPayAtClinic 0.1,
  online 0, walkin 0, paymentFee 0.025 }` via `ratesOf` / `lib/server/contract.js contractRates()`.
- `src/lib/domain/settlement.js` `settlementNet({ gross, commission, paymentFee, refunds })`.
- `src/lib/domain/finance.js` `paymentLines` (recomputes `breakdown` per line at read time ✓), `weekTotals` (sums
  `l.breakdown.commission / paymentFee`), `periodTotals` (keys list), `refundPlan` (commissionReturned / feeKept pro rata),
  `nabdiInvoiceAmount` / `cashCommission` (clinic-paid Nabdi commission).
- `src/lib/domain/bookings.js:170–178` `planTotals` (case earnings), `src/lib/domain/homecare.js:370` `visitBreakdown`.
- Server: `lib/server/finance.js` (weeks, detail lines :207 / :474, annual months :504, statement), `lib/server/money.js:51`
  (stores `breakdown` on new payments), `lib/server/services.js:236`, `lib/server/settings.js:239` (contract example),
  `app/api/actions/bookings/pay-cash|pay-simulate`, `app/api/actions/finance/refund/route.js:23`.
- **Seed**: `data/seed/payments.json` stores `breakdown` per payment (earn 21875 etc.) — written by
  `scripts/seed/finance.mjs:46` which has its **own copy** of `breakdown`. Readers of the stored value:
  `finance/invoices/detail-view.jsx:88`, `finance/refund/route.js:23`, `lib/server/finance.js:296`.
- UI rows: `finance/settlements/detail-view.jsx` `Breakdown` (:60–90), `finance/settlements/settlements-view.jsx`
  WeekTable columns (:193–240), `app/[locale]/print/finance/settlement/[week]/page.jsx:64–69`, `print/finance/statement`,
  `bookings/case/earnings-card.jsx`, `finance/invoices/detail-view.jsx:105–106`, `services/detail-view.jsx:189–190`,
  `services/overlays.jsx:445` (earn preview), `settings/contract/contract-view.jsx:113` + `print/settings/contract`,
  `finance/payments/refund-math.js`, dashboard `money-card.jsx` (net only).
- Tests with worked numbers: `tests/unit/domain.test.js:11–24, 171`, `tests/unit/bookings.test.js:74–81`,
  `tests/unit/finance.test.js:46–47, 99–100` (+ any wave*-review test reading `earn`).
- Copy with the old figure: `data/seed/helpArticles.json:344–345` («يوصلكم منه 218.75 ريال»).

**Formula (proposed)** — per line, halalas, round half up (`pct` in commission.js):
```
commission    = round(gross × rate(channel, payment))
commissionVat = round(commission × 0.15)          // VAT_RATE from lib/money
paymentFee    = payment === 'online' ? round(gross × paymentFee) : 0
paymentFeeVat = round(paymentFee × 0.15)
earn          = gross − commission − commissionVat − paymentFee − paymentFeeVat
```
**Worked example check (250.00, Nabdi, paid online, contract 10 % / 2.5 %):**
25.00 + 3.75 + 6.25 + 0.94 (0.9375 → 0.94) = 35.94 → **earn 214.06**, **not 212.19**.
212.19 needs 37.81 off. That is not reachable with 10 % + 2.5 % (+15 % VAT on each). It matches exactly
10 % + VAT (28.75) **plus a fee of 2.75 % + 1.00 SAR** (7.88) + VAT (1.18) = 37.81 — i.e. a typical MyFatoorah card
tariff, not the contract's 2.5 %. → **Lead/user decision**: keep the contract rates (214.06, recommended; the contract
page, the Figma contract card and every settlement use 2.5 %) or change the fee model (fixed part + 2.75 %), which is a
contract change and touches Settings › Contract copy.

Other worked numbers with the formula and current rates:
- Case NB-C-2207 2,590.00 online: 259.00 + 38.85 + 64.75 + 9.71 (9.7125) → **2,217.69** (was 2,266.25).
- Paying-today week 6–12 Dec (test `finance.test.js:99`): commission 2,795.00 → VAT 419.25; fee 969.25 → VAT ≈ 145.39 if
  taken on the week total, but **per-line rounding** (recommended, lines are the unit) can differ by a few halalas;
  net = 34,685.75 − 419.25 − Σ feeVat ≈ **34,121.1x**. The test must assert the per-line sum computed by the helper.
- Drawn example (WAVE5/Figma C 2003:54) 21,560 − 2,156 − 539 − 320 = 18,545.00 → with VAT 21,560 − 2,156 − 323.40 −
  539 − 80.85 − 320 = **18,140.75** (only if the KPI/Figma frame values are re-derived; the live week is computed).

**Changes (lead, shared step)**
- `commission.js`: `breakdown` adds `commissionVat`, `paymentFeeVat` and the new `earn`; `sumBreakdowns` sums them;
  `refundEffect` returns `commissionVatReturned` (pro rata, the VAT on a returned commission comes back too) and
  `feeVatKept`; doc comment example → 250 → 214.06 (or the decided figure).
- `settlement.js` `settlementNet({ gross, commission, commissionVat, paymentFee, paymentFeeVat, refunds })`.
- `finance.js` `weekTotals` sums the two VAT fields; `periodTotals` keys += `commissionVat`, `paymentFeeVat`;
  `refundPlan` adds `commissionVatReturned` to providerCost math (`providerCost = settledPart − commissionReturned −
  commissionVatReturned`); clinic-paid Nabdi commission on the monthly invoice: **doubt** whether VAT applies (it's the
  same commission → recommend yes: `nabdiInvoiceAmount` × 1.15 shown as amount + VAT on the invoice).
- `scripts/seed/finance.mjs:46` same formula; regenerate `data/seed/payments.json` (+ invoices/nabdiInvoices if amounts
  change) — or stop storing `breakdown` and recompute at read time in the 3 readers (recommended: fewer stale copies).
- UI rows (builders): settlement detail Breakdown adds two rows after their parents: «ضريبة القيمة المضافة على عمولة
  نبضي (15%)» and «ضريبة القيمة المضافة على رسوم الدفع (15%)» (**NEW**, builder copy — not drawn; EN "VAT on Nabdi
  commission (15%)" / "VAT on payment fees (15%)"); WeekTable: add two narrow columns **or** fold VAT into the
  commission/fee columns with a header note (**lead decision**; Figma table has 4 money columns); print pages; earnings
  card (case) + invoice detail + services pricing card + contract example (`settings.contract.example` gets `{vat}` or
  two values); help article seed text.
- Tests: update the worked examples above; add one test per rounding edge (0.9375 → 0.94).

### 6a.2 «محجوز» = visits done, not yet settled; prepaid future bookings = separate line «مدفوع مقدّم لمواعيد جاية»

**Code today**: `finance.js:169–180` `heldTotal(lines)` = Σ unconfirmed (no patient code), not refunded, paid online
lines → `{ amount, count }`; server `lib/server/finance.js:159` (Finance KPI) and `:423` (dashboard). UI: Finance stat
card `settlements-view.jsx:66` label «محجوز لجلسات جاية» / sub «ر.س · ينصرف بعد ما يؤكّد المريض برمزه»
(`finance.settlements.stats.held.*`); dashboard `money-card.jsx:31` `dashboard.money.held` «محجوز لجلسات جاية».
Seed now: **35,490.00 over 184 lines** (the figure in the user's question).

**Split by session time** (lines know their booking `startsAt` or visit `date/time` through `payment.bookingId /
visitId`; case/plan lines without a scheduled session count as future):
- held (done, not settled) = unconfirmed lines whose session time ≤ now → seed ≈ **630.00 (4 lines)**;
- prepaid future = unconfirmed lines with a future session → seed ≈ **34,860.00 (180 lines)**.
  (Quick node count on the seed at the demo clock 13 Dec 10:40; the helper must recompute.)

**Changes**: `heldTotal(lines, now, sessionAt)` → `{ held: { amount, count }, prepaid: { amount, count } }` (the server
resolves `sessionAt` per line from bookings / visits / plan sessions); Finance KPI label → «محجوز» wording (**NEW** copy:
e.g. label «محجوز لزيارات خلصت», sub «ر.س · ينصرف بعد ما يؤكّد المريض برمزه») and a new line «مدفوع مقدّم لمواعيد جاية»
(where: the held stat card caption, or a row on the dashboard Money card — **not drawn**); dashboard money-card row
`held` + new row `prepaid`. Test `finance.test.js:114` rewritten.

**Doubts (lead)**: (a) does "not yet settled" also include **confirmed** lines in weeks not yet paid? (That would
overlap the «قيد التجميع» / «تنصرف اليوم» cards — recommend NO: held = done but not code-confirmed.) (b) where the
prepaid line lives in Finance (caption of the held card vs a 5th card; Figma has 4 cards → caption recommended). (c)
Figma drew 6,840.00 for held; computed values differ (already the Wave 5 rule: compute).

### 6a.3 Finance revenue charts: month picker

**Code today**: `finance/statements/statements-view.jsx:82–118` `ChartCard` shows the period as a caption; the page
already receives `months` + `month` (URL `?month=YYYY-MM`, `app/[locale]/(app)/finance/statements/page.jsx`) and
`statementsTab(s, { from, to })` accepts a range.
**Changes (B)**: replace the caption with a small Select (`nabdi/responsive-select.jsx`, `size="sm"`, w ~160) in each
chart card header, options = `months` (Hijri month names `hijriMonthName`), `onValueChange` → `router.replace(?month=…)`.
Both cards share the one `?month`. msg NEW `finance.statements.charts.month` (aria «الشهر» / "Month").
**Doubt**: one Select per card (as the answer says) bound to the same param vs one shared → follow the answer: per card,
same value.

### 6a.4 Refund note hidden when the fee is 0.00

**Code today**: `finance/payments/refund-dialog.jsx:101–108` `feeNote` = `feeNote.tamara|card` messages that embed
«رسوم الدفع {fee} ما ترجع.» (`messages/<l>/finance/payments.json:70–73`); `feeNote.cash` has no fee sentence. Fee 0
happens when the refund comes entirely from held money (`refundEffect(...).feeKept === 0`) or for a 0 % fee contract.
**Changes (B)**: split each message into the ETA part + a separate key `feeNote.feeKept` «رسوم الدفع {fee} ما ترجع.» /
EN, rendered only when `feeKept > 0`. Check `request-dialogs.jsx` approve body and `payments-view.jsx` for the same
sentence (none found with `{fee}`). EN copy: split the same way.

### 6a.5 Doctors: no access to change/cancel bookings

**Code today**: already "no access": `lib/domain/roles.js:28` flow `reschedule-cancel` roles admin+receptionist; seed
`data/seed/permissions.json` `book-change-cancel.values.doctor = "none"` (and `defaults`), with a leftover
`drawn.doctor = "view"` (Figma note). Permissions grid renders `values`.
**Changes**: none in logic. Optional cleanup: drop the `drawn` key (or leave as audit trail). The Figma cell was
updated by the design chat (log §7 answer 5). Verify `/settings/users/permissions` shows «ما يقدر» for doctors.

### 6a.6–8: invite «الجنس» (#19, no change) · Hind's invite on 2 Rajab (seed already, no change) · tours (#11).

---

## §6b · links Figma can't draw

| Link | Code today | Change |
|---|---|---|
| «شوف الحساب» (#15) → `/settings/bank` | `settlements-view.jsx:93–95` Link ✓ | move under the alert (#15) |
| Settings › Clinics ⋯ «خدمات العيادة» → `/services?clinic=<id>` | `settings/clinics/clinics-view.jsx:97` ✓ | none (verify the filtered page, #14) |
| Help topic cards → topic list in the article sheet | `help/help-view.jsx:315` `openTopic` ✓ for all 6 topics | none (verify) |

## §6d · 390 rules across modules (badges / countdowns under the main text, one column, card feet wrap)

Components with a row badge / countdown / trailing status that must stack under the main text below `sm` (640):
- Bookings: `bookings/requests/request-card.jsx` (CountdownChip → under the person; actions under that),
  `bookings/check-ins/board.jsx` (patient card badges), `bookings/list/list-view.jsx` (DataTable mobile cards: status
  badge placement), `bookings/detail/detail-view.jsx` (status + channel badges row wraps).
- Dashboard: `dashboard/awaiting-card.jsx` (request rows: countdown + Accept/Decline), `dashboard/today-card.jsx`
  (appointment rows: StatusBadge under the patient), `dashboard/card-bits.jsx` (card head/foot wrap), `home-care-card.jsx`
  (load bar `max-sm:w-24` exists; minis stay 2×2).
- Home care: `home-care/dispatch/dispatch-view.jsx` (awaiting rows: time chip + suggestion; today rows badge),
  `home-care/visits/visits-view.jsx`, `home-care/practitioners/practitioners-view.jsx` (status badge + load),
  `home-care/plans/plans-view.jsx` (plan card head badge), `home-care/shared/session-row.jsx`, `home-care/visit/detail-view.jsx`.
- Finance: `finance/invoices/invoices-view.jsx`, `finance/payments/payments-view.jsx` (request cards + txn rows),
  `finance/settlements/settlements-view.jsx` (WeekTable mobile), `finance/settlements/detail-view.jsx` (lines),
  `finance/invoices/detail-view.jsx`.
- Schedule: `schedule/doctor/doctor-view.jsx`, `schedule/leave/leave-table.jsx` (+ `shared/leave-badges.jsx`).
- Services: `services/catalog-view.jsx` (status badge), `services/shared/service-badges.jsx`.
- Settings: `settings/branches/branches-view.jsx` (status badges), users table (DataTable).
- Shared primitives worth fixing once (lead): `portal/list-row.jsx` (trailing slot → `max-sm:` below the text, add a
  `stackBelow="sm"` prop), `nabdi/data-table.jsx` mobile cards (badge column placement), `portal/countdown-chip.jsx`,
  `portal/status-badge.jsx` (no change; placement is the caller's).
- Shell: main gap 16 at < 768 (`app-shell.jsx:174`), header (#18).

---

## Suggested split (confirming the brief, with adjustments)

**Lead first (shared, nobody else edits these):**
1. DS components: `src/components/nabdi/{file-upload,photo-tile,logo-tile,copy-field,rating-stars,multi-select}.jsx`,
   `nabdi/date-field.jsx` (display axis), `ui/tabs.jsx` (focusable disabled trigger with reason, if needed),
   `nabdi/stepper.jsx` (progress decision), `nabdi/language-switch.jsx` (icon-only < sm), `portal/bookings-status.jsx`
   (EN-only label hide), `portal/list-row.jsx` / `nabdi/data-table.jsx` stacking helpers; re-export shims
   `portal/multi-select.jsx`, `portal/reviews/shared/rating-stars.jsx`, `portal/file-pick-button.jsx`; DS showcase
   entries in `components/ds-showcase/*`.
2. Icons: `components/icons.jsx` (`unlock`, `gallery-add`).
3. Page top: `portal/page-top.jsx` (⋯ in PageActions + `actions.more`), `pages/route-top.jsx` (bookings export wiring
   or hand-off), `tours/tour-engine.js` (anchor fallback to `page-more`) — the engine file is lead's, the rest of tours is C.
4. Shell context: `lib/server/session.js` / `pages/module-gate.jsx` / `pages/page-context.jsx` (closing branches + open
   counts), `app-shell/app-shell.jsx` (pass `closingModules` to sidebar/rail; main gap).
5. Money: `lib/domain/{commission,settlement,finance}.js`, `lib/server/{finance,money,settings,services}.js`,
   `scripts/seed/finance.mjs` + regenerated `data/seed/payments.json` (+ `helpArticles.json` text), unit tests
   (`domain`, `bookings`, `finance`, waves).
6. Message keys AR + EN for all new copy: `common.json` (upload.*, multiSelect.*, more, copied), `settings.json`
   (errors), plus seeding each module part file once (builders then only edit values in their own part files).

**Agent A · Bookings + Dashboard** (#12, #13, #18 dashboard, bookings 390):
`components/portal/bookings/{new,list,case,detail,requests,check-ins}/**`, `components/portal/dashboard/**`,
`components/portal/pages/dashboard/dashboard-top.jsx`, new `app/api/actions/bookings/export/route.js`,
`messages/<l>/bookings/*.json`, `messages/<l>/dashboard/*.json`. Removes nothing shared.

**Agent B · Settings + Finance + Help** (#1–#4 swaps, #15, #16, #17, #19, §6a.1 UI rows, §6a.2 UI, §6a.3, §6a.4):
`components/portal/settings/{bank,users,channels,facility,prefs,branches,contract}/**` (**branch-sheet moved here** from
C: it is a settings file — C only supplies the copy), `components/portal/finance/**` (incl. removing the ad-hoc ⋯ in
`settlements/detail-top.jsx` and `invoices/detail-view.jsx`), `components/portal/help/**` (incl. `support-provider.jsx`
upload swap), `app/[locale]/print/{finance,settings}/**`, `components/portal/dashboard/money-card.jsx` **→ keep in A**
(A adds the prepaid row with the lead's helper; B does not touch dashboard), `messages/<l>/settings/*.json`,
`messages/<l>/finance/*.json`, `messages/<l>/help/center.json`.

**Agent C · Shell + Services + Home care + Tours + Reviews stars** (#5 call sites, #7 none if shims, #10, #11, #14):
`components/portal/{portal-sidebar,portal-rail,nav-config}.jsx|js`, `components/portal/services/**`,
`components/portal/home-care/**` (incl. removing the ad-hoc ⋯ in home-care-top, plans-top, visit detail; closing alert),
`components/portal/tours/{tour-popover,tours-sheet,tour-provider}.jsx`, `components/portal/reviews/**`,
`components/portal/rating-breakdown.jsx`, `messages/<l>/{shell,homeCare/*,services/catalog,tours/*,reviews/list}.json`.

**Conflicts resolved**
- `settings/branches/branch-sheet.jsx` (#10) → B (not C).
- `settings/facility/facility-view.jsx` uses Stars (#5), FilePick (#1), LogoTile/PhotoTile (#2) → all B.
- `settings/clinics/clinic-sheet.jsx` (MultiSelect) → no change needed with the shim; if touched, B.
- `dashboard/reviews-card.jsx` (RatingStars size 14 → 12) → A.
- `help/help-view.jsx` hosts the Tours card foot (#11) → B edits it; C owns tours components only.
- `tours/tour-engine.js` → lead (anchor fallback), C may not edit it.
- `pages/route-top.jsx`, `page-top.jsx` → lead only.

---

## §D · doubts that need the lead

1. **212.19 vs 214.06** (§6a.1): contract 10 % + 2.5 % with 15 % VAT on each gives 214.06; 212.19 needs a 2.75 % + 1.00 SAR
   fee. Confirm the rates (recommend keep 2.5 % → 214.06) and update the brief/log example.
2. Commission VAT on the **monthly Nabdi invoice** (clinic-paid Nabdi bookings) — apply too? (recommend yes).
3. WeekTable: two new VAT columns vs VAT folded into the commission/fee columns (Figma table not redrawn).
4. «محجوز» definition: done-but-not-code-confirmed only (recommended) vs also confirmed-unpaid; where the prepaid line
   lives (held card caption recommended); new AR/EN copy for the card label (not drawn).
5. Home care closing: Figma keeps «وزّع تلقائي» / «عيّنها» enabled on Dispatch; code disables assign (M3). Recommend
   follow Figma (only creating is blocked).
6. Compact stepper progress at 768 (finished steps = today; Figma S1 25 / S5 100 vs approved step-4 60 %).
7. Photo «خلّها الصورة الرئيسية» needs a small backend action or is dropped.
8. Rating Stars filled (DS) vs outline (approved Reviews frames) — DS wins, visible change on Reviews/Dashboard.
9. Date Field long value suffix « هـ» (DS) vs brief example without it.
10. Bookings export is a stub today; needs a new route (A) — Excel = CSV-for-Excel like the other exports.
11. Messages that change value (not only new): `settings.users.menu.restoreAccess` «رجّع الدخول» → «رجّع الوصول»;
    `settings.prefs.scope.mine` → «لي» / "Me"; EN `settings.errors.otpLocked`; all `*.top.more` → `common.more` «المزيد».

## §D answers (lead, 2026-12-15)

1. **Rates stay as in the contract** (10 % commission, 2.5 % payment fee, 15 % VAT on each, per line, round half up). 250 online
   Nabdi → **214.06**. The «212.19» in the brief / design log is an arithmetic slip in the recommendation the user accepted
   ("all as recommended" = VAT on both, own rows), not a rate change. Fix the doc examples, report it.
2. **Yes**, VAT on the commission on the monthly Nabdi invoice (same commission): amount + VAT shown.
3. **WeekTable**: keep 4 money columns; commission and fee columns show the amount **including its VAT**, header gets
   «(شامل الضريبة)» / "(incl. VAT)". The settlement **detail** breakdown has the two own VAT rows (user answer).
4. **«محجوز» = done, not code-confirmed** (session time ≤ now, unconfirmed, not refunded, online). Prepaid future = a second
   line in the same held stat card (caption row) and a second row on the dashboard Money card. Copy: label «محجوز لزيارات
   خلصت» / "Held for completed visits"; line «مدفوع مقدّم لمواعيد جاية» / "Prepaid for upcoming appointments".
5. **Follow Figma**: closing Home care keeps assigning (auto-assign, «عيّنها») enabled; only creating (new visit / plan /
   practitioner) is blocked.
6. **Compact stepper** progress = k / total (20, 40, 60, 80, 100).
7. **Add the small action** `settings/photo { main: i }` (moves photo i to index 0).
8. **DS wins**: filled stars everywhere RatingStars is used; report the visual change.
9. **DS wins**: long date with « هـ» / " AH" (Gregorian « م» in AR).
10. Bookings export = CSV for Excel (BOM), GET route, `downloadHref()`, toast as drawn (Agent A).
11. Value changes follow Figma: «رجّع الوصول», «لي» / "Me", `common.more` «المزيد» / "More actions" replaces every
    `*.top.more`.
