'use client'

// /help body (builder C, Wave 6; AR 2027:6668 / 768 2027:7307, EN 2031:24751 / 25574; map §2.3, §7.7, Q18–Q23, D9, D20).
// Page top: actions only — Outline «جولة سريعة» (video, Q19: starts the first-day tour) + Primary «كلّم الدعم»
//   (headphone → Support dialog); below 1024 only the round primary.
// 1. Search card «وش تبي تسوي؟»: SearchInput (Enter → /api/help/search → the Article sheet's list) + «الأكثر بحثًا:»
//    Outline sm chips → their article (the «تسجيل حضور» chip is dropped below 1024, as drawn at 768).
// 2. «المواضيع»: 6 equal topic cards (3×2 below 1024) → the sheet listing that topic's articles.
// 3. Guided tours (Wave 7 Q20 / D8: the role's 4 suggested tours from helpPage().tourCard, each with its role badges,
//    + outline «كل الجولات (N)» → Sheet grouped by module; «ابدأ» → the tour engine) | «أشهر الأسئلة» link rows →
//    article. Equal height.
// 4. «تواصل معنا»: 3 equal channel boxes, buttons pinned to the bottom (chat → «قريب» toast, Q23; call → tel:; ticket
//    → Support dialog) + «تذاكركم» (status badges).
// `?support=1` (Q39, the Error states' «كلّم الدعم») opens the Support dialog on load (`&topic=` presets it).
// `?article=<id>` (Wave 7 Q28) opens that article in the Article sheet on load.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { usePathname, useRouter } from '@/i18n/navigation'
import { notify } from '@/components/nabdi/notify'
import { SearchInput } from '@/components/nabdi/search-input'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { IconTile } from '@/components/portal/icon-tile'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { HELP_TOPICS } from '@/lib/domain/help'
import { pick } from '@/lib/format'
import { ArticleSheet } from './article-sheet'
import { LinkRows } from './link-row'
import { EnsureSupport, useSupport } from './support-provider'
import { useTourStart } from '@/components/portal/tours/use-tour-start'
import { TourRow, ToursSheet } from '@/components/portal/tours/tours-sheet'

function HelpTop({ canQuickTour }) {
  const top = useRouteTop()
  const support = useSupport()
  const { start, pending } = useTourStart()
  if (!top) return null
  const { crumbs, actions: base } = top
  const actions = base && {
    secondary: base.secondary && canQuickTour ? { ...base.secondary, href: undefined, onClick: () => start('firstDay'), disabled: pending } : undefined,
    primary: base.primary && { ...base.primary, href: undefined, onClick: () => support?.open() },
  }
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow actions={actions} />
    </>
  )
}

/** ?support=1 → open the dialog once, then drop the param. */
function SupportParam() {
  const params = useSearchParams()
  const support = useSupport()
  const router = useRouter()
  const pathname = usePathname()
  const want = params.get('support') === '1'
  const topic = params.get('topic')
  React.useEffect(() => {
    if (!want || !support) return
    support.open(topic && HELP_TOPICS.includes(topic) ? { topic } : null)
    router.replace(pathname, { scroll: false })
  }, [want, topic, support, router, pathname])
  return null
}

/** ?article=<id> (Wave 7 Q28: Dashboard Empty FAQ rows) → open that article once, then drop the param. Unknown id → nothing. */
function ArticleParam({ articles, onOpen }) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const id = params.get('article')
  React.useEffect(() => {
    if (!id) return
    if (articles[id]) onOpen(id)
    router.replace(pathname, { scroll: false })
  }, [id, articles, onOpen, router, pathname])
  return null
}

function SearchCard({ chips, onSearch, onArticle }) {
  const t = useTranslations('help.search')
  const locale = useLocale()
  const [q, setQ] = React.useState('')
  // Chip order as drawn: EN 2031:24751 Accept · Check in · Refunds · Add a user; AR 2027:6668 from the start
  // «إضافة مستخدم · استرداد · تسجيل حضور · قبول حجز نبضي» (the AR frame wins for Arabic).
  const ordered = locale === 'ar' ? [...chips].reverse() : chips
  return (
    <Card className="gap-4">
      <h2 className="type-h4 text-foreground">{t('title')}</h2>
      <form
        data-tour="help-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (q.trim()) onSearch(q.trim())
        }}
      >
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('placeholder')} aria-label={t('title')} shortcut={false} />
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <span className="type-caption text-muted-foreground">{t('popular')}</span>
        {ordered.map((c) => (
          <Button key={c.key} variant="outline" size="sm" className={cn(c.key === 'checkIn' && 'max-lg:hidden')} onClick={() => onArticle(c.articleId)}>
            {t(`chips.${c.key}`)}
          </Button>
        ))}
      </div>
    </Card>
  )
}

