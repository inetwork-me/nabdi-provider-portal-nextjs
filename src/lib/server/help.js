import 'server-only'
import { readCollection, updateCollection } from './store'
import { check, insertRow, patchRow } from './booking-actions'
import { outbox } from './schedule-actions'
import { isOrgAdmin } from '@/lib/domain/settings'
import { personalDataIn } from '@/lib/domain/reviews'
import {
  CHIPS, FAQ, HELP_TOPICS, IMAGE_MAX_BYTES, IMAGE_TYPES, TICKET_MAX, TICKET_MIN, TOPIC_ICONS, TOUR_KEYS, nextTicketId,
  searchArticles as search, toursFor,
} from '@/lib/domain/help'
import { SUPPORT_PHONE } from '@/lib/domain/settings'

/**
 * Help centre reads + writes (Wave 6 map §6.8–§6.9, §7.7, Q18–Q23). Pages pass `await getSession()`.
 *
 * helpPage(s) → {
 *   topics: [{ key, icon, count (stored «14 مقال»), articles: [{ id, title, readMin }] (the seeded ones of the topic) }],
 *   chips: [{ key, articleId }] (4), faq: [{ key, articleId, title }] (5), tours: [{ key, minutes, audience, href,
 *   pending (this user started it, Wave 7 runs it) }] (by role, Q20), tickets: TicketRow[] (ticketsFor), supportPhone,
 *   branches: [{ id, name }] (the user's, for the Support dialog), branchId (the working branch), feedback: { [articleId]:
 *   'yes'|'no' } (this user's votes: the Article sheet shows «شكرًا» instead of the buttons) }
 * articleById(id) → Article { id, topic, readMin, title, lead, steps[], note, related[] } | null
 * searchArticles(query) → Article[] (best first; [] = «ما لقينا شي…»)
 * ticketsFor(s) → admin on all branches: the org's tickets; others: their own. Newest first.
 *   TicketRow = { id, subject {ar,en}|null, text|null, topic, branchId, by: { id, name }, openedAt, status, attachment }
 */
const titleOf = (a) => ({ id: a.id, title: a.title, readMin: a.readMin })

export async function helpPage(s) {
  const [topics, articles, feedback] = await Promise.all([readCollection('helpTopics'), readCollection('helpArticles'), readCollection('helpFeedback')])
  const byId = new Map(articles.map((a) => [a.id, a]))
  const pending = s.user?.prefs?.tours?.pending ?? null
  return {
    topics: HELP_TOPICS.map((k) => ({ key: k, icon: TOPIC_ICONS[k], count: topics.find((t) => t.id === k)?.count ?? 0, articles: articles.filter((a) => a.topic === k).map(titleOf) })),
    chips: CHIPS,
    faq: FAQ.map((f) => ({ ...f, title: byId.get(f.articleId)?.title ?? null })),
    tours: toursFor(s.role).map((t) => ({ key: t.key, minutes: t.minutes, audience: t.audience, href: t.href, pending: pending === t.key })),
    tickets: await ticketsFor(s),
    supportPhone: SUPPORT_PHONE,
    branches: s.branches.map((b) => ({ id: b.id, name: b.short ?? b.name })),
    branchId: s.branch?.id ?? null,
    feedback: Object.fromEntries(feedback.filter((f) => f.userId === s.user?.id).map((f) => [f.articleId, f.helpful ? 'yes' : 'no'])),
  }
}
export async function articleById(id) {
  const articles = await readCollection('helpArticles')
  return articles.find((a) => a.id === id) ?? null
}
export async function searchArticles(query) {
  return search(await readCollection('helpArticles'), String(query ?? '').slice(0, 200))
}
export async function ticketsFor(s) {
  const [tickets, users] = await Promise.all([readCollection('tickets'), readCollection('users')])
  const all = isOrgAdmin(s.user, s.role)
  return tickets
    .filter((t) => all || t.by === s.user?.id)
    .sort((a, b) => b.openedAt.localeCompare(a.openedAt) || b.id.localeCompare(a.id))
    .map((t) => {
      const u = users.find((x) => x.id === t.by)
      return { ...t, by: u ? { id: u.id, name: u.name } : { id: t.by, name: null } }
    })
}

