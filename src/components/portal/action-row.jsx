// Supply end-of-page action row (local pattern, map §6.15): at 768 the mobile Page Header keeps only the round
// primary, so the secondary actions (Edit, Pause, Decline, Record…) move to a row at the end of the page.
// Children in reading order [secondary…, primary]; the primary is visually RIGHTMOST in both languages
// (RTL reverses the row). Shown below 1024 by default (`showFrom="all"` to always show).
// Below 768 the buttons stretch to equal widths (44 px targets).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { primaryRightmost } from '@/lib/reading-order'

export function ActionRow({ className, showFrom = 'below-lg', children }) {
  const locale = useLocale()
  return (
    <div
      data-slot="action-row"
      className={cn(
        'flex flex-wrap items-center justify-end gap-2 max-md:flex-nowrap max-md:*:h-11 max-md:*:flex-1',
        showFrom === 'below-lg' && 'lg:hidden',
        className,
      )}
    >
      {primaryRightmost(children, locale)}
    </div>
  )
}
