'use client'

// One Substitute dialog + one Cancel visit alert for the whole Visits list (builder B's overlays from
// '@/components/portal/home-care/visit'). Row menus call useVisitOverlays().substitute(row) / .cancel(row).
import * as React from 'react'
import { CancelVisitAlert, SubstituteDialog } from '@/components/portal/home-care/visit'

const Ctx = React.createContext({ substitute: () => {}, cancel: () => {} })

export const useVisitOverlays = () => React.useContext(Ctx)

export function VisitOverlaysProvider({ children }) {
  const [state, setState] = React.useState({ kind: null, row: null })
  const value = React.useMemo(
    () => ({ substitute: (row) => setState({ kind: 'substitute', row }), cancel: (row) => setState({ kind: 'cancel', row }) }),
    [],
  )
  // Keep the row while the overlay animates out.
  const close = (o) => !o && setState((s) => ({ ...s, kind: null }))
  return (
    <Ctx.Provider value={value}>
      {children}
      {state.row && (
        <>
          <SubstituteDialog visit={state.row} open={state.kind === 'substitute'} onOpenChange={close} />
          <CancelVisitAlert visit={state.row} open={state.kind === 'cancel'} onOpenChange={close} />
        </>
      )}
    </Ctx.Provider>
  )
}
