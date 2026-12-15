import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { searchArticles } from '@/lib/server/help'

/**
 * GET /api/help/search?q=… → { query, results: [{ id, topic, readMin, title }] } (best first; [] = «ما لقينا شي…»).
 * Help centre search (map §7.7): any signed-in role; articles are public help content (no patient or org data).
 */
export async function GET(request) {
  await connection() // read the JSON store at request time
  const s = await getSession()
  if (!s?.user) return Response.json({ error: 'forbidden' }, { status: 403 })
  const q = String(request.nextUrl.searchParams.get('q') ?? '').slice(0, 200)
  const results = (await searchArticles(q)).map((a) => ({ id: a.id, topic: a.topic, readMin: a.readMin, title: a.title }))
  return Response.json({ query: q, results })
}
