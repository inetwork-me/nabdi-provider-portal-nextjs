'use client'

// Public holidays (2011:2549 · WAVE3_MAP §2.4): head «العطل الرسمية 1448» (Heading 4) + sub (Body sm muted) and
// «أضف عطلة» (Outline sm, add) at the end; then equal-height cards, 3 per row (one per row below 1024, as drawn at 768). Card (p24, gap 12,
// min-h 209): name + icon (moon for multi-day holidays, calendar-1 for one day) · badge at the end; Hijri range with
// year (Title-ish), Gregorian line (Latin, LTR), spacer, foot: branches («كل الفروع») · «عدّل» (Outline sm).
// The year is today's Hijri year; holidays of other years are not listed.
import { useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { toHijri } from '@/lib/dates'
import { Icon } from '@/components/icons'
import { Card } from '@/components/ui/card'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { HolidayBadge } from '../shared/leave-badges'
import { useLeaveFormat } from './leave-format'

export function Holidays({ holidays, branches, today, onAdd, onEdit }) {
  const t = useTranslations('schedule.leave.holidays')
  const f = useLeaveFormat()
  const year = toHijri(today).year
  const list = holidays.filter((h) => toHijri(h.from).year === year)
  const where = (h) =>
    h.branchIds === 'all'
      ? t('allBranches')
      : h.branchIds
          .map((id) => pick(branches.find((b) => b.id === id)?.name, f.locale))
          .filter(Boolean)
          .join(' · ')
  return (
    <section aria-labelledby="holidays-title" data-tour="holidays" className="flex flex-col gap-4">
      {/* Figma 2011:2300 / 2016:11872: «أضف عطلة» is centred on the title + sub block. */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="holidays-title" className="type-h4 text-foreground">
            {t('title', { year: String(year) })}
          </h2>
          <p className="type-body-sm text-muted-foreground">{t('sub')}</p>
        </div>
        <GatedButton flow="leave-holidays" variant="outline" size="sm" onClick={onAdd} className="shrink-0">
          <AddIcon />
          {t('add')}
        </GatedButton>
      </div>
      {list.length === 0 ? (
        <Card className="items-center py-10 text-center">
          <p className="type-body-sm text-muted-foreground">{t('empty')}</p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {list.map((h, i) => {
            const name = pick(h.name, f.locale)
            const multi = (h.to ?? h.from) !== h.from
            return (
              <Card key={h.id} data-holiday={h.id} className="h-full min-h-[209px] gap-3 md:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <Icon name={multi ? 'moon' : 'calendar-1'} size={20} className="shrink-0 text-primary" aria-hidden="true" />
                    <h3 className="truncate type-title text-foreground">{name}</h3>
                  </div>
                  <HolidayBadge badge={h.badge} holiday={h} className="shrink-0" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="type-label text-foreground">{f.period(h.from, h.to, { year: true })}</span>
                  <span className="type-caption text-muted-foreground">
                    <bdi dir="ltr">{f.gregorian(h.from, h.to)}</bdi>
                  </span>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                  <span className="type-caption text-muted-foreground">{where(h)}</span>
                  <GatedButton data-tour={i === 0 ? 'holiday-edit' : undefined} flow="leave-holidays" variant="outline" size="sm" aria-label={t('editAria', { name })} onClick={() => onEdit(h)}>
                    {t('edit')}
                  </GatedButton>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}

function AddIcon() {
  return <Icon name="add" size={16} />
}
