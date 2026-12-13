import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/money'

const FROM = { ar: 'يبدأ من', en: 'From' }

/**
 * Price Tag (Figma 8:187). Amounts in halalas. type: 'price' | 'sale' | 'from'; size: 'sm' | 'lg'.
 * Price: Price (16/24 semibold) foreground; lg = Price lg (24/32 bold).
 * Sale: price in text-sale + old price Body sm muted line-through + −% chip (bg-sale rounded-sm, Label xs).
 * From: "From" / «يبدأ من» Caption muted prefix. Numbers in <bdi> so they stay LTR inside Arabic.
 */
export function PriceTag({ type = 'price', size = 'sm', amount, oldAmount, percent, className, decimals = 'auto', ...props }) {
  const locale = useLocale()
  const money = (v) => formatMoney(v, locale, { decimals })
  const pct =
    percent ?? (type === 'sale' && oldAmount ? Math.round(((oldAmount - amount) / oldAmount) * 100) : undefined)
  const main = (
    <bdi className={cn('tabular-nums', size === 'lg' ? 'type-price-lg' : 'type-price', type === 'sale' ? 'text-sale' : 'text-foreground')}>
      {money(amount)}
    </bdi>
  )
  return (
    <span data-slot="price-tag" data-type={type} className={cn('inline-flex items-center gap-2 whitespace-nowrap', className)} {...props}>
      {type === 'from' && <span className="type-caption text-muted-foreground">{FROM[locale] ?? FROM.en}</span>}
      {main}
      {type === 'sale' && oldAmount != null && (
        <bdi className="type-body-sm tabular-nums text-muted-foreground line-through">{money(oldAmount)}</bdi>
      )}
      {type === 'sale' && pct != null && (
        <span className="rounded-sm bg-sale px-1.5 py-0.5 type-label-xs text-sale-foreground">
          <bdi>{`−${Math.abs(pct)}%`}</bdi>
        </span>
      )}
    </span>
  )
}
