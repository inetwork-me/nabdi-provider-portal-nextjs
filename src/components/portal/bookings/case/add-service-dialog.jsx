'use client'

// Add service dialog (38:19747 / EN 41:25649, WAVE2_MAP §3.2). DS Dialog (Bottom Sheet below md):
//   Title «أضف خدمة للخطة» · description «من خدماتك المعتمدة في نبضي.» · SearchInput · RadioGroup of ChoiceRows
//   (name + «45 دقيقة · 180 ر.س») · separator · 2 Inputs side by side: «عدد الجلسات» + «سعر الجلسة (ر.س)» with the
//   service's own range hint «المسموح من 160 إلى 200» (destructive + aria-invalid outside it) · «الإجمالي» row.
//   Footer «تراجع» · «أضف للخطة» (disabled until a service is picked and the numbers are valid).
// The catalog comes from servicesFor(session) (server); the search matches name or group, AR or EN, like the server.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatAmount, formatMoney } from '@/lib/money'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { RadioGroup } from '@/components/ui/radio-group'
import { Field, FieldLabel } from '@/components/ui/field'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { SearchInput } from '@/components/nabdi/search-input'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { parseQty, parseRiyals, riyalsText } from './case-format'

const matches = (svc, q) => {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  return [svc.name, svc.group].some((x) => x && (x.ar.includes(q.trim()) || x.en.toLowerCase().includes(needle)))
}

/** onAdd({ service, qty, priceHalalas }) → Promise<boolean> (true closes the dialog). */
export function AddServiceDialog({ open, onOpenChange, services = [], onAdd, pending }) {
  const t = useTranslations('bookings.dialogs.addService')
  const tp = useTranslations('bookings.plan')
  const locale = useLocale()
  const id = React.useId()
  const [q, setQ] = React.useState('')
  const [svcId, setSvcId] = React.useState('')
  const [qtyText, setQtyText] = React.useState('1')
  const [priceText, setPriceText] = React.useState('')

  const reset = () => {
    setQ('')
    setSvcId('')
    setQtyText('1')
    setPriceText('')
  }
  const handleOpenChange = (next) => {
    if (!next) reset()
    onOpenChange?.(next)
  }

  const list = services.filter((s) => matches(s, q))
  const svc = services.find((s) => s.id === svcId) ?? null
  const qty = parseQty(qtyText)
  const price = parseRiyals(priceText)
  const qtyOk = !Number.isNaN(qty)
  const priceOk = svc ? !Number.isNaN(price) && price >= svc.minHalalas && price <= svc.maxHalalas : true
  const subtotal = svc && qtyOk && !Number.isNaN(price) ? qty * price : 0
  const canAdd = Boolean(svc) && qtyOk && priceOk && !pending

  const pickService = (v) => {
    setSvcId(v)
    const s = services.find((x) => x.id === v)
    if (s) setPriceText(riyalsText(s.priceHalalas))
  }

  const submit = async () => {
    if (!canAdd) return
    const ok = await onAdd?.({ service: svc, qty, priceHalalas: price })
    if (ok) handleOpenChange(false)
  }

  const hint = svc
    ? tp('allowed', { min: formatAmount(svc.minHalalas, { decimals: 'auto' }), max: formatAmount(svc.maxHalalas, { decimals: 'auto' }) })
    : null

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-5">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} shortcut={false} />
          <div className="max-h-[248px] overflow-y-auto pe-1" role="region" aria-label={t('services')} tabIndex={-1}>
            {list.length ? (
              <RadioGroup data-tour="addservice-list" value={svcId} onValueChange={pickService} aria-label={t('services')} className="gap-3">
                {list.map((s) => (
                  <ChoiceRow
                    key={s.id}
                    control="radio"
                    value={s.id}
                    label={pick(s.name, locale)}
                    description={
                      <bdi>
                        {t('meta', { duration: s.durationMin, price: formatMoney(s.priceHalalas, locale, { decimals: 'auto', inline: true }) })}
                      </bdi>
                    }
                  />
                ))}
              </RadioGroup>
            ) : (
              <p className="py-4 text-center type-body-sm text-muted-foreground">{t('noResults')}</p>
            )}
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!qtyOk || undefined}>
              <FieldLabel htmlFor={`${id}-qty`}>{t('qty')}</FieldLabel>
              <Input
                id={`${id}-qty`}
                dir="ltr"
                inputMode="numeric"
                autoComplete="off"
                value={qtyText}
                onChange={(e) => setQtyText(e.target.value)}
                aria-invalid={!qtyOk || undefined}
                aria-describedby={!qtyOk ? `${id}-qerr` : undefined}
                className="text-end tabular-nums"
              />
              {!qtyOk && (
                <span id={`${id}-qerr`} className="type-caption text-destructive">
                  {tp('qtyError')}
                </span>
              )}
            </Field>
            <Field data-invalid={!priceOk || undefined}>
              <FieldLabel htmlFor={`${id}-price`}>{t('price')}</FieldLabel>
              <Input
                id={`${id}-price`}
                dir="ltr"
                inputMode="decimal"
                autoComplete="off"
                value={priceText}
                disabled={!svc}
                onChange={(e) => setPriceText(e.target.value)}
                aria-invalid={!priceOk || undefined}
                aria-describedby={hint ? `${id}-hint` : undefined}
                className="text-end tabular-nums"
              />
              {hint && (
                <span id={`${id}-hint`} className={cn('type-caption', priceOk ? 'text-muted-foreground' : 'text-destructive')}>
                  {hint}
                </span>
              )}
            </Field>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="type-body-sm text-muted-foreground">{t('total')}</span>
            <bdi className="type-h4 tabular-nums text-foreground" data-slot="add-service-total">
              {formatMoney(subtotal, locale)}
            </bdi>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="addservice-confirm" onClick={submit} disabled={!canAdd} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