// ── Actions (route files under src/app/api/actions/help/*) ─────────────────────────────────────────────────────
/**
 * help/ticket { topic (HELP_TOPICS, 422 topicRequired), branchId (the user's, 422 branchRequired), text (10–1000:
 * 422 textRequired / tooShort / tooLong; mobile / ID / email → 422 personalData), image? {name,size,type} (PNG / JPG
 * ≤ 5 MB: 422 imageType / imageTooBig) } → a ticket NB-T-<settings.ticketSeq + 1> 'in-review' at the top of «تذاكركم».
 * → { ticket }
 */
export async function openTicket({ body, s, now, user }) {
  check(HELP_TOPICS.includes(body.topic), 'topicRequired', 422)
  check(typeof body.branchId === 'string' && s.branches.some((b) => b.id === body.branchId), 'branchRequired', 422)
  const text = typeof body.text === 'string' ? body.text.trim() : ''
  check(text.length > 0, 'textRequired', 422)
  check(text.length >= TICKET_MIN, 'tooShort', 422)
  check(text.length <= TICKET_MAX, 'tooLong', 422)
  check(!personalDataIn(text), 'personalData', 422)
  let attachment = null
  if (body.image != null) {
    const f = body.image
    check(f && typeof f === 'object' && typeof f.name === 'string' && f.name.length <= 200 && Number.isFinite(f.size) && f.size > 0, 'invalidBody')
    check(IMAGE_TYPES.includes(f.type), 'imageType', 422)
    check(f.size <= IMAGE_MAX_BYTES, 'imageTooBig', 422)
    attachment = { name: f.name, size: f.size, type: f.type }
  }
  let id
  await updateCollection('settings', (st) => {
    id = nextTicketId(st.ticketSeq ?? 30454)
    return { ...st, ticketSeq: (st.ticketSeq ?? 30454) + 1 }
  })
  const row = { id, subject: null, text, topic: body.topic, branchId: body.branchId, by: user.id, openedAt: now, status: 'in-review', attachment }
  await insertRow('tickets', row)
  await outbox([{ at: now, kind: 'support-ticket', ref: id, to: { nabdi: 'support' }, channels: ['email'] }])
  return { ticket: { ...row, by: { id: user.id, name: user.name } } }
}
/** help/feedback { articleId, helpful: bool } — one vote per user and article (409 alreadyVoted). → { articleId, helpful } */
export async function articleFeedback({ body, now, user }) {
  check(typeof body.articleId === 'string' && typeof body.helpful === 'boolean', 'invalidBody')
  check(await articleById(body.articleId), 'notFound')
  const rows = await readCollection('helpFeedback')
  check(!rows.some((f) => f.userId === user.id && f.articleId === body.articleId), 'alreadyVoted', 409)
  await insertRow('helpFeedback', { id: `HF-${String(rows.length + 1).padStart(4, '0')}`, articleId: body.articleId, userId: user.id, helpful: body.helpful, at: now })
  return { articleId: body.articleId, helpful: body.helpful }
}
/** help/tour-start { tour } — a tour this role may take (Q20); stored as users[].prefs.tours.pending (Wave 7 runs it). */
export async function startTour({ body, s, now, user }) {
  check(TOUR_KEYS.includes(body.tour), 'invalidBody')
  const t = toursFor(s.role).find((x) => x.key === body.tour)
  check(t, 'forbidden', 403)
  await patchRow('users', user.id, (u) => ({ ...u, prefs: { ...(u.prefs ?? {}), tours: { ...(u.prefs?.tours ?? {}), pending: t.key, startedAt: now } } }))
  return { tour: t.key, href: t.href }
}
