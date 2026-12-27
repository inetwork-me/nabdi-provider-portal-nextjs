'use client'

// /reviews body (builder C, Wave 5; map §2.4). The page top (crumbs + query tabs) is RouteTop; this renders the tab:
//   All (2012:54): summary grid · filters (search flex · stars · doctors · sort; sort dropped below 1024 as drawn, D15)
//     · list (764) + «حسب الطبيب والممارس» (340, end side) at ≥1024; below, the card follows «اعرض المزيد».
//     No pager: «اعرض المزيد» (Outline sm, end side) adds 10 (?limit). No reviews at all → the module Empty state.
//   Awaiting (2013:1096): info guide Alert + the awaiting cards; the inline composer (D18) is open on the first card
//     (as drawn) and «رد» opens it on any other card; Fahd's card shows the linked refund (default Alert).
//   Reported (2014:2216): policy card + reported cards (status badge, reason line, Nabdi note, Withdraw / Reply).
// Mutations go through the overlays / composer → router.refresh() re-reads the page.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ModuleEmpty } from '@/components/portal/pages/states'
import { formatMoney } from '@/lib/money'
import { pick } from '@/lib/format'
import { useFocusParam } from '@/hooks/use-focus-param'
import { REVIEWS_PAGE_SIZE } from '@/lib/domain/reviews'
import { ByPractitionerCard } from './by-practitioner'
import { ReplyComposer } from './composer'
import { ReviewOverlaysProvider, useReviewOverlays, useWithdraw } from './overlays'
import { isFiltered, reviewsQuery } from './params'
import { ReviewActions, ReviewCard, Gated, useBlockers } from './review-card'
import { ReviewsSummary } from './summary'
import { useReviewFormat } from './format'

function FilterSelect({ value, onValueChange, label, options, className, tour }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className={cn('w-full', className)} data-tour={tour}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function useGo(filters) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = React.useTransition()
  const go = React.useCallback(
    (next, { replace = false } = {}) => {
      const qs = reviewsQuery({ ...filters, limit: REVIEWS_PAGE_SIZE, ...next })
      const href = qs ? `${pathname}?${qs}` : pathname
      startTransition(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })))
    },
    [filters, pathname, router],
  )
  return { go, pending }
}

function StateCard({ icon, title, body, action }) {
  return (
    <Card className="items-center justify-center py-10 md:py-12">
      <Empty icon={icon} title={title} description={body} action={action} />
    </Card>
  )
}

/* ---------------- All ---------------- */

