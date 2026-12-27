# Reviews: every flow and its tour (V1.4)

Roles from `roles.js`: reply-review = admin (all reviews), doctor `own` (their own reviews: All + Awaiting tabs);
report-review = admin (Report button, Reported tab). Removed (hidden) reviews can't be replied to or reported.

| Flow | Page / where | Roles | Tour | Notes |
|---|---|---|---|---|
| Summary (overall, aspects, replies) | /reviews «الكل» | admin, doctor | review-filters | |
| Filter by stars | «الكل» filter bar | admin, doctor | review-filters | |
| Filter by doctor / practitioner | «الكل» filter bar | admin (doctor: hidden, one practitioner) | review-filters | optional step |
| Sort | «الكل» filter bar (≥ 1024) | admin, doctor | review-filters | hidden below 1024: optional step |
| Search review text | «الكل» filter bar | admin, doctor | review-filters | |
| Filter chips / clear | «الكل» filter bar | admin, doctor | none | same chips as the services filter bar (find-service) |
| «حسب الطبيب والممارس» card | «الكل» | admin, doctor | review-filters | |
| «اعرض المزيد» | «الكل» list foot | admin, doctor | none | 8 reviews in the seed, page size 10: the button never shows |
| Reply from «الكل» («رد» → dialog) | review card | admin, doctor (own) | reply-from-list | doctor's own reviews all have replies: explained |
| Reply inline (Awaiting composer, typed) | «بانتظار الرد» | admin, doctor (own) | reply-review (core) | |
| Reply with a ready text + «بلّغ المريض» | Awaiting composer | admin, doctor (own) | quick-reply | |
| «رد» on another awaiting card (moves the composer) | «بانتظار الرد» | admin, doctor (own) | none | same composer as reply-review (core) |
| Edit a reply («عدّل الرد» / ⋯ «عدّل الرد») | review card | admin, doctor (own) | edit-reply | |
| Delete a reply (⋯ «احذف الرد») | review card | admin, doctor (own) | delete-reply | |
| Copy a review link (⋯ «انسخ الرابط») | review card | admin, doctor | copy-review-link | |
| Report a review («بلّغ» / ⋯ «بلّغ») | review card | admin | report-review (core) | |
| Reported tab: policy card | «المُبلّغ عنها» | admin | withdraw-report | |
| Withdraw a report under review | «المُبلّغ عنها» | admin | withdraw-report | |
| Reply to a declined report | «المُبلّغ عنها» | admin | reply-reported | |
| Edit the reply of a declined report | «المُبلّغ عنها» | admin | none | same Reply dialog as edit-reply |
| Deep link ?review= (notification «رد») | /reviews | admin, doctor | none | opened from Notifications; lands on the composer of reply-review (core) |

Before: 2 tours. After: 10.
