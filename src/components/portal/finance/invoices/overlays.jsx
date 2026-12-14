'use client'

// Invoice overlays shared by the Invoices tab (row send icon + row ⋯ menu) and the Invoice detail page top:
//   send(invoice)   → Send invoice dialog (send.jsx)
//   refund(invoice) → Refund dialog (payments/refund-dialog.jsx)
// invoice: { id, patient { name, sex, channels }, totalHalalas, sends? | sentChannels? }.
import * as React from 'react'
import { RefundDialog } from '@/components/portal/finance/payments/refund-dialog'
import { SendInvoiceDialog } from './send'

const Ctx = React.createContext(null)

export function InvoiceOverlaysProvider({ children }) {
  const [state, setState] = React.useState({ kind: null, invoice: null })
  const api = React.useMemo(
    () => ({
      send: (invoice) => setState({ kind: 'send', invoice }),
      refund: (invoice) => setState({ kind: 'refund', invoice }),
    }),
    [],
  )
  const close = (o) => !o && setState((s) => ({ ...s, kind: null }))
  return (
    <Ctx.Provider value={api}>
      {children}
      <SendInvoiceDialog invoice={state.invoice} open={state.kind === 'send'} onOpenChange={close} />
      <RefundDialog invoice={state.invoice} open={state.kind === 'refund'} onOpenChange={close} />
    </Ctx.Provider>
  )
}

export function useInvoiceOverlays() {
  return React.useContext(Ctx)
}
