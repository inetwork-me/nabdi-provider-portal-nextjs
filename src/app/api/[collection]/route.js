import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { isCollection, list } from '@/lib/server/repo'

/** GET /api/<collection>?field=value&sort=-field → JSON list (or the object for org / settings / cart / helpContact). */
export async function GET(request, { params }) {
  await connection() // read the JSON store at request time
  const { collection } = await params
  if (!isCollection(collection)) return Response.json({ error: 'not-found', collection }, { status: 404 })
  // Raw collections carry every user's email, permissions and contract data: admins only.
  if ((await getSession()).role !== 'admin') return Response.json({ error: 'forbidden' }, { status: 403 })
  const filter = {}
  let sort
  for (const [key, value] of request.nextUrl.searchParams) {
    if (key === 'sort') sort = value
    else filter[key] = value
  }
  return Response.json(await list(collection, { filter, sort }))
}
