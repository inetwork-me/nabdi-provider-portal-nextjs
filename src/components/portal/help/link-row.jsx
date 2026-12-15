'use client'

// Link row with a chevron (portal composition, WAVE6_MAP §9: no DS "Item" yet): FAQ rows on /help and the article list
// in the Article sheet (map §2.3 «أشهر الأسئلة» — link rows, not an accordion, Q21). Body sm text at the start, chevron
// at the end (arrow-left-2 in Arabic, arrow-right-2 in English), 44 px min height, DS Separators between rows.
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Separator } from '@/components/ui/separator'

export function LinkRows({ items, className, rowClassName }) {
  const locale = useLocale()
  return (
    <ul data-slot="link-rows" className={cn('flex flex-col', className)}>
      {items.map((it, i) => (
        <li key={it.key}>
          {i > 0 && <Separator />}
          <button
            type="button"
            onClick={it.onClick}
            className={cn(
              'flex min-h-11 w-full items-center justify-between gap-3 py-3 text-start type-body-sm text-foreground outline-none transition-colors hover:text-primary focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring',
              rowClassName,
            )}
          >
            <span className="min-w-0 flex-1">{it.label}</span>
            <Icon name={locale === 'ar' ? 'arrow-left-2' : 'arrow-right-2'} size={16} className="shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  )
}
