'use client'

// «ملخص الحجز» / Booking summary (29:9824 side card, EN 35:21122): patient (Avatar + name + «رقم الملف 208114»),
// Separator, key/value rows (الخدمة · الطبيب · الموعد · السعر; label muted at the start, value Label at the end),
// then the DS Select «طريقة الحجز» (نبضي / أونلاين / حضوري) and the Textarea «ملاحظة للطبيب (اختياري)».
// Shown on every step; rows fill in as the steps are done («—» until then).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { Card } from '@/components/ui/card'
import { Avatar } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { slotLabel } from './booking-format'

export const CHANNELS = ['nabdi', 'online', 'walkin']

export function BookingSummaryCard({ patient, service, doctor, date, time, channel, onChannel, note, onNote }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking')
  const tc = useTranslations('bookings.channel')
  const id = React.useId()
  const rows = [
    ['service', service ? t('summary.serviceLine', { service: pick(service.name, locale), minutes: service.durationMin }) : null],
    ['doctor', doctor ? pick(doctor.name, locale) : null],
    ['time', date && time ? slotLabel(date, time, locale) : null],
    ['price', service ? formatMoney(service.priceHalalas, locale, { decimals: 'auto' }) : null],
  ]
  return (
    <Card className="gap-4 md:p-6">
      <h2 className="type-title text-foreground">{t('summary.title')}</h2>
      <div className="flex min-h-10 items-center gap-3">
        {patient ? (
          <>
            <Avatar initials={pick(patient.initials, locale)} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate type-label text-foreground">{pick(patient.name, locale)}</span>
              <span className="type-caption tabular-nums text-muted-foreground">{t('patient.fileNo', { no: patient.fileNo })}</span>
            </div>
          </>
        ) : (
          <span className="type-body-sm text-muted-foreground">{t('summary.noPatient')}</span>
        )}
      </div>
      <Separator />
      <dl className="flex flex-col gap-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline justify-between gap-4">
            <dt className="type-body-sm text-muted-foreground">{t(`summary.${k}`)}</dt>
            <dd className="text-end type-label-sm text-foreground">
              <bdi>{v ?? '—'}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-ch`}>{t('summary.channel')}</Label>
        <Select value={channel} onValueChange={onChannel}>
          <SelectTrigger id={`${id}-ch`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CHANNELS.map((c) => (
              <SelectItem key={c} value={c}>
                {tc(c)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-note`}>{t('summary.note')}</Label>
        <Textarea id={`${id}-note`} value={note} maxLength={1000} onChange={(e) => onNote(e.target.value)} placeholder={t('summary.notePlaceholder')} className="min-h-24" />
      </div>
    </Card>
  )
}
