'use client'

// Permissions (AR 2023:3663 / 768 2023:4425 · EN 2031:14833 / 2031:15835; map Pass A "Permissions", §7.4, Q4–Q6, D4,
// D5). Crumbs «الرئيسية › بيانات المنشأة › الصلاحيات» (routes.js). Section head «الصلاحيات حسب الدور» + Outline sm
// «رجّع الافتراضي» (refresh: the draft goes back to the defaults, no confirm, no toast, Q5) + Primary sm «احفظ»
// (tick-circle → permissions-save, toast perms «تنطبق من الدخول الجاي»; disabled until a cell changes). AR order fixed:
// primary rightmost (Q6). Legend «يقدر · يشوف بس · ما يقدر» from the start (Q6). The matrix (portal PermissionsMatrix):
// a cell cycles ما يقدر → يشوف بس → يقدر; the admin column is locked. Read-only for anyone but an admin on every branch
// (D11). Info note at the end.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { PermissionKey, PermissionsMatrix } from '@/components/portal/permissions-matrix'
import { SettingsHead } from '../facility/section-head'

const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const valuesOf = (groups, pickV) => Object.fromEntries(groups.flatMap((g) => g.rows.map((r) => [r.key, { ...pickV(r) }])))

/** data: permissionsPage(s). */
export function PermissionsView({ data }) {
  const t = useTranslations('settings.permissions')
  const ts = useTranslations('settings.toasts.perms')
  const { run, pending } = useModuleAction('settings')
  const saved = React.useMemo(() => valuesOf(data.groups, (r) => r.values), [data.groups])
  const defaults = React.useMemo(() => valuesOf(data.groups, (r) => ({ ...r.defaults, admin: 'can' })), [data.groups])
  const [draft, setDraft] = React.useState(saved)
  // Back to the saved values only when they really change (a save): a refresh of the same data (the tour saving its
  // progress, another tab) must not drop the unsaved cells.
  const savedKey = JSON.stringify(saved)
  const [base, setBase] = React.useState(savedKey)
  if (base !== savedKey) {
    setBase(savedKey)
    setDraft(saved)
  }
  const changes = {}
  for (const [k, cells] of Object.entries(draft)) {
    for (const role of data.editable) {
      if (cells[role] !== saved[k]?.[role]) (changes[k] ??= {})[role] = cells[role]
    }
  }
  const dirty = Object.keys(changes).length > 0
  const isDefault = Object.entries(draft).every(([k, cells]) => data.editable.every((r) => cells[r] === defaults[k]?.[r]))

  const groups = data.groups.map((g) => ({
    key: g.key,
    label: t(`groups.${camel(g.key)}`),
    rows: g.rows.map((r) => ({ key: r.key, label: t(`actions.${camel(r.key)}`), values: r.values })),
  }))
  const roles = data.roles.map((r) => ({ key: r, locked: !data.editable.includes(r), label: t(`roles.${r}`) }))
  const levels = { can: t('legend.can'), view: t('legend.view'), none: t('legend.none') }
  const readOnly = !data.canEdit

  const save = () => run('permissions-save', { values: changes }, { success: [ts('title'), ts('body')] })

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead
        section="permissions"
        actions={{
          secondary: { icon: 'refresh', onClick: () => setDraft(defaults), disabled: isDefault || pending, readOnly },
          primary: { icon: 'tick-circle', onClick: save, disabled: !dirty || pending, loading: pending, readOnly },
        }}
      />
      <PermissionKey labels={levels} />
      {/* Wave 7 tour anchor (tour 29): the shared matrix takes no extra props, so a plain wrapper carries it. */}
      <div data-tour="permissions-matrix" className="min-w-0">
        <PermissionsMatrix
          groups={groups}
          roles={roles}
          value={draft}
          onChange={setDraft}
          readOnly={readOnly || pending}
          labels={{ action: t('colAction'), locked: t('adminLocked'), levels, cell: (action, role, level) => t('cellLabel', { action, role, level }) }}
        />
      </div>
      <Alert variant="info">
        <AlertTitle className="whitespace-normal">{t('note')}</AlertTitle>
      </Alert>
    </div>
  )
}
