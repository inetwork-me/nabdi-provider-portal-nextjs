'use client'

// Treatment plan table (Case draft 37:18044 / EN 41:20133; sent 37:19930; WAVE2_MAP §2.7, §8.5).
// DS Table inside a bordered rounded box: header bg-muted; columns Service · Sessions (88) · Unit price (180) ·
// Subtotal (120) · remove (40, Outline icon button `trash`). Sessions and price are inline DS Inputs (LTR, Latin
// digits); under the price the line's own range «المسموح من X إلى Y» (muted; destructive + aria-invalid when out of
// range). Total row bg-muted: «إجمالي الخطة · 11 جلسة وخدمة» + amount. Locked (sent / paid / no rights): inputs
// disabled, no remove column.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatAmount, formatMoney } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { inSentence, parseQty, parseRiyals } from './case-format'

/** A local plan line → { qty, price, qtyOk, priceOk, subtotal } from its input texts. */
export function lineState(l) {
  const qty = parseQty(l.qtyText)
  const price = parseRiyals(l.priceText)
  const qtyOk = !Number.isNaN(qty)
  const priceOk = !Number.isNaN(price) && price >= l.minHalalas && price <= l.maxHalalas
  const subtotal = (qtyOk ? qty : 0) * (Number.isNaN(price) ? 0 : price)
  return { qty, price, qtyOk, priceOk, subtotal }
}

const range = (l) => ({ min: formatAmount(l.minHalalas, { decimals: 'auto' }), max: formatAmount(l.maxHalalas, { decimals: 'auto' }) })

export function PlanTable({ lines, editable, onChangeLine, onRemove, total, count }) {
  const t = useTranslations('bookings.plan')
  const locale = useLocale()
  const id = React.useId()
  return (
    <div data-tour="plan-table" className="overflow-hidden rounded-lg border border-border">
      <Table className="table-fixed">
        <colgroup>
          <col />
          <col className="w-[88px]" />
          <col className="w-[180px] max-lg:w-[150px]" />
          <col className="w-[120px] max-lg:w-[110px]" />
          {editable && <col className="w-[56px]" />}
        </colgroup>
        <TableHeader>
          <TableRow>
            <TableHead>{t('cols.service')}</TableHead>
            <TableHead>{t('cols.sessions')}</TableHead>
            <TableHead>{t('cols.price')}</TableHead>
            <TableHead>{t('cols.subtotal')}</TableHead>
            {editable && (
              <TableHead>
                <span className="sr-only">{t('cols.remove')}</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((l, i) => {
            const s = lineState(l)
            const name = pick(l.name, locale)
            const hintId = `${id}-${l.id}-hint`
            const qtyErrId = `${id}-${l.id}-qerr`
            return (
              <TableRow key={l.id} data-line={l.serviceId} className="hover:bg-transparent">
                <TableCell className="py-3 whitespace-normal">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="type-label-sm text-foreground">{name}</span>
                    {l.sub && <span className="type-caption text-muted-foreground">{pick(l.sub, locale)}</span>}
                  </div>
                </TableCell>
                <TableCell className="py-3 align-top">
                  <div className="flex flex-col gap-1 pt-2.5">
                    <Input
                      dir="ltr"
                      inputMode="numeric"
                      autoComplete="off"
                      value={l.qtyText}
                      disabled={!editable}
                      onChange={(e) => onChangeLine?.(l.id, { qtyText: e.target.value })}
                      aria-label={t('qtyLabel', { name })}
                      aria-invalid={!s.qtyOk || undefined}
                      aria-describedby={!s.qtyOk ? qtyErrId : undefined}
                      className="text-end tabular-nums"
                      data-field="qty"
                      data-tour={i === 0 ? 'plan-qty' : undefined}
                    />
                    {!s.qtyOk && (
                      <span id={qtyErrId} className="type-caption text-destructive">
                        {t('qtyError')}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="py-3 align-top">
                  <div className="flex flex-col gap-1 pt-2.5">
                    <Input
                      dir="ltr"
                      inputMode="decimal"
                      autoComplete="off"
                      value={l.priceText}
                      disabled={!editable}
                      onChange={(e) => onChangeLine?.(l.id, { priceText: e.target.value })}
                      aria-label={t('priceLabel', { name })}
                      aria-invalid={!s.priceOk || undefined}
                      aria-describedby={editable ? hintId : undefined}
                      className="text-end tabular-nums"
                      data-field="price"
                      data-tour={i === 0 ? 'plan-price' : undefined}
                    />
                    {editable && (
                      <span id={hintId} className={cn('type-caption', s.priceOk ? 'text-muted-foreground' : 'text-destructive')} data-invalid={!s.priceOk || undefined}>
                        {t('allowed', range(l))}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="py-3 type-label-sm tabular-nums">
                  <bdi>{formatMoney(s.subtotal, locale)}</bdi>
                </TableCell>
                {editable && (
                  <TableCell className="py-3">
                    <Button data-tour={i === 0 ? 'plan-remove' : undefined} variant="outline" size="icon-sm" onClick={() => onRemove?.(l)} aria-label={t('removeLabel', { name: inSentence(name, locale) })}>
                      <Icon name="trash" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            )
          })}
          <TableRow className="bg-muted hover:bg-muted">
            <TableCell colSpan={editable ? 3 : 2} className="type-label text-foreground">
              {t('total', { count, n: String(count) })}
            </TableCell>
            <TableCell colSpan={2} className="type-h4 whitespace-nowrap text-end text-foreground tabular-nums">
              <bdi>{formatMoney(total, locale)}</bdi>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}
