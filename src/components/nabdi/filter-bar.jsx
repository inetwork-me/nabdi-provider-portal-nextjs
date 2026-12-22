'use client'

// Nabdi Filter Bar (DS 42:695) — the data-table toolbar.
// Desktop (≥768), vertical gap 3:
//   Controls row (gap 2): Search (fills) · up to 3 slots (Select / DateField, passed as `controls`) · Reset Outline `refresh`.
//   Active row (gap 2): results Body sm muted · Filter Chips (selected, with remove) · Clear all Outline sm.
// Mobile (<768): Search + Filters Icon Button Outline (`filter`, aria-label with the count) that opens a Bottom Sheet
//   (ResponsiveDialog) with the same controls; chips scroll horizontally with an end-edge fade (mask-image, flips in RTL).
// Supply widths at 1440: search fills, Select 180, Date 200, Select 160 → give each control its width via `className`
// on the control, or `slotClassNames`. DS rule: non-date filters use a Select (Supply's "Delivers within 3 days" sits in
// the Date slot; map §6.13).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { SearchInput } from '@/components/nabdi/search-input'
import { FilterChip } from '@/components/nabdi/filter-chip'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from '@/components/nabdi/responsive-dialog'

const T = {
  reset: { ar: 'مسح الفلاتر', en: 'Clear filters' },
  clearAll: { ar: 'مسح الكل', en: 'Clear all' },
  filters: { ar: 'الفلاتر', en: 'Filters' },
  active: { ar: (n) => `${n} مفعّلة`, en: (n) => `${n} active` },
  filtersDesc: { ar: 'اختر اللي تبي تشوفه، وتنطبق الفلاتر على القائمة على طول', en: 'Pick what you want to see; filters apply to the list right away' },
  show: { ar: 'اعرض النتائج', en: 'Show results' },
  remove: { ar: 'شيل الفلتر', en: 'Remove filter' },
}

/**
 * The chips for a page's filters: one per dropdown that isn't on its default, labelled with the picked option; removing
 * a chip puts that filter back to its default. items: [{ key, value, defaultValue, options: [{ value, label }], onRemove }].
 */
export function filterChips(items) {
  return items
    .filter((i) => i.value != null && i.value !== i.defaultValue)
    .map((i) => ({ key: i.key, label: i.options?.find((o) => o.value === i.value)?.label ?? String(i.value), onRemove: i.onRemove }))
}

/**
 * search: { value, onChange, placeholder, shortcut }
 * controls: array of up to 4 nodes (Select / DateField). slotClassNames: widths per slot at desktop.
 * results: text ("248 منتج"). chips: [{ key, label, onRemove }]. onReset / onClearAll.
 * mode: 'auto' | 'desktop' | 'mobile' (showcase only).
 * breakpoint: 'md' (default, DS: desktop ≥768) | 'lg' (desktop ≥1024 — pages whose 768 frame draws the compact bar,
 *   e.g. Bookings List 18:6784).
 * labels: optional copy overrides { reset, clearAll } (e.g. the page's own "Reset filters").
 * activeCount: the number on the compact Filters button (default = chips.length; pass the non-default filters when
 *   the chips start all selected). compactChipsOnly: the compact active row shows the chips only (Bookings List 768).
 * searchRowBelowLg: between md and lg the search takes its own row and the controls sit under it (Visits EN 768 2037:8683).
 */
