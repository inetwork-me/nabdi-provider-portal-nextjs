# DS changes mirrored in code

When the design chat changes a Nabdi DS component or a portal-local component, make the same change in code, log it here, and re-screenshot the affected routes. The DS code was copied from nabdi-supply-web fa801cb; Supply's earlier entries live in its own DS_CHANGES.md.

| Date | Figma set | Change | Code file |
|---|---|---|---|
| 2026-12-13 | Page top (all portal frames, files A/B/C) | Compact page top: no title/description block; page name = last crumb in the Portal Header; page actions on the end of the tabs row (export · secondary · primary, left→right in both languages); actions-only row when there are no tabs; 768 = primary only as a round Icon Button. Only the Dashboard keeps a compact greeting row (~52 px). Supply's page-header.jsx is unchanged. | src/components/portal/page-top.jsx |
| 2026-12-13 | Calendar Day 30:151 | Aligned to Figma: day number Regular (Medium only for Today / Selected / range ends); hover number text-accent-foreground; outside days opacity-55 muted; Today / In-range alt day and disabled days muted-foreground (was primary/80) | src/components/nabdi/calendar.jsx |
| 2026-12-13 | Booking Stepper 39:585 | Stepper gains `align="edges"` (steps hug labels, flex-1 connectors) and `onStepClick` (done steps are buttons back); backwards compatible | src/components/nabdi/stepper.jsx |
| 2026-12-13 | Dashboard Header 28:889 (Portal Header 8:1267) | Optional `statusSlot` (Bookings status pill), `accountMenu`, `searchPlaceholder`; Home crumb → `/` | src/components/nabdi/dashboard-header.jsx |
| 2026-12-13 | Offer / Product / Cart / Coupon / Quantity Stepper | Not used by the portal (no offers, no gold): removed from the portal copy of the DS | (deleted) |
| 2026-12-21 | Switch 11:68 | Figma set unchanged; Arabic product frames now use Dir=RTL instances · code already mirrored (`switch.jsx`), verified on Schedule › Booking rules (1440 + 768, AR + EN, admin + read-only doctor view), plus Schedule, Services, Settings › Bank / Channels / Clinics / Notifications (AR off = thumb right, on = thumb left, EN mirrored, same track colour per state, focus ring, disabled) | `src/components/ui/switch.jsx` (no change) |
