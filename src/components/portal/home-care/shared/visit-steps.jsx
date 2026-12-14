// Visit timeline adapter (Visit detail «مسار الزيارة», map §3): domain timelineSteps(visit) → <VisitTimeline steps>.
// Titles / subs from homeCare.timeline (gendered on the practitioner); times are LTR 12-h in Riyadh time.
// Server and client safe.
import { useLocale, useTranslations } from 'next-intl'
import { pick, formatTime } from '@/lib/format'
import { VisitTimeline } from '@/components/portal/visit-timeline'

const KEY = { 'on-the-way': 'onTheWay', 'not-home': 'notHome' }

/**
 * steps: visitDetail().timeline. practitioner: pracSlim of the visit (name + sex). label: aria-label of the list.
 * Step states map 1:1 (done / current / upcoming / destructive for the cancelled / not-home terminal step).
 */
export function HomeVisitTimeline({ steps = [], practitioner, label, className }) {
  const t = useTranslations('homeCare.timeline')
  const locale = useLocale()
  const sex = practitioner?.sex ?? 'm'
  const name = pick(practitioner?.name, locale)
  const at = (iso) => (iso ? formatTime(iso, locale) : null)
  const rows = steps.map((s) => {
    const k = KEY[s.key] ?? s.key
    let title = t(k, { name, sex })
    let sub = at(s.at)
    if (s.key === 'assigned' && s.auto) title = `${title} ${t('auto')}`
    if (s.key === 'on-the-way' && s.etaAt) sub = t('eta', { eta: at(s.etaAt) })
    if (s.key === 'arrived' && s.at) sub = `${at(s.at)} · ${t('byLocation')}`
    if (s.key === 'confirmed' && !s.at) sub = t('codeHint')
    if (s.key === 'done' && !s.at) sub = t('settlement')
    return { key: s.key, state: s.state, title, sub: sub ? <span dir="auto">{sub}</span> : null }
  })
  return <VisitTimeline steps={rows} label={label} className={className} />
}