function AllTab({ data, filters, org }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  const { go, pending } = useGo(filters)
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const onSearch = (e) => {
    const v = e.target.value
    setDraft(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go({ q: v }, { replace: true }), 300)
  }
  const reset = () => {
    clearTimeout(timer.current)
    setDraft(null)
    go({ q: '', rating: 'all', practitioner: 'all' })
  }
  const filtered = isFiltered(filters)
  const focusId = useFocusParam('review', data.rows.map((r) => r.id))
  // V1.4 tours: the first review the session can reply to, and the first reply it can change.
  const replyId = data.rows.find((r) => !r.reply && r.can.reply && !r.hidden)?.id
  const editId = data.rows.find((r) => r.reply && r.can.editReply && !r.hidden)?.id

  if (data.counts.total === 0 && !filtered) return <ModuleEmpty moduleKey="reviews" />

  // One option list per dropdown, shared by the Select and its chip (the sort order is not a filter: no chip).
  const ratingOptions = data.filters.ratings.map((r) => ({ value: r, label: r === 'all' ? t('filters.rating') : t('filters.stars', { n: Number(r) }) }))
  const practitionerOptions = [{ value: 'all', label: t('filters.doctor') }, ...data.practitioners.map((p) => ({ value: p.id, label: pick(p.name, f.locale) }))]
  const chips = filterChips([
    { key: 'rating', value: filters.rating, defaultValue: 'all', options: ratingOptions, onRemove: () => go({ rating: 'all' }) },
    { key: 'practitioner', value: filters.practitioner, defaultValue: 'all', options: practitionerOptions, onRemove: () => go({ practitioner: 'all' }) },
  ])

  const controls = [
    <FilterSelect
      key="rating"
      tour="review-rating"
      label={t('filters.ratingLabel')}
      value={filters.rating}
      onValueChange={(v) => go({ rating: v })}
      options={ratingOptions}
    />,
    <FilterSelect
      key="practitioner"
      tour="review-doctor"
      label={t('filters.doctorLabel')}
      value={filters.practitioner}
      onValueChange={(v) => go({ practitioner: v })}
      options={practitionerOptions}
    />,
    <FilterSelect
      key="sort"
      tour="review-sort"
      label={t('filters.sortLabel')}
      value={filters.sort}
      onValueChange={(v) => go({ sort: v })}
      options={data.filters.sorts.map((s) => ({ value: s, label: t(`filters.sort.${s}`) }))}
    />,
  ].filter((c) => c.key !== 'practitioner' || data.practitioners.length > 1)

  const list = (
    <div className="flex min-w-0 flex-col gap-4">
      {data.rows.length ? (
        <ul aria-label={t('card.listLabel')} className="flex flex-col gap-4">
          {data.rows.map((r, i) => (
            <li key={r.id}>
              <ReviewCard review={r} org={org} focused={focusId === r.id} tour={i === 0} actions={<ReviewActions review={r} tour={i === 0} replyTour={r.id === replyId} editTour={r.id === editId} />} />
            </li>
          ))}
        </ul>
      ) : (
        <StateCard
          icon="search-normal-1"
          title={t('states.noResults.title')}
          body={t('states.noResults.body')}
          action={
            filtered ? (
              <Button variant="outline" onClick={reset}>
                <Icon name="refresh" size={16} />
                {t('states.noResults.action')}
              </Button>
            ) : undefined
          }
        />
      )}
      {data.hasMore && (
        <Button variant="outline" size="sm" className="self-end" disabled={pending} onClick={() => go({ limit: data.limit + REVIEWS_PAGE_SIZE })}>
          {t('list.showMore')}
        </Button>
      )}
    </div>
  )

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <ReviewsSummary summary={data.summary} counts={data.counts} />
      <FilterBar
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: t('filters.search') }}
        controls={controls}
        slotClassNames={controls.map((c) => (c.key === 'sort' ? 'w-[180px] max-lg:hidden' : c.key === 'rating' ? 'w-[150px] lg:w-[180px]' : 'w-[180px]'))}
        onReset={reset}
        chips={chips}
        onClearAll={reset}
      />
      <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {list}
        <ByPractitionerCard rows={data.byPractitioner} tour="reviews-by-doctor" />
      </div>
    </div>
  )
}

/* ---------------- Awaiting ---------------- */

function LinkedRefund({ refund }) {
  const t = useTranslations('reviews.card')
  const locale = useLocale()
  if (!refund) return null
  return (
    <Alert variant="default" icon="info-circle">
      <AlertTitle className="font-normal">
        {t('linkedRefund', { amount: formatMoney(refund.amountHalalas, locale, { inline: true }), status: t.has(`refundStatus.${refund.status}`) ? t(`refundStatus.${refund.status}`) : refund.status })}
      </AlertTitle>
    </Alert>
  )
}

function AwaitingTab({ data, org, extras }) {
  const t = useTranslations('reviews')
  // The composer is open on the first card that can be replied to (as drawn); «رد» moves it. A deep link
  // (?review=RV-…, notification «رد», Q38) opens it on that card instead, scrolls to it and rings it.
  const focusId = useFocusParam('review', data.rows.map((r) => r.id))
  const first = data.rows.find((r) => r.can.reply)?.id ?? null
  const linked = data.rows.find((r) => r.id === focusId && r.can.reply)?.id
  const [openId, setOpenId] = React.useState(linked ?? first)
  const [focus, setFocus] = React.useState(false)
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Alert variant="info">
        <AlertTitle className="font-normal">{t('awaiting.guide')}</AlertTitle>
      </Alert>
      {data.rows.length ? (
        <ul aria-label={t('tabs.awaiting')} className="flex flex-col gap-6">
          {data.rows.map((r) => {
            const open = openId === r.id && r.can.reply
            return (
              <li key={r.id}>
                <ReviewCard
                  review={r}
                  org={org}
                  withWindow
                  focused={focusId === r.id}
                  tour={r.id === (openId ?? data.rows[0]?.id)}
                  actions={
                    open ? null : (
                      <ReviewActions
                        review={r}
                        onReply={() => {
                          setOpenId(r.id)
                          setFocus(true)
                        }}
                      />
                    )
                  }
                >
                  <LinkedRefund refund={extras[r.id]?.refund} />
                  {open && <ReplyComposer key={r.id} review={r} sex={extras[r.id]?.sex} autoFocus={focus} onCancel={() => setOpenId(null)} />}
                </ReviewCard>
              </li>
            )
          })}
        </ul>
      ) : (
        <StateCard icon="tick-circle" title={t('states.awaitingEmpty.title')} body={t('states.awaitingEmpty.body')} />
      )}
    </div>
  )
}