export function FilterBar({
  search,
  controls = [],
  slotClassNames = [],
  onReset,
  results,
  chips = [],
  onClearAll,
  mode = 'auto',
  breakpoint = 'md',
  labels,
  activeCount,
  compactChipsOnly = false,
  searchRowBelowLg = false,
  className,
}) {
  const locale = useLocale()
  const t = (k) => labels?.[k] ?? T[k][locale]
  const slots = controls.slice(0, 4)
  const count = chips.length
  const active = activeCount ?? count
  const lg = breakpoint === 'lg'
  const desktopCls = mode === 'mobile' ? 'hidden' : mode === 'desktop' ? 'flex' : lg ? 'flex max-lg:hidden' : 'flex max-md:hidden'
  const mobileCls = mode === 'mobile' ? 'flex' : mode === 'desktop' ? 'hidden' : lg ? 'flex lg:hidden' : 'flex md:hidden'
  const filtersLabel = active ? `${t('filters')} · ${T.active[locale](active)}` : t('filters')
  const searchEl = search ? (
    <SearchInput placeholder={search.placeholder} value={search.value} onChange={search.onChange} shortcut={search.shortcut ?? false} />
  ) : null

  const chipEls = chips.map((c) => (
    <FilterChip key={c.key ?? c.label} selected onRemove={c.onRemove} removeLabel={`${t('remove')}: ${c.label}`}>
      {c.label}
    </FilterChip>
  ))

  return (
    <div data-slot="filter-bar" className={cn('flex flex-col gap-3', className)}>
      {/* Desktop */}
      <div className={cn(desktopCls, 'flex-col gap-3')}>
        <div className={cn('flex items-center gap-2', searchRowBelowLg && 'max-lg:flex-wrap')}>
          <div className={cn('min-w-0 flex-1', searchRowBelowLg && 'max-lg:basis-full')}>{searchEl}</div>
          {slots.map((c, i) => (
            <div key={i} className={cn('shrink-0', searchRowBelowLg && 'max-lg:min-w-0 max-lg:flex-1 max-lg:[&_[data-slot=select-trigger]]:w-full! max-lg:[&>div]:flex-1', slotClassNames[i])}>
              {c}
            </div>
          ))}
          {onReset && (
            <Button variant="outline" onClick={onReset} className="shrink-0">
              <Icon name="refresh" size={16} />
              {t('reset')}
            </Button>
          )}
        </div>
        {(results || count > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {results && <span className="type-body-sm text-muted-foreground">{results}</span>}
            {chipEls}
            {count > 0 && onClearAll && (
              <Button variant="outline" size="sm" onClick={onClearAll}>
                {t('clearAll')}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Mobile */}
      <div className={cn(mobileCls, 'flex-col gap-3')}>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{searchEl}</div>
          <ResponsiveDialog kind="sheet" mode={mode === 'mobile' ? 'mobile' : 'auto'}>
            <SimpleTooltip label={filtersLabel}>
              <ResponsiveDialogTrigger asChild>
                <Button variant="outline" size="icon" aria-label={filtersLabel} className="relative size-11 shrink-0">
                  <Icon name="filter" size={16} />
                  {active > 0 && (
                    <span aria-hidden="true" className="absolute -top-1 -end-1 inline-flex size-5 items-center justify-center rounded-full bg-primary type-label-xs text-primary-foreground tabular-nums">
                      {active}
                    </span>
                  )}
                </Button>
              </ResponsiveDialogTrigger>
            </SimpleTooltip>
            <ResponsiveDialogContent>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{t('filters')}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>{t('filtersDesc')}</ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogBody>
                {slots.map((c, i) => (
                  <div key={i} className="w-full *:w-full">
                    {c}
                  </div>
                ))}
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter>
                {onReset && (
                  <Button variant="outline" onClick={onReset}>
                    <Icon name="refresh" size={16} />
                    {t('reset')}
                  </Button>
                )}
                <ResponsiveDialogClose asChild>
                  <Button>{t('show')}</Button>
                </ResponsiveDialogClose>
              </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </div>
        {(results || count > 0) && (
          <div className="flex items-center gap-2">
            {results && !compactChipsOnly && <span className="shrink-0 type-body-sm text-muted-foreground">{results}</span>}
            {count > 0 && (
              <div
                className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [mask-image:linear-gradient(to_right,black_80%,transparent)] [scrollbar-width:none] rtl:[mask-image:linear-gradient(to_left,black_80%,transparent)]"
              >
                {chipEls}
              </div>
            )}
            {count > 0 && onClearAll && !compactChipsOnly && (
              <Button variant="outline" size="sm" onClick={onClearAll} className="shrink-0">
                {t('clearAll')}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
