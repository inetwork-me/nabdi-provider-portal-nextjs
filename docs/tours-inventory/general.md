# General (Dashboard, notifications, Help, app shell): every flow and its tour (V1.4)

These pages have no tour module of their own: their tours use module `shell`. Dashboard tours name the flow of the
card they open (a field user has no Dashboard: `/` sends them to their visits). Shell tours (`shell: true`) are listed
under «جولات عامة» on every page.

| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
|---|---|---|---|---|
| Greeting, KPI row, today's appointments, «افتح التقويم» | / | admin, receptionist, doctor (no-show) | dashboard-read | read only |
| «حجز جديد» shortcut | / | admin, receptionist | dashboard-new-booking | the form itself: new-booking (core) |
| «سجّل حضور مريض» (code dialog) | / | admin, receptionist | dashboard-check-in | code explained, «تراجع» pressed: the code is the patient's own, so a tour can't type a valid one; checking in: check-in (core) |
| «بانتظار ردك» card, «كل الطلبات الجديدة» | / | admin, receptionist | dashboard-awaiting | |
| Accept / decline a request from the card | / | admin, receptionist | none | same action as reply-request (core) on Bookings |
| «الرعاية المنزلية اليوم», «افتح التوزيع» | / | admin, coordinator | dashboard-home-care | |
| Auto-assign from the Home care card | / | admin, coordinator | none | same as dispatch (core) |
| «الفلوس», «افتح التسويات» | / | admin, accountant | dashboard-money | |
| «التقييمات», «ردّ على التقييمات» | / | admin, doctor (own) | dashboard-reviews | |
| «الحجوزات آخر 7 أيام», «تقرير القنوات» | / | admin, accountant | dashboard-chart | |
| «يحتاج انتباهك», open an alert | / | admin (sees every kind) | dashboard-alerts | alert row optional (none on some days) |
| Set-up checklist (empty Dashboard) | / (set-up not complete) | admin | none | demo-only state (`?state=empty`); the seed is set up |
| Unread / All tabs, open a notification | /notifications | everyone | notifications-read | |
| «علّم الكل مقروء» | /notifications | everyone | notifications-mark-read | optional when nothing is unread |
| «إعدادات الإشعارات» | /notifications | everyone | notifications-settings | |
| Row action «مو أنا» / «أرسلها مرة ثانية» | /notifications | the user it's about | none | only on rare demo rows (security / invite); «مو أنا» locks the session |
| Search Help (Enter), open a result | /help | everyone | help-search | |
| Popular chips | /help | everyone | none | same article sheet as help-search |
| Topic → articles → article → «رجوع للقائمة» | /help | everyone | help-topic | |
| Top question, «أفادك المقال؟», «كلّم الدعم» → ticket | /help | everyone | help-faq | a ticket is sent; the vote is once per user (optional) |
| «افتح تذكرة»: topic, branch, problem, send | /help | everyone | help-ticket | a ticket is sent |
| «كل الجولات» / start a tour | /help | everyone | firstDay (core) | |
| Call / WhatsApp support | /help | everyone | none | leaves the app (tel: / wa.me) |
| Menu, collapse / expand, go to a page, breadcrumb | everywhere | everyone | shell-nav, firstDay (core) | collapse / expand: wide screens only (optional) |
| Branch switcher: all branches, pick a branch | header | everyone | shell-branch, firstDay (core) | «كل الفروع» only with more than one branch |
| «إدارة الفروع» | header | admin | shell-branch-manage | |
| Pause / resume Nabdi bookings | header | admin | pause-bookings (core) | |
| Language switch | header | everyone | shell-language | |
| Header search → go to a page | header (≥ 1024) | everyone | shell-search | explained below 1024 (hidden there) |
| Bell → notifications | header | everyone | firstDay (core) | |
| Account menu: notification prefs, Help | header | everyone | shell-account | |
| Account menu: «جولة سريعة» | header | everyone | shell-account (explained) | starting another tour would end this one |
| Account menu: «تسجيل الخروج» | header | everyone | shell-account (explained) | never pressed: it ends the session |
| Account menu: profile / password | header | admin only in practice | none | both go to /settings/users; non-admins bounce (app gap, reported) |

Before: 2 tours (firstDay, pause-bookings). After: 24 (+22: dashboard-read, dashboard-new-booking, dashboard-check-in,
dashboard-awaiting, dashboard-home-care, dashboard-money, dashboard-reviews, dashboard-chart, dashboard-alerts,
notifications-read, notifications-mark-read, notifications-settings, help-search, help-topic, help-faq, help-ticket,
shell-nav, shell-branch, shell-branch-manage, shell-language, shell-search, shell-account).
