// Finance status badges (WAVE5_MAP §2.1–2.3): DS Badge soft tones from the domain maps (src/lib/domain/finance.js),
// copy from messages finance.json. Server and client safe. Each renders nothing for an unknown status.
//   Week      collecting info «قيد التجميع» · closed secondary · paying-today primary «تنصرف اليوم» · paid success «انصرفت»
//   Transfer  transferring info «قيد التحويل» · reached success
//   Line      held secondary · confirmed success «مؤكدة بالرمز» · partly-refunded warning · refunded secondary «مستردة»
//   Invoice   paid success · partly-refunded warning · refunded secondary
//   Txn       success success · recorded secondary · refund warning · failed destructive
//   Request   awaiting warning · refunding info · refunded success · declined secondary · with-nabdi info
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { INVOICE_BADGE, LINE_BADGE, REQUEST_BADGE, TRANSFER_BADGE, TXN_BADGE, WEEK_BADGE } from '@/lib/domain/finance'

function make(map, ns) {
  function StatusBadge({ status, className }) {
    const t = useTranslations(`finance.${ns}`)
    const tone = map[status]
    if (!tone) return null
    return (
      <Badge variant={tone.variant} tone={tone.tone} data-status={status} className={className}>
        {t(status)}
      </Badge>
    )
  }
  return StatusBadge
}

/** <WeekStatusBadge status="paying-today" /> */
export const WeekStatusBadge = make(WEEK_BADGE, 'weekStatus')
/** <TransferBadge status="transferring" /> */
export const TransferBadge = make(TRANSFER_BADGE, 'transferStatus')
/** <LineStatusBadge status={line.state} /> */
export const LineStatusBadge = make(LINE_BADGE, 'lineStatus')
/** <InvoiceStatusBadge status={invoice.status} /> */
export const InvoiceStatusBadge = make(INVOICE_BADGE, 'invoiceStatus')
/** <TxnStatusBadge status={txn.status} /> */
export const TxnStatusBadge = make(TXN_BADGE, 'txnStatus')
/** <RequestStatusBadge status={request.display} /> */
export const RequestStatusBadge = make(REQUEST_BADGE, 'requestStatus')
