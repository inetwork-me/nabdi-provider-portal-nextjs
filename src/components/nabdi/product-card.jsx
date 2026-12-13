// Product card = DS Service Card (36:299) as Supply uses it on Marketplace (there is no DS Product Card, map §6.7).
// Card rounded-xl border bg-card shadow-sm p-5 gap-3, flex column, h-full → equal-height rows.
// Icon tile size-11 rounded-lg bg-primary-soft (22 px icon, primary) · title (type-title) · description Body sm muted,
// 2-line clamp · meta row (16 px muted icon + Body sm muted each) · SPACER · bottom row PriceTag From + Button sm
// pinned to the bottom (fixes the DS gap). Clickable: hover shadow-md + border-primary/40; focus ring via the title link.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { PriceTag } from '@/components/nabdi/price-tag'

/** meta: [{ icon, text }]. amount: "from" price in halalas. href: whole-card link (the CTA stays its own button). */
export function ProductCard({ icon = 'box', title, description, meta = [], amount, priceType = 'from', ctaLabel, onCta, ctaProps = {}, href, className }) {
  return (
    <article
      data-slot="product-card"
      className={cn(
        'relative flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-sm transition-[box-shadow,border-color] hover:border-primary/40 hover:shadow-md has-[a[data-card-link]:focus-visible]:ring-[3px] has-[a[data-card-link]:focus-visible]:ring-ring/50',
        className,
      )}
    >
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <Icon name={icon} size={22} />
      </span>
      <h3 className="type-title text-foreground">
        {href ? (
          <Link href={href} data-card-link="" className="outline-none after:absolute after:inset-0 after:rounded-xl">
            {title}
          </Link>
        ) : (
          title
        )}
      </h3>
      {description && <p className="line-clamp-2 type-body-sm text-muted-foreground">{description}</p>}
      {meta.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {meta.map((m, i) => (
            <li key={i} className="flex items-center gap-1 type-body-sm text-muted-foreground">
              {m.icon && <Icon name={m.icon} size={16} />}
              <span>{m.text}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex-1" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {amount != null && <PriceTag type={priceType} amount={amount} decimals />}
        {ctaLabel && (
          <Button size="sm" className="relative z-10 max-md:h-11" onClick={onCta} {...ctaProps}>
            {ctaLabel}
          </Button>
        )}
      </div>
    </article>
  )
}
