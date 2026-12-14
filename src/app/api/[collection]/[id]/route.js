import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { getById, isCollection } from '@/lib/server/repo'

/** GET /api/<collection>/<id> → the record, or 404 JSON. */
export async function GET(request, { params }) {
  await connection()
  const { collection, id } = await params
  if (!isCollection(collection)) return Response.json({ error: 'not-found', collection }, { status: 404 })
  // Raw collections carry every user's email, permissions and contract data: admins only.
  if ((await getSession()).role !== 'admin') return Response.json({ error: 'forbidden' }, { status: 403 })
  const row = await getById(collection, decodeURIComponent(id))
  if (!row) return Response.json({ error: 'not-found', collection, id }, { status: 404 })
  return Response.json(row)
}
