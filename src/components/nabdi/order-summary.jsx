'use client'

// Nabdi Order Summary (DS 37:445). Card rounded-xl border bg-card shadow-sm p-6 gap-4 (380 in the DS; fills its column).
// Title (type-title) · lines gap 2.5 (label Body sm muted / value Label sm) · discounts text-destructive with "−"
// (not `sale`: AA) · delivery "Free" in success · VAT 15% via lib/money `totals` · Separator · Total: Title + PriceTag lg
// · optional coupon slot (Input Group Coupon) · Pay Button xl full width (icon default `lock`) · secure note as a prop
// (no hard-coded Apple Pay, map §6.8). All amounts in halalas.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatMoney, formatPercent, totals as computeTotals, VAT_RATE } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { PriceTag } from '@/components/nabdi/price-tag'

const T = {
  title: { ar: 'ملخص الطلب', en: 'Order summary' },
  subtotal: { ar: 'المجموع', en: 'Subtotal' },
  discount: { ar: 'الخصم', en: 'Discount' },
  delivery: { ar: 'التوصيل', en: 'Delivery' },
  free: { ar: 'مجاني', en: 'Free' },
  vat: { ar: 'ضريبة القيمة المضافة', en: 'VAT' },
  total: { ar: 'الإجمالي مع الضريبة', en: 'Total with VAT' },
}

function Line({ label, children, valueClassName }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className={cn('type-label-sm text-foreground tabular-nums', valueClassName)}>{children}</dd>
    </div>
  )
}

/**
 * subtotal: net of the lines (halalas). discounts: [{ label, amount }] (positive halalas, shown with −).
 * delivery: halalas (0 → "Free" when showDelivery). extraLines: [{ label, value }] free-form rows after the subtotal.
 * labels: override any of T per locale, e.g. { subtotal: 'المجموع (3 منتجات)' }.
 */
export function OrderSummary({
  subtotal,
  discounts = [],
  delivery = 0,
  showDelivery = true,
  extraLines = [],
  labels = {},
  coupon,
  ctaLabel,
  ctaIcon = 'lock',
  onCta,
  ctaProps = {},
  note,
  title,
  className,
}) {
  const locale = useLocale()
  const l = (k) => labels[k] ?? T[k][locale]
  const discount = discounts.reduce((s, d) => s + d.amount, 0)
  const t = computeTotals(subtotal, { discount, delivery })
  const money = (h) => <bdi>{formatMoney(h, locale)}</bdi>

  return (
    <section data-slot="order-summary" className={cn('flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm', className)}>
      <h2 className="type-title text-foreground">{title ?? T.title[locale]}</h2>
      <dl className="flex flex-col gap-2.5">
        <Line label={l('subtotal')}>{money(t.subtotal)}</Line>
        {extraLines.map((x, i) => (
          <Line key={i} label={x.label} valueClassName={x.className}>
            {x.value}
          </Line>
        ))}
        {discounts.map((d, i) => (
          <Line key={`d${i}`} label={d.label ?? l('discount')} valueClassName="text-destructive">
            {money(-d.amount)}
          </Line>
        ))}
        {showDelivery && (
          <Line label={l('delivery')} valueClassName={delivery === 0 ? 'text-success' : undefined}>
            {delivery === 0 ? l('free') : money(delivery)}
          </Line>
        )}
        <Line label={labels.vat ?? `${T.vat[locale]} ${formatPercent(VAT_RATE * 100, { decimals: 0, locale })}`}>{money(t.vat)}</Line>
      </dl>
      <div role="separator" className="h-px bg-border" />
      <div className="flex items-center justify-between gap-4">
        <span className="type-title text-foreground">{l('total')}</span>
        <PriceTag type="price" size="lg" amount={t.total} decimals />
      </div>
      {coupon}
      {ctaLabel && (
        <Button size="xl" className="w-full" onClick={onCta} {...ctaProps}>
          {ctaIcon && <Icon name={ctaIcon} size={20} />}
          {ctaLabel}
        </Button>
      )}
      {note && <p className="text-center type-caption text-muted-foreground">{note}</p>}
    </section>
  )
}
