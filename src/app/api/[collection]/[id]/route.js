import { connection } from 'next/server'
import { getById, isCollection } from '@/lib/server/repo'

/** GET /api/<collection>/<id> → the record, or 404 JSON. */
export async function GET(request, { params }) {
  await connection()
  const { collection, id } = await params
  if (!isCollection(collection)) return Response.json({ error: 'not-found', collection }, { status: 404 })
  const row = await getById(collection, decodeURIComponent(id))
  if (!row) return Response.json({ error: 'not-found', collection, id }, { status: 404 })
  return Response.json(row)
}
