import assert from 'node:assert/strict'
import test from 'node:test'
import pg from 'pg'
import { connectionString, ensureSchema, recordSearch } from '../server/database.js'
import { importSearches } from '../scripts/import-appwrite.js'

test('history imports roll back on failure, merge counts once and keep newer details', async t => {
  const db = new pg.Client({ connectionString })
  await db.connect()
  t.after(() => db.end())
  await db.query('SET search_path TO pg_temp')
  await ensureSchema(db)
  await recordSearch(db, 'Alien', { id: 42, title: 'New title' })

  const row = {
    $id: 'a', searchTerm: 'Alien', title: 'Old title', movie_id: 42, count: 8,
    poster_url: 'https://image.tmdb.org/t/p/w500/poster.jpg',
  }
  let secondCount
  t.mock.method(globalThis, 'fetch', async url => {
    if (!url.searchParams.has('queries[1]')) return Response.json({ total: 2, rows: [row] })
    if (secondCount === undefined) return Response.json({ message: 'Project paused' }, { status: 403 })
    return Response.json({ total: 2, rows: [{ ...row, $id: 'b', searchTerm: 'Aliens', count: secondCount }] })
  })

  await assert.rejects(importSearches(db), /Project paused/)
  secondCount = -1
  await assert.rejects(importSearches(db), { code: '23514' })
  assert.deepEqual((await db.query('SELECT count FROM movie_searches')).rows, [{ count: 1 }])
  secondCount = 8
  assert.equal(await importSearches(db), 2)
  assert.equal(await importSearches(db), 0)
  const { rows } = await db.query('SELECT title, count, poster_path FROM movie_searches ORDER BY count DESC')
  assert.deepEqual(rows, [
    { title: 'New title', count: 9, poster_path: null },
    { title: 'Old title', count: 8, poster_path: '/poster.jpg' },
  ])
})
