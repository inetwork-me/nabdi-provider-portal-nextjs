'use client'

// Service detail (2020:2285 / EN 2023:9000; 768 2020:2862 / 2023:9745; map §2.9). Crumb = service name; actions-only
// row («اخفِ الخدمة» outline + «عدّل الخدمة» primary → Edit price). 4 Stat Cards (bookings this month · revenue ·
// rating · visible on), then two columns: main (Details + «متى تنحجز» side by side, equal height; Recent changes below)
// and a 360 side column with «السعر وكم يوصلك» (commission.breakdown, the range caption pinned to the bottom).
// Below lg one column: Details → Price → When it can be booked → Recent changes (heights hug).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { addDays, weekdayName } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { formatTime } from '@/lib/format'
import { Link } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { StatCard } from '@/components/nabdi/stat-card'
import { ServicesTop } from './services-top'
import { useServicesFormat } from './shared/format'

const SUNDAY = '2026-12-13'
const CH = ['nabdi', 'online', 'walkin']

/** "08:00" → «8:00 ص» / "8:00 AM". */
const hm = (v, locale) => (v ? formatTime(`2026-12-13T${v}:00+03:00`, locale) : '')

/** [0..4] → «الأحد إلى الخميس»; [6] → «السبت»; [0, 2] → «الأحد، الثلاثاء». */
function daysText(days, locale, rangeText) {
  const name = (d) => weekdayName(addDays(SUNDAY, d), locale, locale === 'ar' ? 'long' : 'short')
  if (!days.length) return ''
  const contiguous = days.every((d, i) => i === 0 || d === days[i - 1] + 1)
  if (days.length >= 3 && contiguous) return rangeText(name(days[0]), name(days[days.length - 1]))
  return days.map(name).join(locale === 'ar' ? '، ' : ', ')
}

function CardTitle({ children, id }) {
  return (
    <h2 id={id} className="type-title text-foreground">
      {children}
    </h2>
  )
}

function KV({ label, children, strong = false }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={cn('type-body-sm', strong ? 'type-label-sm text-foreground' : 'text-muted-foreground')}>{label}</dt>
      <dd className={cn('min-w-0 text-end text-foreground tabular-nums', strong ? 'type-price' : 'type-label-sm')}>
        <bdi>{children}</bdi>
      </dd>
    </div>
  )
}

