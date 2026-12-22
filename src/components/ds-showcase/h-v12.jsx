'use client'

// v1.2 DS: Plate (Figma 151:725) + the coverage badges (existing Badge Soft + start icon, no new component) + the
// vehicle status badges. Plate input = two DS Inputs (letters, number) with a live Plate sm preview.
import { useState } from 'react'
import { Section, Demo, useL } from './kit'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Plate } from '@/components/nabdi/plate'
import { COVERAGE_BADGE, VEHICLE_STATUS_BADGE } from '@/lib/domain/coverage'
import { latinOf } from '@/lib/domain/plate'

const PLATES = [
  ['ب ن د', '4821'],
  ['ر س ع', '2307'],
  ['ك ل م', '5190'],
  ['أ ه و', '1180'],
]

export function PlateSection() {
  const L = useL()
  const [letters, setLetters] = useState('ص ع د')
  const [number, setNumber] = useState('3361')
  return (
    <Section id="plate" title={L({ ar: 'لوحة المركبة', en: 'Plate' })} figma="151:725" code="nabdi/plate.jsx">
      <Demo label="Size=default (44) · number left, letters right in both languages, Arabic over Latin + KSA strip">
        {PLATES.map(([l, n]) => (
          <Plate key={n} letters={l} number={n} />
        ))}
      </Demo>
      <Demo label="Size=sm (28) · the UI language's letters">
        {PLATES.map(([l, n]) => (
          <Plate key={n} size="sm" letters={l} number={n} />
        ))}
      </Demo>
      <Demo label="Input = 2 DS Inputs + live preview (Latin letters derived)">
        <div className="flex flex-wrap items-center gap-3">
          <Input className="w-28" value={letters} onChange={(e) => setLetters(e.target.value)} aria-label={L({ ar: 'حروف اللوحة', en: 'Plate letters' })} />
          <Input className="w-28" dir="ltr" inputMode="numeric" value={number} onChange={(e) => setNumber(e.target.value)} aria-label={L({ ar: 'رقم اللوحة', en: 'Plate number' })} />
          <Plate size="sm" letters={letters} number={number} />
          <span className="type-caption text-muted-foreground" dir="ltr">{latinOf(letters)}</span>
        </div>
      </Demo>
      <Demo label="Coverage badges (Badge Soft + icon) · vehicle status badges">
        {Object.entries(COVERAGE_BADGE).map(([k, b]) => (
          <Badge key={k} variant={b.variant} tone="soft">
            <Icon name={b.icon} size={14} />
            {k}
          </Badge>
        ))}
        {Object.entries(VEHICLE_STATUS_BADGE).map(([k, v]) => (
          <Badge key={k} variant={v} tone="soft">
            {k}
          </Badge>
        ))}
      </Demo>
    </Section>
  )
}

export function ShowcaseH() {
  return <PlateSection />
}
