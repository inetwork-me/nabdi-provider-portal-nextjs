'use client'

// Menu · Visit row (AR 2033:5244 / EN 2037:17999; map §3, rules §7.3–7.5): Outline icon button 32 (44 below 1024) →
// DropdownMenu (Bottom Sheet below 768):
//   «افتح الزيارة» (eye) → visit page · «بدّل الممارس» (arrow-swap-horizontal) → Substitute dialog ·
//   v1.2 «غيّر المركبة» (car, AR 2033:5244 / EN 2037:17999) → Change vehicle (roles with the vehicle-change flow only;
//   assigned visits) ·
//   «أرسل رابط التتبع» (send-2) → POST send-tracking-link on every available profile channel → toast link ·
//   «ألغِ الزيارة» (close-circle, destructive item per map flag) → v1.3 Cancel with options (B 2033:5250 / EN 2037:18003).
//   v1.3 a row waiting for the patient (awaiting-patient): «اسحب الاقتراح» (refresh-2) → Withdraw alert, and the cancel
//   item opens the dialog on «ألغِ الحين» (cancel-now). Suggest / cancel / withdraw: flow offer-time-visit (admin +
//   coordinator); the cancel route itself is flow dispatch (same roles).
// Items the visit's status or the role doesn't allow stay visible, disabled.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { useSendTrackingLink } from '@/components/portal/home-care/visit'
import { access } from '@/lib/domain/roles'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'
import { useVisitOverlays } from './visit-overlays'

const LIVE = ['assigned', 'on-the-way']

export function VisitRowMenu({ row, vehicles = false, tour = false }) {
  const tv = useTranslations('homeCare.visits')
  const to = useTranslations('homeCare.offers')
  const router = useRouter()
  const { role } = usePageContext()
  const overlays = useVisitOverlays()
  const link = useSendTrackingLink()

  const canSubstitute = allowed(role, { flow: 'substitute' }) && LIVE.includes(row.status) && row.substitution?.status !== 'pending'
  const canLink = (role === undefined || access(role, 'track-visit') !== 'none') && LIVE.includes(row.status)
  const canChangeVehicle = allowed(role, { flow: 'vehicle-change' }) && LIVE.includes(row.status)
  const waiting = row.status === 'awaiting-patient'
  const canCancel = allowed(role, { flow: 'dispatch' }) && allowed(role, { flow: 'offer-time-visit' }) && ['awaiting-assignment', 'awaiting-patient', ...LIVE].includes(row.status)
  // Code-side addition: an awaiting visit can be assigned from here too (same Assign dialog as Daily dispatch).
  const canAssign = allowed(role, { flow: 'dispatch' }) && row.status === 'awaiting-assignment'

  const sendLink = () => link.send(row)

  return (
    <ResponsiveMenu
      title={tv('rowMenu', { id: row.id })}
      trigger={
        <Button variant="outline" size="icon-sm" aria-label={tv('rowMenu', { id: row.id })} className="relative z-10" data-tour={tour ? 'visit-row-menu' : undefined}>
          <Icon name="more" size={16} />
        </Button>
      }
      items={[
        { key: 'open', label: tv('menu.open'), icon: 'eye', onSelect: () => router.push(`/home-care/visits/${row.id}`) },
        canAssign && { key: 'assign', tour: 'hv-assign-item', label: tv('menu.assign'), icon: 'user-add', onSelect: () => overlays.assign(row) },
        !canAssign && { key: 'substitute', label: tv('menu.changePractitioner'), icon: 'arrow-swap-horizontal', disabled: !canSubstitute, onSelect: () => overlays.substitute(row) },
        vehicles && { key: 'vehicle', label: tv('menu.changeVehicle'), icon: 'car', disabled: !canChangeVehicle, onSelect: () => overlays.changeVehicle(row) },
        { key: 'link', tour: 'hv-link-item', label: tv('menu.sendTracking'), icon: 'send-2', disabled: !canLink || link.pending, onSelect: sendLink },
        waiting && { key: 'withdraw', tour: 'hv-withdraw-item', label: to('waiting.withdraw'), icon: 'refresh-2', disabled: !canCancel, onSelect: () => overlays.withdraw(row) },
        { key: 'cancel', tour: 'hv-cancel-item', label: waiting ? to('waiting.cancelNow') : tv('menu.cancel'), icon: 'close-circle', variant: 'destructive', disabled: !canCancel, onSelect: () => overlays.cancel(row) },
      ].filter(Boolean)}
    />
  )
}
