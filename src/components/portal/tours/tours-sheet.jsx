'use client'

// «كل الجولات (N)» (Wave 7, map Q20, D8): DS Sheet from the logical end, the role's tours grouped by module
// (TOUR_MODULES order), each row = TourRow. Not drawn in Figma: built from DS parts (Sheet + Badge + Button +
// Separator + IconTile) like the Help tours card it opens from.
// TourRow is shared with the Help card: icon · title · «3 دقايق · 5 خطوات» · role badges (Q19, with the scope word for
// partial roles) · «خلصتها» badge when done · outline button «ابدأ» / «كمّل» (running) / «عيدها» (done).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ROLES, ROLE_LABELS } from '@/lib/domain/roles'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { IconTile } from '@/components/portal/icon-tile'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { roleBadges } from './tour-engine'

/** Role badges of a TourRow ({ role, scope }[] from the server). */
export function useRoleBadges() {
  const locale = useLocale()
  const t = useTranslations('tours.ui')
  return React.useCallback(
    (roles) =>
      roleBadges(roles, {
        labels: Object.fromEntries(ROLES.map((r) => [r, ROLE_LABELS[r]?.[locale] ?? r])),
        scopeWord: (s) => (t.has(`scope.${s}`) ? t(`scope.${s}`) : s),
        everyone: t('everyone'),
        allRoles: ROLES.length,
      }),
    [locale, t],
  )
}

/** row: tourCard TourRow { key, minutes, steps, roles, done, pending }. */
export function TourRow({ row, onStart, disabled, className }) {
  const t = useTranslations('help.tours')
  const tt = useTranslations('tours')
  const badges = useRoleBadges()(row.roles)
  const title = tt(`${row.key}.title`)
  const action = row.pending ? t('resume') : row.done ? t('replay') : t('start')
  return (
    <div data-tour-row={row.key} className={cn('flex min-h-11 items-start gap-3 py-3', className)}>
      <IconTile icon="video" tone={row.done ? 'success' : 'primary'} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="type-label-sm text-foreground">{title}</span>
          {row.done && (
            <Badge variant="success">
              <Icon name="tick-circle" />
              {t('done')}
            </Badge>
          )}
        </div>
        <span className="type-caption text-muted-foreground">
          {t('metaSteps', { duration: t('duration', { minutes: row.minutes }), steps: t('stepCount', { n: row.steps }) })}
        </span>
        {badges.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label={tt('ui.rolesLabel')}>
            {badges.map((b) => (
              <li key={b.key}>
                <Badge variant="secondary">{b.label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button variant="outline" size="sm" className="shrink-0" disabled={disabled} onClick={() => onStart(row.key)} aria-label={`${action} · ${title}`}>
        {action}
      </Button>
    </div>
  )
}

/** groups: tourCard.groups [{ module, tours: TourRow[] }]; total: N. */
export function ToursSheet({ open, onOpenChange, groups, total, onStart, disabled }) {
  const t = useTranslations('help.tours')
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{t('allTours', { n: String(total) })}</SheetTitle>
          <SheetDescription>{t('sheet.desc')}</SheetDescription>
        </SheetHeader>
        <SheetBody className="gap-6">
          {groups.map((g) => (
            <section key={g.module} aria-labelledby={`tours-${g.module}`} className="flex flex-col">
              <h3 id={`tours-${g.module}`} className="pb-1 type-label text-foreground">
                {t(`modules.${g.module}`)}
              </h3>
              <ul className="flex flex-col">
                {g.tours.map((row) => (
                  <li key={row.key}>
                    <Separator />
                    <TourRow row={row} onStart={onStart} disabled={disabled} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
