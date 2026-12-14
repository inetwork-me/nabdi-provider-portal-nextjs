'use client'

// Dispatch overlays of the Home care tabs (builder A): one Assign dialog and one Auto-assign dialog per page.
//   const hc = useHomeCareDispatch()  // null outside the provider (loading / error tops → actions disabled)
//   hc.openAssign(awaitingRow) · hc.openAuto()
import * as React from 'react'
import { AssignDialog } from './assign-dialog'
import { AutoAssignDialog } from './auto-assign-dialog'

const Ctx = React.createContext(null)

export const useHomeCareDispatch = () => React.useContext(Ctx)

export function DispatchProvider({ children }) {
  const [assign, setAssign] = React.useState({ row: null, open: false })
  const [auto, setAuto] = React.useState({ n: 0, open: false })
  const value = React.useMemo(() => ({ openAssign: (row) => setAssign({ row, open: true }), openAuto: () => setAuto((a) => ({ n: a.n + 1, open: true })) }), [])
  return (
    <Ctx.Provider value={value}>
      {children}
      <AssignDialog key={assign.row?.id ?? 'none'} row={assign.row} open={assign.open} onClose={() => setAssign((a) => ({ ...a, open: false }))} />
      <AutoAssignDialog key={auto.n} open={auto.open} onClose={() => setAuto((a) => ({ ...a, open: false }))} />
    </Ctx.Provider>
  )
}
