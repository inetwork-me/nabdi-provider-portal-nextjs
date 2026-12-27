# Finance: every flow and its tour (V1.4)

Roles from `roles.js` FLOWS: settlement / refund / reports = admin, accountant · invoices = admin, receptionist, accountant.

| Flow | Page / where | Roles (from roles.js + the page's own checks) | Tour | Notes |
|---|---|---|---|---|
| Read the four settlement numbers + «كيف يدفع المرضى» | /finance | admin, accountant | settlement-overview | read only |
| «كل التسويات» / back to the last 6 weeks | /finance | admin, accountant | settlement-overview | URL only |
| Download a week's PDF from the list | /finance | admin, accountant | settlement (core) | |
| Bank card (whole-hospital) | /finance | admin (all branches), accountant | settlement (core) | optional step for branch-scoped admins |
| Open a closed week | /finance → /finance/settlements/:week | admin, accountant | settlement-detail, settlement (core) | |
| Read a week: stats, sessions, breakdown, transfer | /finance/settlements/:week | admin, accountant | settlement-detail | |
| Download the week's PDF (page action) | /finance/settlements/:week | admin, accountant | settlement-detail | print view |
| Open a session's invoice from the week | /finance/settlements/:week | admin, accountant (+ invoices) | settlement-detail | `needs: 'invoices'` |
| «بلّغ عن مشكلة» on a week (issue dialog) | /finance/settlements/:week | admin, accountant | settlement (core) | |
| Search invoices | /finance/invoices | admin, receptionist, accountant | invoices-search | |
| Filter by period / status / method, Reset | /finance/invoices | admin, receptionist, accountant | invoices-search | method filter lives in the Filters sheet below 1024 (optional step) |
| Send an invoice from the row | /finance/invoices | admin, receptionist, accountant | invoice-send-row | a send is recorded |
| Row ⋯ › download PDF / open | /finance/invoices | admin, receptionist, accountant | invoice-pdf-row | |
| Row ⋯ › full refund | /finance/invoices | admin, accountant | refund-full-row | credit note |
| Open an invoice, read payment, print, PDF | /finance/invoices/:invoice | admin, receptionist, accountant | invoice-detail | |
| Send to patient (Send-to-patient block) | /finance/invoices/:invoice | admin, receptionist, accountant | invoices (core) | |
| «أرسل للمريض» page action (send dialog) | /finance/invoices/:invoice | admin, receptionist, accountant | invoice-send-dialog | |
| Partial refund from an invoice | /finance/invoices/:invoice | admin, accountant | refund (core) | |
| Approve a refund request | /finance/payments | admin, accountant | refund (core) | |
| Decline a refund request (reason + message) | /finance/payments | admin, accountant | refund-decline | |
| Read payments, change period, open the invoice behind one | /finance/payments | admin, receptionist, accountant | payments-list | |
| Download a one-format statement card | /finance/statements | admin, accountant | statement-card | |
| Download a two-format card (dialog, Excel) | /finance/statements | admin, accountant | statement-card | |
| «حمّل كشف» dialog: type, period, branch, format | any Finance tab | admin, accountant | statement-custom, reports (core) | |
| Revenue by service / by channel, another month | /finance/statements | admin, accountant | revenue-charts, reports (core) | URL only |
| Print view of a PDF (browser print) | /print/* | — | none | the browser's own print dialog; a tour can't follow it |

Before: 4 tours (settlement, invoices, refund, reports). After: 17 (+13: settlement-overview, settlement-detail,
invoices-search, invoice-send-row, invoice-pdf-row, invoice-detail, invoice-send-dialog, refund-full-row,
refund-decline, payments-list, statement-card, statement-custom, revenue-charts).
