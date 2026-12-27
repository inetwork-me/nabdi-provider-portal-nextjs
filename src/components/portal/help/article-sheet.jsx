'use client'

// Article sheet (builder C, Wave 6; AR 2029:8681 / EN 2031:28660, map §2.3, §7.7, Q18, D9). A side sheet (a Bottom Sheet
// below 768, ResponsiveDialog) with two views:
//   article — title + meta «{topic} · قراءة {n} دقايق» · lead · StepList (3 steps) · info Alert (note) · «أفادك المقال؟»
//     «إيه» / «لا» (Outline sm → help/feedback → toast feedback; then «شكرًا», one vote per user) · footer «سكّر» +
//     «كلّم الدعم» (2 equal widths, primary rightmost) → the Support dialog with the article's topic.
//   list — a topic's article titles or search results as link rows (chevron, separators between rows only); a title
//     opens its article, with Outline sm «رجوع للقائمة» at the start above the lead back to the list (v1.1 #17, C section
//     2049:30372: topic 2049:30374 · search 2049:30422 · no results 2049:30466 · article from the list 2049:30502).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { useModuleAction } from '@/hooks/use-module-action'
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
import { StepList } from '@/components/portal/step-list'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { pick } from '@/lib/format'
import { LinkRows } from './link-row'

export function ArticleSheet({ view, open, onOpenChange, articles, votes, onVoted, onOpenArticle, onBack, onContact }) {
  const t = useTranslations('help')
  const locale = useLocale()
  const { run, pending } = useModuleAction('help')
  const article = view?.kind === 'article' ? articles[view.id] : null

  const vote = async (helpful) => {
    const res = await run('feedback', { articleId: article.id, helpful }, { success: [t('toasts.feedback.title'), t('toasts.feedback.body')], refresh: false })
    if (res) onVoted(article.id, helpful ? 'yes' : 'no')
  }

  let title = ''
  let meta = ''
  let body = null
  if (article) {
    title = pick(article.title, locale)
    meta = t('article.meta', { topic: t(`topics.${article.topic}`), n: article.readMin })
    const voted = votes[article.id]
    body = (
      <>
        {view.back && (
          <Button variant="outline" size="sm" className="self-start" data-tour="article-back" onClick={onBack}>
            {/* arrow-left is directional (auto-mirrors in RTL): → in Arabic, ← in English, as drawn. */}
            <Icon name="arrow-left" size={16} />
            {t('article.list.back')}
          </Button>
        )}
        <p className="type-body text-foreground">{pick(article.lead, locale)}</p>
        <StepList steps={(article.steps ?? []).map((s) => pick(s, locale))} />
        {article.note && (
          <Alert variant="info">
            <AlertTitle className="type-body-sm">{pick(article.note, locale)}</AlertTitle>
          </Alert>
        )}
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
          <span className="type-label text-foreground">{t('article.feedback.question')}</span>
          {voted ? (
            <span role="status" className="type-body-sm text-muted-foreground">
              {t('article.feedback.thanks')}
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" data-tour="article-yes" disabled={pending} onClick={() => vote(true)}>
                {t('article.feedback.yes')}
              </Button>
              <Button variant="outline" size="sm" disabled={pending} onClick={() => vote(false)}>
                {t('article.feedback.no')}
              </Button>
            </div>
          )}
        </div>
      </>
    )
  } else if (view?.kind === 'list') {
    title = view.title
    meta = view.meta
    body = view.items.length ? (
      <LinkRows items={view.items.map((a) => ({ key: a.id, label: pick(a.title, locale), onClick: () => onOpenArticle(a.id, view) }))} />
    ) : (
      <p role="status" className="type-body-sm text-muted-foreground">
        {t('article.list.noResults')}
      </p>
    )
  }

  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {meta && <ResponsiveDialogDescription>{meta}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">{body}</ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" data-tour="article-close">{t('article.close')}</Button>
          </ResponsiveDialogClose>
          <Button data-tour="article-contact" onClick={() => onContact(article?.topic ?? view?.topic ?? null)}>{t('article.contact')}</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
