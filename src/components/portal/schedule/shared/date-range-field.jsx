'use client'

// From / To pair of Hijri Date Fields (Add leave 3.9, Add holiday 3.4, Special hours 3.6): DS Field + DateField ×2,
// "Field pair" gap 12. DOM order from → to, so AR shows «من» on the right and EN "From" on the left (map §3).
// Props: { from, to, onChange({ from, to }), labels: { from, to }, minDate, maxDate, today, disabled, invalid, idPrefix }
// Choosing a `from` after `to` moves `to` along (single-day ranges stay valid); a first `from` fills `to` too.
// v1.1 #8: both fields use the DS Date Field `display="long"` («الثلاثاء 6 رجب 1448 هـ», min width 280, never truncates
// the year). Side by side when two 280 fields fit; otherwise the pair wraps to one column (still from → to).
import { Field, FieldLabel } from '@/components/ui/field'
import { DateField } from '@/components/nabdi/date-field'

export function DateRangeField({ from, to, onChange, labels, minDate, maxDate, today, disabled = false, invalid = false, idPrefix = 'range' }) {
  const set = (next) => {
    const f = next.from ?? from
    let t = next.to ?? to
    if (f && t && t < f) t = f
    // Picking `from` with no `to` yet makes a one-day range (Add leave / Add holiday default).
    if (f && !t && next.from) t = f
    onChange({ from: f, to: t })
  }
  return (
    <div data-tour="date-range" className="flex flex-wrap gap-3">
      <Field className="min-w-[280px] flex-1 basis-[280px]">
        <FieldLabel htmlFor={`${idPrefix}-from`}>{labels.from}</FieldLabel>
        <DateField id={`${idPrefix}-from`} value={from} onChange={(v) => set({ from: v })} display="long" className="w-full" minDate={minDate} maxDate={maxDate} today={today} disabled={disabled} invalid={invalid} />
      </Field>
      <Field className="min-w-[280px] flex-1 basis-[280px]">
        <FieldLabel htmlFor={`${idPrefix}-to`}>{labels.to}</FieldLabel>
        <DateField id={`${idPrefix}-to`} value={to} onChange={(v) => set({ to: v })} display="long" className="w-full" minDate={from ?? minDate} maxDate={maxDate} today={today} disabled={disabled} invalid={invalid} />
      </Field>
    </div>
  )
}
