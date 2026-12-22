'use client'

// v1.2 «المركبات اليوم» / "Vehicles today" card (Daily dispatch AR 2076:18931 in 2025:54 · 768 2025:1151 · EN 2037:5402 /
// 2037:6738; brief §7.4, map §2.8). Side column at 1440 (after Practitioners); after Practitioners at 768 too.
// Head: title + Outline sm «كل المركبات» → Vehicles tab. Rows (gap 12, each a link to the vehicle detail):
//   Plate sm (start) · «HC-01 · crew» (Label) + meta (Caption: «3 من 6 · التالية 4:00 م» / «· عند {patient}» / amber
//   «· ناقصها {kit}» / «لين 8 رجب · بدون طاقم») + load bar (full width, fill from the start) · status badge (end).
// Crew: AR full name, a pair «ماجد وريما»; EN first name, a pair "Majed +1"; no crew → the vehicle type («HC-05 · إسعاف»).
// Data: homeCareToday().vehicles (server computes every count). Plates and codes never mirror (Plate is dir=ltr).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatHijri } from '@/lib/dates'
import { Link } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Plate } from '@/components/nabdi/plate'
import { LoadTrack } from '@/components/portal/home-care/shared'
import { VehicleStatusBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { firstName, ltr, useHomeCareFormat } from './format'

function useVehicleLines() {
  const t = useTranslations('homeCare')
  const tv = useTranslations('homeCare.dispatch.vehicles')
  const f = useHomeCareFormat()
  const crew = (v) => {
    const c = v.crew ?? []
    if (!c.length) return t(`vehicle.type.${v.type}`)
    const name = (p) => (f.locale === 'ar' ? f.name(p.name) : firstName(p.name, f.locale))
    if (c.length === 1) return name(c[0])
    return tv('crewPair', { a: firstName(c[0].name, f.locale), b: firstName(c[1].name, f.locale) })
  }
  const meta = (v) => {
    const load = { n: String(v.load?.count ?? 0), max: String(v.load?.of ?? '–') }
    if (v.outOfService || v.status === 'maintenance') {
      const date = v.outOfService?.until ? formatHijri(v.outOfService.until, f.locale, { year: false }) : '–'
      return { text: (v.crew ?? []).length ? tv('maintenanceCrew', { date }) : tv('maintenance', { date }) }
    }
    if (v.missingKit) return { text: tv('missing', { ...load, kit: f.name(v.missingKit.short ?? v.missingKit.name) }), amber: true }
    if (v.current) return { text: tv('atVisit', { ...load, patient: firstName(v.current.patient?.name, f.locale) }) }
    if (v.next) return { text: tv('next', { ...load, time: f.time(v.next.time) }) }
    return { text: tv('meta', load) }
  }
  return { crew, meta }
}

function VehicleRow({ v }) {
  const tv = useTranslations('homeCare.dispatch.vehicles')
  const lines = useVehicleLines()
  const m = lines.meta(v)
  const showLoad = v.status !== 'maintenance' && v.load?.of
  return (
    <li>
      <Link
        href={`/home-care/vehicles/${v.code}`}
        aria-label={tv('open', { code: v.code })}
        data-vehicle={v.code}
        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-0.5 outline-none max-md:min-h-11 transition-colors hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {v.plate && <Plate size="sm" number={v.plate.number} letters={v.plate.letters} lettersLatin={v.plate.latin} />}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="break-words type-label text-foreground">
            {ltr(v.code)} · {lines.crew(v)}
          </span>
          <span className={cn('truncate type-caption', m.amber ? 'text-warning-soft-foreground' : 'text-muted-foreground')}>{m.text}</span>
          {showLoad ? <LoadTrack value={(v.load.count ?? 0) / v.load.of} aria-hidden="true" className="h-1.5" /> : null}
        </span>
        <VehicleStatusBadge status={v.status} short className="shrink-0" />
      </Link>
    </li>
  )
}

export function VehiclesTodayCard({ rows, className }) {
  const tv = useTranslations('homeCare.dispatch.vehicles')
  return (
    <Card data-tour="dispatch-vehicles" className={cn('gap-3 md:p-6', className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{tv('title')}</h2>
        <Button variant="outline" size="sm" asChild>
          <Link href="/home-care/vehicles">{tv('all')}</Link>
        </Button>
      </div>
      {rows.length ? (
        <ul className="flex flex-col gap-3">
          {rows.map((v) => (
            <VehicleRow key={v.code} v={v} />
          ))}
        </ul>
      ) : (
        <p className="type-body-sm text-muted-foreground">{tv('none')}</p>
      )}
    </Card>
  )
}
