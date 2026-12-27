'use client'

// Branch switcher (Shell 12:2528 / EN 13:11586): DS Dropdown Menu (w-56, p-1) opened from the provider name in the
// Sidebar / Rail header. Label «فروعك» · branch items (check on the current one, then `hospital` 16) · «كل الفروع»
// (`element-3`) · separator · «إدارة الفروع» (`setting-2`, → Settings › Branches).
// Below md it opens as the DS Bottom Sheet menu (48 rows) like every Nabdi menu; the current branch gets the check icon.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_BRANCHES } from '@/components/portal/nav-config'

export const ALL_BRANCHES = 'all'

/**
 * trigger: the element that opens it (the provider block). branches: [{ id, name:{ar,en} }].
 * value: current branch id (or 'all'). onValueChange(id). onManage: defaults to Settings › Branches.
 * showAll: hide «كل الفروع» for single-branch providers / roles tied to one branch.
 */
export function BranchSwitcher({
  trigger,
  branches = DEMO_BRANCHES,
  value = DEMO_BRANCHES[0].id,
  onValueChange,
  onManage,
  showAll = true,
  align = 'start',
  side,
}) {
  const t = useTranslations('shell.branch')
  const locale = useLocale()
  const router = useRouter()
  const desktop = useMediaQuery('(min-width: 768px)')
  const manage = onManage ?? (() => router.push('/settings/branches'))

  if (!desktop) {
    return (
      <ResponsiveMenu
        mode="mobile"
        title={t('label')}
        trigger={trigger}
        items={[
          ...branches.map((b) => ({
            key: b.id,
            label: pick(b.name, locale),
            icon: b.id === value ? 'nabdi-check' : 'hospital',
            tour: 'branch-option',
            onSelect: () => onValueChange?.(b.id),
          })),
          ...(showAll
            ? [{ key: ALL_BRANCHES, label: t('all'), icon: value === ALL_BRANCHES ? 'nabdi-check' : 'element-3', tour: 'branch-all', onSelect: () => onValueChange?.(ALL_BRANCHES) }]
            : []),
          { key: 'manage', label: t('manage'), icon: 'setting-2', separatorBefore: true, tour: 'branch-manage', onSelect: manage },
        ]}
      />
    )
  }

  const item = (id, icon, label) => (
    <DropdownMenuItem key={id} onSelect={() => onValueChange?.(id)} aria-current={id === value ? 'true' : undefined} data-tour={id === ALL_BRANCHES ? 'branch-all' : 'branch-option'}>
      {id === value && <Icon name="nabdi-check" size={16} />}
      <Icon name={icon} size={16} />
      {label}
    </DropdownMenuItem>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-56">
        <DropdownMenuLabel className="type-label-sm text-foreground">{t('label')}</DropdownMenuLabel>
        {branches.map((b) => item(b.id, 'hospital', pick(b.name, locale)))}
        {showAll && item(ALL_BRANCHES, 'element-3', t('all'))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={manage} data-tour="branch-manage">
          <Icon name="setting-2" size={16} />
          {t('manage')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