/* ---------------- Reported ---------------- */

function PolicyCard() {
  const t = useTranslations('reviews.policy')
  return (
    <Card data-tour="reviews-policy" className="gap-4">
      <h2 className="flex items-center gap-2 type-title text-foreground">
        <Icon name="shield-tick" size={20} className="shrink-0 text-primary" aria-hidden="true" />
        {t('title')}
      </h2>
      <ul className="flex flex-col gap-2">
        {['offensive', 'notReal', 'personal', 'spam'].map((k) => (
          <li key={k} className="flex items-center gap-2 type-body-sm text-foreground">
            <Icon name="tick-circle" size={16} className="shrink-0 text-success" aria-hidden="true" />
            {t(k)}
          </li>
        ))}
      </ul>
      <p className="type-body-sm text-muted-foreground">{t('footnote')}</p>
    </Card>
  )
}

function ReportedActions({ review }) {
  const t = useTranslations('reviews')
  const overlays = useReviewOverlays()
  const { withdraw, pending } = useWithdraw()
  const { replyBlocked } = useBlockers(review)
  const status = review.report?.status
  if (status === 'under-review')
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button data-tour="report-withdraw" variant="outline" size="sm" disabled={pending || !review.can.withdraw} loading={pending} onClick={() => withdraw(review)}>
          <Icon name="refresh" size={16} />
          {t('reported.withdraw')}
        </Button>
      </div>
    )
  if (status === 'declined')
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Gated reason={replyBlocked} label={review.reply ? t('card.editReply') : t('reported.reply')}>
          {review.reply ? (
            <Button data-tour="reported-edit" variant="outline" size="sm" disabled={Boolean(replyBlocked)} onClick={() => overlays.open('edit', review)}>
              <Icon name="edit-2" size={16} />
              {t('card.editReply')}
            </Button>
          ) : (
            <Button data-tour="reported-reply" size="sm" disabled={Boolean(replyBlocked)} onClick={() => overlays.open('reply', review)}>
              <Icon name="message-text" size={16} />
              {t('reported.reply')}
            </Button>
          )}
        </Gated>
      </div>
    )
  return null
}

function ReportedTab({ data, org }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  const focusId = useFocusParam('review', data.rows.map((r) => r.id))
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PolicyCard />
      {data.rows.length ? (
        <ul aria-label={t('tabs.reported')} className="flex flex-col gap-6">
          {data.rows.map((r) => {
            const rep = r.report
            const reason = rep.reason === 'other' && rep.details ? pick(rep.details, f.locale) : t(`reportReasonsShort.${rep.reason}`)
            const line = [t('reported.reasonLine', { reason, date: f.date(rep.at) }), rep.status === 'under-review' ? t('reported.expected') : null].filter(Boolean).join(' · ')
            return (
              <li key={r.id}>
                <ReviewCard review={r} org={org} showStatus dimmed={r.hidden} focused={focusId === r.id} actions={<ReportedActions review={r} />}>
                  <p className="type-caption text-muted-foreground">{line}</p>
                  {rep.note && (
                    <div className="flex flex-col gap-1 rounded-lg bg-muted px-3 py-2.5 md:px-4">
                      <span className="type-label-sm text-foreground">{t('reported.nabdiNote')}</span>
                      <p className="type-body-sm text-muted-foreground">{pick(rep.note, f.locale)}</p>
                    </div>
                  )}
                </ReviewCard>
              </li>
            )
          })}
        </ul>
      ) : (
        <StateCard icon="shield-tick" title={t('states.reportedEmpty.title')} body={t('states.reportedEmpty.body')} />
      )}
    </div>
  )
}

/* ---------------- root ---------------- */

export function ReviewsView({ data, filters, org, extras = {} }) {
  const locale = useLocale()
  const orgName = pick(org, locale)
  return (
    <ReviewOverlaysProvider extras={extras}>
      {data.tab === 'awaiting' ? (
        <AwaitingTab key={data.rows.map((r) => r.id).join()} data={data} org={orgName} extras={extras} />
      ) : data.tab === 'reported' ? (
        <ReportedTab data={data} org={orgName} />
      ) : (
        <AllTab data={data} filters={filters} org={orgName} />
      )}
    </ReviewOverlaysProvider>
  )
}
