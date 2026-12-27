# Settings: every flow and its tour (V1.4)

Roles from `roles.js` FLOWS: facility, users-permissions, booking-channels = admin · contract-bank = admin (+ accountant
read) · notification-prefs = admin (+ everyone else 'own') · pause-bookings, working-days, edit-service = admin.

| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
|---|---|---|---|---|
| Read the facility info / Nabdi preview / «شوف ملفك في نبضي» | /settings | everyone (read) | facility-read | fields disabled for non-admins |
| Edit «نبذة عنكم» and save | /settings | admin | facility (core) | |
| Edit facility type + website and save | /settings | admin | facility-contact-edit | |
| «تراجع» an unsaved edit | /settings | admin | facility-undo | nothing saved |
| Hide / show a clinic on Nabdi | /settings/clinics | admin | facility (core) | |
| Add a branch (sheet) | /settings/branches | admin | branch-add | status «بانتظار تحقق نبضي من الترخيص» |
| Row ⋯ › edit a branch | /settings/branches | admin | branch-edit | |
| Row ⋯ › pause / resume Nabdi bookings | /settings/branches | admin | branch-pause | |
| Row ⋯ › working hours (→ Schedule) | /settings/branches | admin | branch-hours | |
| Add a clinic (sheet) | /settings/clinics | admin | clinic-add | |
| Row ⋯ › edit a clinic | /settings/clinics | admin | clinic-edit | |
| Filter clinics by branch / status, «اعرض الكل» | /settings/clinics | everyone with the page | clinics-filter | URL only |
| Row ⋯ › clinic services (→ Services) | /settings/clinics | admin | clinic-services | |
| Invite a user | /settings/users | admin | users-permissions (core) | |
| Invited user: change role, resend invite | /settings/users | admin | user-invited | |
| Pause / restore a user | /settings/users | admin | user-pause-restore | |
| Permissions matrix: change a cell, «رجّع الافتراضي» | /settings/permissions | admin | permissions-edit | nothing saved |
| Read the contract, download it | /settings/contract | admin, accountant (read) | contract-read | message to the account manager explained |
| «اطلب تعديل» (support ticket) | /settings/contract | admin | contract-request | a ticket is created |
| Change the settlement account | /settings/bank | admin | contract-bank (core) | |
| Read the bank account + payment methods | /settings/bank | admin, accountant (read) | bank-read | |
| Switch a payment method off / on | /settings/bank | admin | payment-methods | |
| A branch's online booking off / on, copy link | /settings/channels | admin | booking-channels (core) | |
| A whole channel off / on in every branch | /settings/channels | admin | channel-master | |
| Own notification channels + quiet hours | /settings/notifications | everyone (own) | notification-prefs (core) | |
| Facility-wide notifications (scope) | /settings/notifications | admin | prefs-facility | |
| Quiet hours end + where notices reach you | /settings/notifications | everyone (own) | prefs-quiet-contact | |
| Settings side nav (Select below 1024) | every settings page | everyone | facility (core), users-permissions (core) | route steps on `settings-nav` |
| Profile / password from the user menu | /settings/users | admin only | none | the menu sends every role to /settings/users; non-admins bounce to /settings (app gap, reported) |

Before: 5 tours (facility, users-permissions, contract-bank, booking-channels, notification-prefs). After: 26 (+21:
facility-read, facility-contact-edit, facility-undo, branch-add, branch-edit, branch-pause, branch-hours, clinic-add,
clinic-edit, clinics-filter, clinic-services, user-invited, user-pause-restore, permissions-edit, contract-read,
contract-request, bank-read, payment-methods, channel-master, prefs-facility, prefs-quiet-contact).
