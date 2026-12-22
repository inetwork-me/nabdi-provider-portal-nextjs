# v1.2 Home care vehicles: plumbing contract for builders A, B and C

Read with:
- the brief `D:\INetwork\Nabdi\Provider Portal\CODE_CHAT_PROVIDER_PORTAL_V1_2_VEHICLES.md`;
- `docs/V1_2_MAP.md`: Figma nodes per item (§1), copy tables (§2), data-tour ids (§4.7);
- `D:\INetwork\Nabdi\Provider Portal\docs\DESIGN_LOG.md` from «v1.2 Home care vehicles» to the end.

**Figma wins over every document.** Copy is word for word from Figma.

Plumbing is committed (`3d6027f`, `e69b744`). Everything below already exists and is tested (`tests/unit/v12-*.test.js`).

## 1. Ownership (never edit another builder's files)
| Builder | Owns (create / edit) | Message files |
|---|---|---|
| **A** Vehicles tab + detail + overlays (§7.1–7.3) **and the shared vehicle UI** | `src/components/portal/home-care/vehicles/**`, `src/app/[locale]/(app)/home-care/vehicles/**` | `messages/{ar,en}/homeCare/vehicles.json` (top-level keys `vehicles`, `changeVehicle`, `coverageInfo`, `kitCheck`, `outOfService`, `reorder`, `vehicleForm`) |
| **B** Home care patches (§7.4–7.8) | existing `src/components/portal/home-care/{dispatch,visits,visit,practitioners,plans,shared,states}/**`, the existing pages under `src/app/[locale]/(app)/home-care/` (not `vehicles/`) | `messages/{ar,en}/homeCare/{dispatch,visit,practitioners,plans}.json` |
| **C** Services (§7.9), Dashboard + Notifications + notification settings (§7.10), tours 33–35 + quick-tour + Help (§10) | `src/components/portal/services/**`, dashboard + notifications + settings prefs components, `src/lib/domain/tour-flows/home-care.js`, `src/lib/domain/tours.js` + `src/components/portal/tours/**` (new route tokens such as `:vehicle`), `tests/unit/tours-logic.test.js` and other tour tests, the services server/actions for `kitIds` (`src/lib/server/services.js`, `service-actions.js`, services action routes) | `messages/{ar,en}/services/*.json`, `dashboard/*.json`, `notifications*.json`, `notifications/*.json`, `settings/prefs.json`, `tours/home-care.json`, `help*` |

**Main chat only** (ask in your final report if you need a change):
- `src/lib/domain/*` (coverage, plate, roles, notifications, prefs, homecare);
- `src/lib/server/{homecare,vehicles,vehicle-views,vehicle-actions,homecare-actions}.js`;
- `src/app/api/actions/home-care/**`, `routes.js`, `map-placeholder.jsx`, `plate.jsx`;
- `messages/{ar,en}/homeCare.json` (shared keys, already added), the seed.

If something is missing, work around it in your own files and list it under «needs from main» in your report.

## 2. Shared vehicle UI: A builds it FIRST, B imports it
A creates these in `src/components/portal/home-care/vehicles/` with exactly these exports and props, before anything else. B imports them by path (until A writes them, B's build may fail; that's expected and fixed in the connect step).
| File · export | Props | What |
|---|---|---|
| `coverage-badge.jsx` · `CoverageBadge` | `{ coverage, size? }` (the `coverage` object of a visit row; null → renders nothing) | Soft badge per `COVERAGE_BADGE` (lib/domain/coverage): «مغطّاة» / «ناقصها: {kit short}» / «بتتأخر ~{n} د» / «بدون مركبة». Copy `homeCare.coverage.*`. |
| `coverage-popover.jsx` · `CoveragePopover` | `{ visit, children (trigger), onChangeVehicle, onChangePractitioner?, canChangeVehicle }` (`visit` = visit row with `coverage`) | Popover 2066:13542: the four checks ✓ / ✗ / ⏱, the Info fix «{code} فيها العدة وتوصل {eta}.», actions «غيّر الممارس» (Outline) and «غيّر المركبة» (Default). On a phone it's a Bottom Sheet. `data-tour="coverage-popover"`, change button `data-tour="coverage-change-vehicle"`. |
| `coverage-checks.jsx` · `CoverageChecks` | `{ coverage, layout: 'list' \| 'grid' }` | The four check rows (popover list; visit vehicle card 2 × 2 grid). |
| `change-vehicle-dialog.jsx` · `ChangeVehicleDialog` | `{ open, onOpenChange, visit: { id, time, patient, serviceName, serviceKey }, onDone? }` | Dialog 2079:19237. Loads `POST /api/actions/home-care/change-vehicle { id, check: true }`, then Radio group «تقدر تغطيها» + disabled «ما تقدر تغطيها» rows with reasons, the messaging note, «انقلها» → `{ id, vehicleCode }`. Toast `homeCare.toasts.vehicleChanged` (+ `Desc`) via `notify`, then `router.refresh()`. `data-tour="change-vehicle-option"` on the first can-cover Radio, `data-tour="change-vehicle-submit"` on «انقلها». |
| `kit-check-dialog.jsx` · `KitCheckDialog` | `{ open, onOpenChange, code }` | Also used from the vehicle row menu. |

The Plate is `@/components/nabdi/plate` (`<Plate number letters lettersLatin size="sm" />`). Use `vehicle.plate.latin` for `lettersLatin`.