function TopicCards({ topics, onTopic }) {
  const t = useTranslations('help')
  return (
    <section aria-labelledby="help-topics" className="flex flex-col gap-4">
      <h2 id="help-topics" className="type-title text-foreground">
        {t('topics.title')}
      </h2>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {topics.map((tp, i) => (
          <li key={tp.key} className="flex">
            <Card className="relative flex-1 gap-4 transition-colors hover:border-primary/40">
              <IconTile icon={tp.icon} />
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  data-tour={i === 0 ? 'help-topic' : undefined}
                  onClick={() => onTopic(tp)}
                  className="text-start type-label text-foreground outline-none after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
                >
                  {t(`topics.${tp.key}`)}
                </button>
                <span className="type-caption text-muted-foreground">{t('topics.count', { count: tp.count })}</span>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ToursCard({ card }) {
  const t = useTranslations('help.tours')
  const { start, pending } = useTourStart()
  const [all, setAll] = React.useState(false)
  const run = (key) => {
    setAll(false)
    start(key)
  }
  return (
    <Card className="h-full min-w-0 gap-0 p-0 md:p-0" data-tour="help-tours">
      <div className="flex flex-col gap-2 p-4 pb-3 md:p-6 md:pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="type-title text-foreground">{t('title')}</h2>
          <Badge>{t('badge')}</Badge>
        </div>
        <p className="type-body-sm text-muted-foreground">{t('desc')}</p>
      </div>
      <ul className="flex flex-col">
        {card.suggested.map((row) => (
          <li key={row.key}>
            <Separator />
            <TourRow row={row} onStart={run} disabled={pending} className="px-4 md:px-6" />
          </li>
        ))}
      </ul>
      {/* v1.1 #11 card foot (C 2027:6668 / 2027:7307, EN 2031:24751 / 2031:25574): Outline sm «كل الجولات (33)» at the
          start, padded 12 / 20 / 20, pinned to the bottom so the row's cards stay equal height. */}
      {card.total > card.suggested.length && (
        <div className="mt-auto flex px-5 pt-3 pb-5">
          <Button variant="outline" size="sm" className="max-md:h-11" onClick={() => setAll(true)} aria-haspopup="dialog">
            {t('allTours', { n: String(card.total) })}
          </Button>
        </div>
      )}
      <ToursSheet open={all} onOpenChange={setAll} groups={card.groups} total={card.total} onStart={run} disabled={pending} />
    </Card>
  )
}

function FaqCard({ faq, onArticle }) {
  const t = useTranslations('help.faq')
  return (
    <Card className="h-full min-w-0 gap-0 p-0 md:p-0" data-tour="help-faq">
      <h2 className="p-4 pb-3 type-title text-foreground md:p-6 md:pb-3">{t('title')}</h2>
      <Separator />
      <LinkRows className="px-4 md:px-6" items={faq.map((f) => ({ key: f.key, label: t(`items.${f.key}`), onClick: () => onArticle(f.articleId) }))} />
    </Card>
  )
}

function ChannelBox({ icon, title, desc, action }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
      <IconTile icon={icon} />
      <div className="flex flex-col gap-1">
        <span className="type-label-sm text-foreground">{title}</span>
        <span className="type-caption text-muted-foreground">{desc}</span>
      </div>
      <div className="mt-auto pt-1">{action}</div>
    </li>
  )
}

const STATUS = { 'in-review': { key: 'inReview', variant: 'warning' }, solved: { key: 'solved', variant: 'success' } }

function ContactCard({ phone, tickets }) {
  const t = useTranslations('help')
  const tc = useTranslations('common')
  const locale = useLocale()
  const support = useSupport()
  return (
    <Card className="gap-6" data-tour="help-contact">
      <h2 className="type-title text-foreground">{t('contact.title')}</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        <ChannelBox
          icon="message-text"
          title={t('contact.chat.title')}
          desc={t('contact.chat.desc')}
          action={
            <Button size="sm" onClick={() => notify.info(tc('comingSoon'))}>
              {t('contact.chat.action')}
            </Button>
          }
        />
        <ChannelBox
          icon="call"
          title={t('contact.call.title')}
          desc={<CallDesc phone={phone} />}
          action={
            <Button variant="outline" size="sm" asChild>
              <a href={`tel:${phone}`}>{t('contact.call.action')}</a>
            </Button>
          }
        />
        <ChannelBox
          icon="sms"
          title={t('contact.ticket.title')}
          desc={t('contact.ticket.desc')}
          action={
            <Button variant="outline" size="sm" data-tour="help-ticket" onClick={() => support?.open()}>
              {t('contact.ticket.action')}
            </Button>
          }
        />
      </ul>
      <section aria-labelledby="help-tickets" className="flex flex-col gap-2">
        <h3 id="help-tickets" className="type-label-sm text-foreground">
          {t('tickets.title')}
        </h3>
        {tickets.length ? (
          <ul className="flex flex-col">
            {tickets.map((tk) => {
              const st = STATUS[tk.status] ?? STATUS['in-review']
              return (
                <li key={tk.id}>
                  <Separator />
                  <div className="flex min-h-11 items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="line-clamp-1 type-label-sm text-foreground">{tk.subject ? pick(tk.subject, locale) : tk.text}</span>
                      <span className="type-caption text-muted-foreground">
                        <bdi dir="ltr">{tk.id}</bdi>
                      </span>
                    </div>
                    <Badge variant={st.variant} className="shrink-0">
                      {t(`tickets.status.${st.key}`)}
                    </Badge>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <>
            <Separator />
            <p className="py-3 type-body-sm text-muted-foreground">{t('tickets.empty')}</p>
          </>
        )}
      </section>
    </Card>
  )
}

/** «920000123 · الأحد للخميس، 8 ص إلى 10 م» with the number as an LTR isolate. */
function CallDesc({ phone }) {
  const t = useTranslations('help.contact.call')
  const marker = '§PHONE§'
  const [before, after] = t('desc', { phone: marker }).split(marker)
  return (
    <>
      {before}
      <bdi dir="ltr">{phone}</bdi>
      {after}
    </>
  )
}

function HelpBody({ data, articles }) {
  const t = useTranslations('help')
  const tc = useTranslations('common.errors')
  const support = useSupport()
  const [sheet, setSheet] = React.useState({ open: false, view: null })
  const [votes, setVotes] = React.useState(data.feedback ?? {})
  const show = (view) => setSheet({ open: true, view })
  const openArticle = (id, back = null) => articles[id] && show({ kind: 'article', id, back })
  const openTopic = (tp) =>
    show({ kind: 'list', topic: tp.key, title: t(`topics.${tp.key}`), meta: t('article.list.topicMeta', { count: tp.articles.length }), items: tp.articles })
  const search = async (query) => {
    try {
      const res = await fetch(`/api/help/search?q=${encodeURIComponent(query)}`)
      if (!res.ok) throw new Error('server')
      const { results } = await res.json()
      show({ kind: 'list', topic: null, title: t('article.list.searchTitle'), meta: t('article.list.searchMeta', { query, count: results.length }), items: results })
    } catch {
      notify.error(tc('server'))
    }
  }
  const contact = (topic) => {
    setSheet((s) => ({ ...s, open: false }))
    support?.open(topic ? { topic } : null)
  }
  const openFromParam = React.useCallback((id) => setSheet({ open: true, view: { kind: 'article', id, back: null } }), [])
  return (
    <>
      <React.Suspense fallback={null}>
        <ArticleParam articles={articles} onOpen={openFromParam} />
      </React.Suspense>
      <SearchCard chips={data.chips} onSearch={search} onArticle={openArticle} />
      <TopicCards topics={data.topics} onTopic={openTopic} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ToursCard card={data.tourCard} />
        <FaqCard faq={data.faq} onArticle={openArticle} />
      </div>
      <ContactCard phone={data.supportPhone} tickets={data.tickets} />
      <ArticleSheet
        view={sheet.view}
        open={sheet.open}
        onOpenChange={(o) => setSheet((s) => ({ ...s, open: o }))}
        articles={articles}
        votes={votes}
        onVoted={(id, v) => setVotes((s) => ({ ...s, [id]: v }))}
        onOpenArticle={(id, back) => openArticle(id, back)}
        onBack={() => sheet.view?.back && show(sheet.view.back)}
        onContact={contact}
      />
    </>
  )
}

export function HelpView({ data, articles, support }) {
  return (
    <EnsureSupport branches={support.branches} branchId={support.branchId}>
      <HelpTop canQuickTour={data.tourCard.suggested.some((x) => x.key === 'firstDay')} />
      <React.Suspense fallback={null}>
        <SupportParam />
      </React.Suspense>
      <HelpBody data={data} articles={articles} />
    </EnsureSupport>
  )
}
