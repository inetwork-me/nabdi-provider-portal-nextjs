'use client'

// Permissions matrix (composition C3b; Settings › Users & permissions › Permissions, file C 2023:3663 / 768 2023:4425).
// DS Table inside a rounded-xl bordered card: «الإجراء» column (~250) at the start, then 6 equal centred role columns;
// the admin column carries a `lock` 14 and is not editable. Group rows bg-muted/50 Label sm semibold.
// Cell = icon button (20 icon, 44 px target below md) that cycles none → view → can → none:
// «ما يقدر» `minus-cirlce` muted · «يشوف بس» `eye` primary · «يقدر» `tick-circle` success.
// 768: same 7 columns, role heads in Caption, action labels wrap (container query @container/perms).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

export const PERMISSION_LEVELS = {
  none: { icon: 'minus-cirlce', tone: 'text-muted-foreground', label: { ar: 'ما يقدر', en: 'No access' } },
  view: { icon: 'eye', tone: 'text-primary', label: { ar: 'يشوف بس', en: 'View only' } },
  can: { icon: 'tick-circle', tone: 'text-success', label: { ar: 'يقدر', en: 'Can do' } },
}
const NEXT = { none: 'view', view: 'can', can: 'none' }

/** The six portal roles. «المنسّق» (Figma reads «المنشق», a typo). */
export const PORTAL_ROLES = [
  { key: 'admin', locked: true, label: { ar: 'المدير', en: 'Admin' } },
  { key: 'reception', label: { ar: 'الاستقبال', en: 'Reception' } },
  { key: 'doctor', label: { ar: 'الطبيب', en: 'Doctor' } },
  { key: 'coordinator', label: { ar: 'المنسّق', en: 'Coordinator' } },
  { key: 'field', label: { ar: 'الميداني', en: 'Field staff' } },
  { key: 'accountant', label: { ar: 'المحاسب', en: 'Accountant' } },
]

const T = {
  action: { ar: 'الإجراء', en: 'Action' },
  locked: { ar: 'صلاحيات المدير كاملة وما تتعدل', en: "Admin has full access and can't be changed" },
}

/**
 * Legend (Permissions 2023:3663): «يقدر · يشوف بس · ما يقدر» from the logical start in both languages (Wave 6 Q6: the
 * AR drawing reverses it). labels: { can, view, none } (message copy); defaults to the built-in words.
 */
export function PermissionKey({ labels, className }) {
  const locale = useLocale()
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1', className)}>
      {['can', 'view', 'none'].map((k) => (
        <li key={k} className="flex items-center gap-1.5 type-caption text-muted-foreground">
          <Icon name={PERMISSION_LEVELS[k].icon} size={16} className={PERMISSION_LEVELS[k].tone} aria-hidden="true" />
          {labels?.[k] ?? PERMISSION_LEVELS[k].label[locale]}
        </li>
      ))}
    </ul>
  )
}

/**
 * groups: [{ key, label, rows: [{ key, label, values: { [roleKey]: 'can'|'view'|'none' } }] }].
 * roles (default PORTAL_ROLES, labels {ar,en}). value: { [rowKey]: { [roleKey]: level } } overrides (controlled),
 * onChange(nextValue). readOnly: no buttons. Locked roles always show their own value.
 * labels (Wave 6, message copy): { action, locked, levels: { can, view, none }, cell(action, role, level) }; each falls
 * back to the built-in words.
 */
export function PermissionsMatrix({ groups = [], roles = PORTAL_ROLES, value, onChange, readOnly = false, labels, className }) {
  const locale = useLocale()
  const levelLabel = (lvl) => labels?.levels?.[lvl] ?? PERMISSION_LEVELS[lvl].label[locale]
  const roleLabel = (r) => (typeof r.label === 'string' ? r.label : r.label[locale])
  const [inner, setInner] = React.useState({})
  const state = value ?? inner
  const levelOf = (row, role) => state[row.key]?.[role.key] ?? row.values?.[role.key] ?? 'none'
  const setLevel = (row, role, lvl) => {
    const next = { ...state, [row.key]: { ...state[row.key], [role.key]: lvl } }
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  return (
    <div data-slot="permissions-matrix" className={cn('@container/perms overflow-hidden rounded-xl border border-border bg-card', className)}>
      <table className="-mb-px w-full table-fixed border-collapse type-body-sm">
        <colgroup>
          <col className="w-[250px] @max-3xl/perms:w-[150px]" />
          {roles.map((r) => (
            <col key={r.key} />
          ))}
        </colgroup>
        <thead>
          <tr className="h-11 border-b border-border bg-muted/50">
            <th scope="col" className="px-4 text-start type-label-sm font-medium text-muted-foreground @max-3xl/perms:type-caption">
              {labels?.action ?? T.action[locale]}
            </th>
            {roles.map((r) => (
              <th key={r.key} scope="col" className="px-1 text-center type-label-sm font-medium text-muted-foreground @max-3xl/perms:type-caption">
                <span className="inline-flex items-center justify-center gap-1" title={r.locked ? (labels?.locked ?? T.locked[locale]) : undefined}>
                  {r.locked && <Icon name="lock" size={14} aria-label={labels?.locked ?? T.locked[locale]} />}
                  {roleLabel(r)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.key}>
            <tr className="border-b border-border bg-muted/50">
              <th scope="colgroup" colSpan={roles.length + 1} className="h-10 px-4 text-start type-label-sm font-semibold text-foreground">
                {g.label}
              </th>
            </tr>
            {g.rows.map((row) => (
              <tr key={row.key} className="border-b border-border">
                <th scope="row" className="h-[49px] px-4 py-2 text-start font-normal text-foreground @max-3xl/perms:px-3">
                  {row.label}
                </th>
                {roles.map((r) => {
                  const lvl = levelOf(row, r)
                  const L = PERMISSION_LEVELS[lvl]
                  const name = labels?.cell ? labels.cell(row.label, roleLabel(r), levelLabel(lvl)) : `${row.label} · ${roleLabel(r)}: ${levelLabel(lvl)}`
                  if (readOnly || r.locked)
                    return (
                      <td key={r.key} className="text-center">
                        <span className="inline-flex size-8 items-center justify-center" role="img" aria-label={name}>
                          <Icon name={L.icon} size={20} className={L.tone} />
                        </span>
                      </td>
                    )
                  return (
                    <td key={r.key} className="text-center">
                      <button
                        type="button"
                        aria-label={name}
                        onClick={() => setLevel(row, r, NEXT[lvl])}
                        className="inline-flex size-8 items-center justify-center rounded-full outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:size-11"
                      >
                        <Icon name={L.icon} size={20} className={L.tone} />
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}
