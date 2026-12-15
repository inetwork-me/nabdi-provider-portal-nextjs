# v1.1 plumbing (lead step) — what builders can use

Commits: `e0be4b7` money/VAT · `9bf8ae5` DS components · `ba0049c` ⋯ + Bookings export + tour fallback · `594dea2` closing context.
Decisions: `docs/V1_1_MAP.md` «§D answers». Rules for both builds: `docs/GITHUB_PAGES.md`.

## DS components (`src/components/nabdi/`)
- `file-upload.jsx`: `FileUpload({ variant 'dropzone'|'button', size 'md'|'xl', types (MIME list; null = no check), accept, maxBytes (5 MB; null = no check), value, onChange(meta|null), onReject(reason, meta), error, invalid, disabled, label, title, hint (false hides), icon, id, 'aria-describedby', fileState, progress, onCancel, onRetry, removeLabel })` — validates + drag & drop; a picked file shows `FileRow`. Also `FileRow`, `useFilePick`, `validateFile`, `FILE_MAX_BYTES`, `FILE_TYPES`.
  Shim `portal/file-pick-button.jsx` (old `FilePickButton` props) stays until the 3 call sites are swapped (B), then delete it.
- `photo-tile.jsx`: `PhotoTile({ type 'photo'|'add', src, alt, size 80|72|'auto', menu:[{key,label,icon,onSelect,disabled,variant}], menuLabel, onAdd | onPick(meta)+onReject, … })`, `PhotoStrip({ photos:[{key,src,alt}], max 8, menuFor(photo,i), menuLabel, disabled, …add props })`.
- `logo-tile.jsx`: `LogoTile({ size 72|64|'auto', src, alt, empty, fallback, title, hint, changeLabel, removeLabel, uploadLabel, onPick(meta)+onReject | onChange/onUpload, onRemove, disabled, pending })` — caller shows the remove confirm.
- `copy-field.jsx`: `CopyField({ value, size 'default'|'xl', copyLabel, copiedLabel, onCopied(value), onError, 'aria-label', buttonProps, disabled })` — caller toasts in onCopied.
- `rating-stars.jsx`: `RatingStars({ value, size 12|16|20, showValue, label })` filled amber; shim `portal/reviews/shared/rating-stars.jsx` re-exports (size 14 snaps to 16 → change call sites to 12).
- `multi-select.jsx`: `MultiSelect({ id, options, value, onChange, labels:{placeholder,search,empty,title,selected,clear,apply}, size (auto xl < 768), invalid, disabled, searchable, aria-* })`; `portal/multi-select.jsx` re-exports `MultiSelect`, `BranchesMultiSelect`. Defaults = branch copy (`common.multiSelect.*`) → area / clinic uses pass their own labels.
- `date-field.jsx`: `display 'short'|'long'` (`formatDateFieldLong`).
- `ui/tabs.jsx`: `TabsTrigger disabledReason` (aria-disabled, focusable, tooltip).
- Icons: `unlock`, `gallery-add`. Showcase `ds-showcase/g-v11.jsx`.
- `common.*` keys: `more`, `copy`, `copied`, `upload.*`, `photo.{add,menu,remove,main}`, `logo.{title,hint,change,remove,upload}`, `rating.aria`, `multiSelect.*`, `date.*`.

## ⋯ at 768 (`portal/page-top.jsx`)
`PageActions({ actions: { export, secondary, primary, more: [{ key, label, icon, onSelect, href, disabled, disabledReason, variant }] } })`: below lg, with a primary and any export/secondary/more → `[⋯][primary]` in reading order; ⋯ anchor `data-tour="<prefix>-more"` (`page-more`). Menu order export → secondary → more. **Delete the ad-hoc ⋯** in: finance `settlements/detail-top.jsx`, `invoices/detail-view.jsx` (B); `home-care/dispatch/home-care-top.jsx`, `home-care/plans/plans-top.jsx`, `home-care/visit/detail-view.jsx` (C) — pass their items via `actions.more` instead (today 768 shows two ⋯ there).
Bookings export: wired in `RouteTop` on every Bookings tab (GET `/api/actions/bookings/export`, toast `bookings.toasts.exported.*`).
Tours: `page-secondary` / `page-export` / `greeting-secondary` fall back to the visible ⋯.

## Closing down (Home care)
- Shell/nav props: `closingModules` (sidebar/rail get it).
- Page context: `useClosingBranches(module)` → `[{ id, name:{ar,en}, openVisits }]` (open visits + active/paused plans), every closing branch in scope.
- Decision 5: assign / auto-assign allowed while closing (server + read flags). Awaiting rows still have `closing: true` (info). Re-enable the buttons in `dispatch-view.jsx` (C). Creates stay refused.

## Money (§6a)
- `breakdown()` / `planTotals` / `visitBreakdown`: `commission, commissionVat, commissionWithVat, paymentFee, paymentFeeVat, paymentFeeWithVat, earn`.
- Refunds: `commissionVatReturned`, `feeVatKept` (client `finance/payments/refund-math.js` matches).
- Week row: `deductions = { commission, commissionVat, commissionWithVat, paymentFee, paymentFeeVat, paymentFeeWithVat, refunds, nabdiInvoice }` → WeekTable shows `*WithVat` with header «(شامل الضريبة)» / "(incl. VAT)". Detail: own rows from `week.commissionVat` / `week.paymentFeeVat`; lines carry the VAT fields; refund rows `commissionVatReturned`; `nabdiInvoice.{commissionHalalas, vatHalalas}`; `cashCommissionVat`.
- Monthly Nabdi invoice `amountHalalas` = commission + VAT, plus `commissionHalalas`, `vatHalalas` (statement data, dashboard `money.nabdiInvoice`).
- Held: `settlementsTab().kpis.held` (done, not code-confirmed) + `kpis.prepaid`; dashboard `money.held` + `money.prepaid`. Copy: «محجوز لزيارات خلصت» / "Held for completed visits"; «مدفوع مقدّم لمواعيد جاية» / "Prepaid for upcoming appointments".
- Statement data: weekly lines and annual months have `commissionVat` / `paymentFeeVat`.
- Not yet updated in UI (builders): settlement detail breakdown rows, WeekTable headers/values, print settlement + statement, statement CSV route (`api/actions/finance/statement`), contract example + print contract (250 → 214.06 with VAT), invoice detail receive line, case earnings card, services pricing card, dashboard money card prepaid row.
- Numbers now: 250 online Nabdi → 214.06 · case NB-C-2207 online 2,217.69 / cash 2,292.15 · paying today 34,122.38 · held 630.00 (4) · prepaid 34,860.00 (180) · Nabdi invoice Jumada II 1,454.75.