export function ServiceDetailView({ data, branches }) {
  const t = useTranslations('services')
  const td = useTranslations('services.detail')
  const f = useServicesFormat()
  const { locale } = f
  const { service: s, stats, breakdown: b, range, doctors, channels, recent } = data
  // v1.2 (B 2079:27502 / EN 2083:29797): a home service lists its practitioners («مين يزور ومتى») and its kit.
  const home = (s.visitType ?? 'clinic') === 'home'
  const people = home ? (data.practitioners ?? []) : doctors
  const kits = data.kits ?? []
  const name = f.name(s.name)
  const hidden = s.visible === false
  const on = CH.filter((k) => channels[k])
  const svcBranches = (s.branchIds?.length ? s.branchIds : [s.branchId]).map((id) => branches.find((x) => x.id === id) ?? { id, name: data.branches.find((x) => x.id === id)?.name })
  const delta = stats.bookingsDelta ?? 0

  const statItems = [
    { key: 'bookings', icon: 'calendar-tick', value: String(stats.bookingsMonth ?? 0), caption: td('stats.bookingsSub', { delta: `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${Math.abs(delta)}` }) },
    { key: 'revenue', icon: 'wallet-money', value: formatAmount(stats.revenueMonthHalalas ?? 0), caption: td('stats.revenueSub') },
    {
      key: 'rating',
      icon: 'star-1',
      // Figma 2020:2285 / 2023:9000: amber star on warning-soft.
      iconTone: 'warning',
      value: stats.rating != null ? String(stats.rating) : '—',
      caption: stats.rating != null ? td('stats.ratingSub', { m: String(stats.ratingCount ?? 0) }) : td('stats.ratingNone'),
    },
    {
      key: 'visibleOn',
      icon: 'eye',
      value: hidden ? '0' : String(on.length),
      caption: hidden ? td('stats.hiddenSub') : on.map((k) => td(`stats.channel.${k}`)).join(' · '),
    },
  ]

  return (
    <>
      <ServicesTop service={s} crumbLabel={name} />
      <div data-tour="service-stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statItems.map((x) => (
          <StatCard key={x.key} label={td(`stats.${x.key}`)} icon={x.icon} iconTone={x.iconTone} value={x.value} caption={x.caption} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4 max-lg:contents">
          <div className="grid gap-4 lg:grid-cols-2 max-lg:contents">
            {/* Details */}
            <Card className="gap-4 p-6 md:p-6 max-lg:order-1" aria-labelledby="svc-details">
              <CardTitle id="svc-details">{td('details.title')}</CardTitle>
              <dl className="flex flex-col gap-3">
                <KV label={td('details.category')}>{t(`category.${s.category}`)}</KV>
                {s.nabdiSpecialty && <KV label={td('details.specialty')}>{f.name(s.nabdiSpecialty)}</KV>}
                <KV label={td('details.visitType')}>{t(`visitType.${s.visitType ?? 'clinic'}`)}</KV>
                <KV label={td('details.duration')}>{f.minutes(s.durationMin)}</KV>
                <KV label={td('details.branches')}>{f.branches(svcBranches)}</KV>
                {home && kits.length > 0 && <KV label={td('details.kits')}>{kits.map((k) => f.name(k.name)).join(locale === 'ar' ? '، ' : ', ')}</KV>}
              </dl>
              {s.description && <p className="type-body-sm text-muted-foreground">{f.name(s.description)}</p>}
            </Card>

            {/* When it can be booked */}
            <Card data-tour="service-when" className="gap-4 p-6 md:p-6 max-lg:order-3" aria-labelledby="svc-when">
              <CardTitle id="svc-when">{home ? td('availability.homeTitle') : td('availability.title')}</CardTitle>
              {people.length ? (
                <ul className="flex flex-col gap-3">
                  {people.map((d) => {
                    const days = daysText(d.days ?? [], locale, (from, to) => td('availability.range', { from, to }))
                    return (
                      <li key={d.id} className="flex items-center gap-3">
                        <Avatar initials={f.name(d.initials)} />
                        <div className="flex min-w-0 flex-col">
                          <span className="type-label text-foreground">{f.name(d.name)}</span>
                          <span className="type-caption text-muted-foreground">
                            {days ? `${days} · ${td('availability.range', { from: hm(d.from, locale), to: hm(d.to, locale) })}` : td('availability.none')}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="type-body-sm text-muted-foreground">{home ? td('availability.noPractitioners') : td('availability.noDoctors')}</p>
              )}
              {on.length > 0 && (
                <ul className="flex flex-wrap gap-2" aria-label={td('stats.visibleOn')}>
                  {on.map((k) => (
                    <li key={k}>
                      <Badge variant={k === 'nabdi' ? 'primary' : 'secondary'} tone="soft">
                        {td(`availability.channel.${k}`)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Recent changes */}
          <Card data-tour="service-recent" className="gap-4 p-6 md:p-6 max-lg:order-4" aria-labelledby="svc-recent">
            <div className="flex items-center justify-between gap-3">
              <CardTitle id="svc-recent">{td('recent.title')}</CardTitle>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/services/log?service=${encodeURIComponent(s.id)}&days=all`} data-tour="service-log-link">{td('recent.full')}</Link>
              </Button>
            </div>
            {recent.length ? (
              <ul className="flex flex-col gap-2">
                {recent.map((r) => {
                  // Figma draws the result only on price rows («تعديل السعر · طبّق على طول»); duration / text edits always
                  // apply at once, so their caption is date · person.
                  const priceRow = ['price', 'new', 'approved', 'declined', 'withdrawn'].includes(r.kind)
                  const result = priceRow ? t(`logResult.${r.result}`) : ''
                  const who = r.by === 'nabdi' ? t('log.nabdi') : f.name(r.byPerson?.name)
                  return (
                    <li key={r.id} className="flex flex-col gap-0.5 rounded-lg bg-muted px-3 py-2.5">
                      <span className="type-label-sm text-foreground">{f.logChange(r)}</span>
                      <span className="type-caption text-muted-foreground">{[f.day(r.at), who, locale === 'en' && result ? result.charAt(0).toLowerCase() + result.slice(1) : result].filter(Boolean).join(' · ')}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="type-body-sm text-muted-foreground">{td('recent.empty')}</p>
            )}
          </Card>
        </div>

        {/* Price and what you earn (v1.1 §6a.1: commission and fee rows include their 15 % VAT, so the rows add up to earn) */}
        <Card data-tour="service-pricing" className="gap-4 p-6 md:p-6 max-lg:order-2" aria-labelledby="svc-price">
          <CardTitle id="svc-price">{td('pricing.title')}</CardTitle>
          <dl className="flex flex-col gap-3">
            <KV label={td('pricing.beforeVat')}>{f.money(b.net)}</KV>
            <KV label={td('pricing.vat')}>{f.money(b.vat)}</KV>
            <KV label={td('pricing.patient')} strong>
              {f.money(b.gross)}
            </KV>
            <KV label={td('pricing.commission')}>{f.money(-(b.commissionWithVat ?? b.commission))}</KV>
            <KV label={td('pricing.fee')}>{f.money(-(b.paymentFeeWithVat ?? b.paymentFee))}</KV>
            <div className="flex items-center justify-between gap-4 rounded-lg bg-primary-soft p-3 text-primary">
              <dt className="type-label-sm">{td('pricing.earn')}</dt>
              <dd className="type-title tabular-nums">
                <bdi>{f.money(b.earn)}</bdi>
              </dd>
            </div>
          </dl>
          <p className="mt-auto pt-2 type-caption text-muted-foreground">{td('pricing.range', { min: locale === 'ar' ? f.amount(range.min) : f.money(range.min), max: locale === 'ar' ? f.money(range.max, { inline: true }) : f.amount(range.max) })}</p>
        </Card>
      </div>
    </>
  )
}
