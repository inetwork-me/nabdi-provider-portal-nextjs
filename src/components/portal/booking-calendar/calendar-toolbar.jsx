'use client'

// Calendar toolbar (C2; 21:7137): one row under the tabs row. Start: Prev / Next Outline icon buttons 32
// (arrow-right-2 / arrow-left-2 in Arabic, mirrored in English) with «اليوم» Outline sm between them, then the title
// (Title). Middle: Group-by DS Select (drawn as an Outline button in AR and a Select in EN → Select).
// End: view switch = Segmented glass Tabs يوم · أسبوع · شهر.
// Narrow container (< 48rem, the 768 frame): no Group-by, `compactTitle` (Hijri only) replaces the title.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CAL_T } from './shared'

/**
 * title, compactTitle, onPrev, onNext, onToday, view ('day'|'week'|'month'), onViewChange(view),
 * groupBy: { value, onChange, options: [{ value, label }] } (optional).
 */
export function CalendarToolbar({ title, compactTitle, onPrev, onNext, onToday, view = 'day', onViewChange, groupBy, className }) {
  const locale = useLocale()
  return (
    <div data-slot="calendar-toolbar" className={cn('@container/toolbar', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <SimpleTooltip label={CAL_T.prev[locale]}>
            <Button data-tour="cal-prev" variant="outline" size="icon-sm" onClick={onPrev} aria-label={CAL_T.prev[locale]}>
              <Icon name="arrow-left-2" />
            </Button>
          </SimpleTooltip>
          <Button data-tour="cal-today" variant="outline" size="sm" onClick={onToday}>
            {CAL_T.today[locale]}
          </Button>
          <SimpleTooltip label={CAL_T.next[locale]}>
            <Button data-tour="cal-next" variant="outline" size="icon-sm" onClick={onNext} aria-label={CAL_T.next[locale]}>
              <Icon name="arrow-right-2" />
            </Button>
          </SimpleTooltip>
          <h3 className="ms-2 min-w-0 truncate type-title text-foreground" aria-live="polite">
            <span className={cn(compactTitle && '@max-3xl/toolbar:hidden')}>{title}</span>
            {compactTitle && <span className="hidden @max-3xl/toolbar:inline">{compactTitle}</span>}
          </h3>
        </div>

        {groupBy && (
          <Select value={groupBy.value} onValueChange={groupBy.onChange}>
            <SelectTrigger data-tour="cal-group" className="w-auto min-w-36 gap-3 @max-3xl/toolbar:hidden" aria-label={CAL_T.groupBy[locale]}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {groupBy.options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Tabs value={view} onValueChange={onViewChange}>
          <TabsList>
            {['day', 'week', 'month'].map((v) => (
              <TabsTrigger key={v} value={v} data-tour={`cal-view-${v}`}>
                {CAL_T.views[v][locale]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </div>
  )
}
