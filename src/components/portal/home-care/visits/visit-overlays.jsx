'use client'

// One Substitute dialog + one Cancel visit alert + one Change vehicle dialog (v1.2, builder A's shared dialog) for the
// whole Visits list. Row menus / coverage popovers call useVisitOverlays().substitute(row) / .cancel(row) /
// .changeVehicle(row). `initialChangeVehicle` (a visit row) opens Change vehicle on load: the ?changeVehicle=<id>
// notification deep link; closing it drops the param from the URL.
import * as React from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { CancelVisitAlert, SubstituteDialog } from '@/components/portal/home-care/visit'
import { ChangeVehicleDialog } from '@/components/portal/home-care/vehicles/change-vehicle-dialog'

const Ctx = React.createContext({ substitute: () => {}, cancel: () => {}, changeVehicle: () => {} })

export const useVisitOverlays = () => React.useContext(Ctx)

/** The slim visit Change vehicle needs ({ id, time, patient, serviceName, serviceKey }). */
export const vehicleVisit = (row) => (row ? { id: row.id, time: row.time, patient: row.patient, serviceName: row.serviceName, serviceKey: row.serviceKey } : null)

export function VisitOverlaysProvider({ children, initialChangeVehicle = null }) {
  const [state, setState] = React.useState(() => (initialChangeVehicle ? { kind: 'changeVehicle', row: initialChangeVehicle } : { kind: null, row: null }))
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const value = React.useMemo(
    () => ({
      substitute: (row) => setState({ kind: 'substitute', row }),
      cancel: (row) => setState({ kind: 'cancel', row }),
      changeVehicle: (row) => setState({ kind: 'changeVehicle', row }),
    }),
    [],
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
