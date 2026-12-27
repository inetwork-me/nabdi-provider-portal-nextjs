'use client'

// v1.2 Vehicle row ⋯ menu (B 2066:13422 / EN 2073:22711): «افتح المركبة» · «عدّل البيانات» · «فحص العدة» ·
// «وقّفها عن الخدمة» (destructive). A vehicle in maintenance shows «رجّعها للخدمة» instead (not drawn) and no kit
// check. Below 768 the menu is a Bottom Sheet (ResponsiveMenu). Items the role can't use are left out.
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'

/** row: vehiclesPage row. rights: vehiclesPage().rights. on: { edit, kitCheck, outOfService, backInService }(row). */
export function VehicleRowMenu({ row, rights = {}, on = {}, className }) {
  const t = useTranslations('homeCare.vehicles')
  const router = useRouter()
  const maintenance = row.status === 'maintenance'
  const items = [
    { key: 'open', label: t('menu.open'), icon: 'eye', onSelect: () => router.push(row.href) },
    rights.edit && { key: 'edit', tour: 'vehicle-edit-item', label: t('menu.edit'), icon: 'edit-2', onSelect: () => on.edit?.(row) },
    rights.kitCheck && !maintenance && { key: 'kit', label: t('menu.kitCheck'), icon: 'task-square', onSelect: () => on.kitCheck?.(row) },
    rights.outOfService &&
      (maintenance
        ? { key: 'back', tour: 'vehicle-back-item', label: t('menu.backInService'), icon: 'refresh', onSelect: () => on.backInService?.(row) }
        : { key: 'oos', tour: 'vehicle-oos-item', label: t('menu.outOfService'), icon: 'minus-cirlce', variant: 'destructive', onSelect: () => on.outOfService?.(row) }),
  ].filter(Boolean)
  // The menu renders in a portal; stop the click so it never also opens the row link.
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <ResponsiveMenu
        title={t('rowMenu', { code: row.code })}
        trigger={
          <Button variant="outline" size="icon-sm" aria-label={t('rowMenu', { code: row.code })} className={className ?? 'relative z-10'} data-tour="vehicle-row-menu" data-vehicle={row.code}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={items}
      />
    </span>
  )
}
