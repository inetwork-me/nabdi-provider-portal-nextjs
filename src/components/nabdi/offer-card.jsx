// Nabdi Offer Card (DS 36:235) — the ONE place gold appears (border-offer, offer-soft image area, Offer badge,
// Offer button). Card rounded-xl border-offer bg-card shadow-sm, no padding; flex column so cards in a row are
// equal height and the button pins to the bottom.
// Image area 150 high bg-offer-soft, 56 px icon in offer-soft-foreground (Supply uses `box`; DS default magic-star).
// Badges are positioned on LOGICAL sides (Offer solid at start, Sale solid −% at end), so they never clip when the
// card stretches (fixes the DS RTL MIN-constraint gap, map §6.6).
// Body p-4 gap-2: title (type-title), provider line (Body sm muted), PriceTag sale sm, meta with `clock`.
// Footer px-4 pb-4: Button variant offer, full width. Amounts in halalas. Points Chip: optional `points` slot.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PriceTag } from '@/components/nabdi/price-tag'

const OFFER = { ar: 'عرض', en: 'Offer' }

export function OfferCard({
  title,
  provider,
  amount,
  oldAmount,
  percent,
  meta,
  icon = 'box',
  points,
  ctaLabel,
  onCta,
  ctaProps = {},
  offerLabel,
  className,
}) {
  const locale = useLocale()
  const pct = percent ?? (oldAmount ? Math.round(((oldAmount - amount) / oldAmount) * 100) : undefined)
  return (
    <article
      data-slot="offer-card"
      className={cn('flex h-full flex-col overflow-hidden rounded-xl border border-offer bg-card shadow-sm transition-shadow hover:shadow-md', className)}
    >
      <div className="relative flex h-[150px] shrink-0 items-center justify-center bg-offer-soft text-offer-soft-foreground">
        <Icon name={icon} size={56} />
        <Badge variant="offer" tone="solid" className="absolute top-3 start-3">
          {offerLabel ?? OFFER[locale]}
        </Badge>
        {pct != null && (
          <Badge variant="sale" tone="solid" className="absolute top-3 end-3">
            <bdi dir="ltr">{`−${Math.abs(pct)}%`}</bdi>
          </Badge>
        )}
      </div>
      <div className="flex flex-col gap-2 p-4">
        <h3 className="type-title text-foreground">{title}</h3>
        {provider && <p className="type-body-sm text-muted-foreground">{provider}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <PriceTag type="sale" amount={amount} oldAmount={oldAmount} percent={pct} decimals />
          {points}
        </div>
        {meta && (
          <p className="flex items-center gap-1.5 type-body-sm text-muted-foreground">
            <Icon name="clock" size={16} />
            <span>{meta}</span>
          </p>
        )}
      </div>
      <div className="flex-1" />
      {ctaLabel && (
        <div className="px-4 pb-4">
          <Button variant="offer" className="w-full max-md:h-11" onClick={onCta} {...ctaProps}>
            {ctaLabel}
          </Button>
        </div>
      )}
    </article>
  )
}
