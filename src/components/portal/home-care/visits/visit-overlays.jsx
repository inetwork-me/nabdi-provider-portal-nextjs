'use client'

// One Substitute dialog + one Cancel visit alert + one Change vehicle dialog (v1.2, builder A's shared dialog) for the
// whole Visits list. Row menus / coverage popovers call useVisitOverlays().substitute(row) / .cancel(row) /
// .changeVehicle(row). `initialChangeVehicle` (a visit row) opens Change vehicle on load: the ?changeVehicle=<id>
// notification deep link; closing it drops the param from the URL.
// .assign(row) (awaiting visits, code-side addition): fetches the Assign dialog's row (POST assign { check, row }) and
// opens Dispatch's AssignDialog with it.
import * as React from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { CancelVisitAlert, SubstituteDialog } from '@/components/portal/home-care/visit'
import { ChangeVehicleDialog } from '@/components/portal/home-care/vehicles/change-vehicle-dialog'
import { AssignDialog } from '@/components/portal/home-care/dispatch/assign-dialog'
import { useModuleAction } from '@/hooks/use-module-action'

const Ctx = React.createContext({ substitute: () => {}, cancel: () => {}, changeVehicle: () => {}, assign: () => {} })

export const useVisitOverlays = () => React.useContext(Ctx)

/** The slim visit Change vehicle needs ({ id, time, patient, serviceName, serviceKey }). */
export const vehicleVisit = (row) => (row ? { id: row.id, time: row.time, patient: row.patient, serviceName: row.serviceName, serviceKey: row.serviceKey } : null)

export function VisitOverlaysProvider({ children, initialChangeVehicle = null }) {
  const [state, setState] = React.useState(() => (initialChangeVehicle ? { kind: 'changeVehicle', row: initialChangeVehicle } : { kind: null, row: null }))
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const { check } = useModuleAction('homeCare')
  const [assign, setAssign] = React.useState({ row: null, open: false })
  const value = React.useMemo(
    () => ({
      substitute: (row) => setState({ kind: 'substitute', row }),
      cancel: (row) => setState({ kind: 'cancel', row }),
      changeVehicle: (row) => setState({ kind: 'changeVehicle', row }),
      assign: async (row) => {
        try {
          const r = await check('assign', { id: row.id, check: true, row: true })
          if (r?.row) setAssign({ row: r.row, open: true })
        } catch {
          // A failed read leaves the visit as it was (the row stays in the list).
        }
      },
    }),
    [check],
  )
  // Keep the row while the overlay animates out.
  const close = (o) => {
    if (o) return
    setState((s) => ({ ...s, kind: null }))
    if (search?.get('changeVehicle')) {
      const sp = new URLSearchParams(search.toString())
      sp.delete('changeVehicle')
      const qs = sp.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    }
  }
  return (
    <Ctx.Provider value={value}>
      {children}
      {assign.row && <AssignDialog key={assign.row.id} row={assign.row} open={assign.open} onClose={() => setAssign((a) => ({ ...a, open: false }))} />}
      {state.row && (
        <>
          <SubstituteDialog visit={state.row} open={state.kind === 'substitute'} onOpenChange={close} />
          <CancelVisitAlert visit={state.row} open={state.kind === 'cancel'} onOpenChange={close} />
          <ChangeVehicleDialog visit={vehicleVisit(state.row)} open={state.kind === 'changeVehicle'} onOpenChange={close} />
        </>
      )}
    </Ctx.Provider>
  )
}