## 3. Server reads (JSDoc in the files is the full contract)
- `@/lib/server/vehicles`: `vehiclesPage(s, { q, status, type, serviceId })`, `vehicleDetail(s, code)` (null → `notFound()`), `vehicleFormOptions(s)`, `vehicleForm(s, code)`, `ownVehicleCode(s)` (D9: the field user's `/home-care/vehicles` → redirect to `/home-care/vehicles/<own>` or `/home-care/visits`).
- `@/lib/server/homecare`:
  - every visit row has `vehicleCode`, `vehicle { code, type, plate{ letters, number, latin }, model }`, `coverage` (today only; see vehicle-views.js header: `state, missing, what, lateMin, eta, closed?, checks{ service, kit, crew, time }, kit{ name, short, contents }, report{ time, by }, lastCheck, crewName, due, fix{ code, eta, practitioner, changesPractitioner }`);
  - `homeCareToday`: `kpis.gaps { total, missing, late }`, `kpis.vehiclesOut`, `kpis.vehiclesTotal`, `vehicles[]` card rows, awaiting `suggestion.vehicle`, `kit`, `candidates[].vehicle`, `map.pins` kind `vehicle`, legend `vehicle`;
  - `visitsPage(s, { …, vehicle, coverage })`: filters `vehicle` = code | `none`, `coverage` = state | `gaps`; `facets.vehicles`, `facets.coverage`; `rights.vehicles`, `rights.changeVehicle`;
  - `visitDetail`: `vehicle` card (`code`, `type`, `plate`, `driver`, `startedAt`, `coverage`, `own`, `href`) and `rights.changeVehicle`;
  - `pracCard`: `type`, `vehicle`;
  - `planDetail` sessions: `vehicleCode`;
  - `formOptions`: `vehicles[]`.
- Kits: names come from the data (`kit.name`, `kit.short`, `kit.contents`, each `{ ar, en }`); pick by locale. Never hard-code kit names.

## 4. Actions (`POST /api/actions/home-care/<name>`; JSDoc in `src/lib/server/vehicle-actions.js`)
`add-vehicle`, `edit-vehicle`, `kit-check` (`check: true` → affected visits), `out-of-service` (`check: true` → moves), `back-in-service`, `reorder-route` (`check: true` → changes), `change-vehicle` (`check: true` → candidates). Also:
- `assign`: `check` → `vehicles[]` + `defaultVehicle`; the run takes `vehicleCode`;
- `auto-assign`: rows carry `vehicleCode`.

Every result has `toast` = a key in `homeCare.toasts` (title) plus `<key>Desc` (description). Errors are `homeCare.errors.<code>`. Out-of-service reasons are `OOS_REASONS` = maintenance · accident · other (`homeCare.vehicle.oosReason.*`).

## 5. Shared copy already in `homeCare.json`
- `tabs.vehicles`;
- `actions.{addVehicle, kitCheck, editVehicle, reorder, changeVehicle, outOfService, backInService, openVehicle}`;
- `vehicle.type.*`, `vehicle.status.*` (`maintenance` takes `{date}`), `vehicle.oosReason.*`, `vehicle.docs.*`, `vehicle.serviceChips.*`, `vehicle.driver`;
- `coverage.{covered, missing{what}, late{n}, none}`, `coverage.summary.*`, `coverage.checks.*`;
- `services.iv`, `servicesOffered.iv`;
- toasts and errors as in §4.

Everything else goes in your own message file, AR and EN, word for word from Figma.

## 6. Rules (non-negotiable)
- **Figma:** never edit Figma (read-only). Copy is Saudi Arabic, never «تم».
- **Direction:**
  - RTL with logical classes;
  - Latin digits;
  - plates, codes (HC-01, NB-HV-…), times and prices stay LTR inside Arabic (`dir="ltr"` / `<bdi>`); isolate a leading Latin code;
  - a plate never mirrors.
- **Buttons:** Arabic primary rightmost, English primary last. Outline, never ghost. No gold.
- **Controls:** DS controls only (`src/components/ui`, `src/components/nabdi`): Select, Multi-select, Checkbox, Radio, Textarea, Date Field → shared Date Picker (Hijri), Plate. No native inputs.
- **Layout and access:**
  - equal-height cards;
  - focus ring, 44 px targets, aria-labels on icon-only buttons;
  - keyboard drag and drop in Reorder.
- **Roles and branches:**
  - modular per branch and role: field = own vehicle, read-only + kit check;
  - receptionist / doctor / accountant see no vehicle UI (use `rights` from the reads);
  - never show patient contacts.
- **Responsive:**
  - 390: tables → cards; dialogs and menus → Bottom Sheets (`responsive-dialog`);
  - 768: ⋯ menu for secondary actions;
  - 1440: as drawn.
- **Pages build** (`docs/GITHUB_PAGES.md`): server code only through the store helpers; `<Link>` for links.
- **Dev server:** already running on :3400; don't start another, don't stop it.
  - Role switch: `?as=admin|coordinator|field|receptionist|doctor|accountant`.
  - Demo now: Sun 4 Rajab 1448 (2026-12-13) 10:40.
- **Shared dev data:** if you POST actions against :3400, take the e2e lock first:
  ```
  L=C:/Users/MIRO/AppData/Local/Temp/claude/s/831781336439/scratchpad/e2e.lock; until mkdir $L; do sleep 5; done
  ```
  Then reset with `curl -X POST -H "x-dev-reset: 1" http://localhost:3400/api/dev/reset` before and after, then `rmdir $L`.
- **Git:** don't commit, don't push. Main commits after review.
- **Done means:**
  - `npx eslint <your files>` is clean;
  - `npx vitest run` is green;
  - your pages render at 390 / 768 / 1440 in AR and EN, compared with the Figma nodes (Figma MCP `get_screenshot` / `get_design_context`; create your own Figma session).

Report per item: done / differs (why) / skipped, plus every Figma-vs-doc difference you hit.
