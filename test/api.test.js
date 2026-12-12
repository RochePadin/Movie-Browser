import assert from 'node:assert/strict'
import { once } from 'node:events'
import { afterEach, beforeEach, test } from 'node:test'
import pg from 'pg'
import { createApp } from '../server/app.js'
import { connectionString } from '../server/database.js'

const request = globalThis.fetch
let db, server, base

beforeEach(async () => {
  db = new pg.Client({ connectionString })
  await db.connect()
  await db.query('SET search_path TO pg_temp')
  const app = await createApp(db)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port
})

afterEach(async () => {
  server?.close()
  await db.end()
})

function search(query) {
  return request(base + '/api/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  })
}

const movie = {
  id: 42, title: 'Alien', poster_path: '/alien.jpg',
  vote_average: 8.2, release_date: '1979-05-25', original_language: 'en',
}

test('popular movies and empty results do not create trending entries', async t => {
  t.mock.method(globalThis, 'fetch', async url => Response.json({
    results: new URL(url).pathname.endsWith('/discover/movie') ? [movie] : [],
  }))
  const popular = await request(base + '/api/movies')
  assert.equal(popular.status, 200)
  assert.deepEqual(await popular.json(), [movie])
  assert.deepEqual(await (await search('no match')).json(), [])
  assert.deepEqual(await (await request(base + '/api/trending')).json(), [])
})

test('only valid searches reach TMDB, and upstream failures are reported', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 401 }))
  for (const query of ['  ', 123, 'a\0b', 'x'.repeat(501)]) {
    assert.equal((await search(query)).status, 400)
  }
  assert.equal((await search('Alien')).status, 502)
  assert.deepEqual(await (await request(base + '/api/trending')).json(), [])
})

test('repeated searches count once per request and refresh the first result', async t => {
  let first = { ...movie, title: 'Old title' }
  t.mock.method(globalThis, 'fetch', async url => {
    const query = new URL(url).searchParams.get('query')
    return Response.json({ results: query === "a&b's" ? [first, { id: 9 }] : [] })
  })
  assert.equal((await search(" a&b's ")).status, 200)
  first = movie
  for (let i = 0; i < 5; i++) await search("a&b's")
  const rows = await (await request(base + '/api/trending')).json()
  assert.equal(rows.length, 1)
  const { id, ...card } = rows[0]
  assert.ok(id)
  assert.deepEqual(card, {
    movie_id: 42, title: 'Alien', poster_path: '/alien.jpg', count: 6,
    vote_average: 8.2, release_date: '1979-05-25', original_language: 'en',
  })
})

test('the five most searched terms rank independently, even for the same movie', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ results: [movie] }))
  for (let i = 1; i <= 6; i++) {
    for (let n = 0; n < i; n++) await search('term ' + i)
  }
  const rows = await (await request(base + '/api/trending')).json()
  assert.deepEqual(rows.map(row => row.count), [6, 5, 4, 3, 2])
  assert.equal(new Set(rows.map(row => row.id)).size, 5)
})

test('database errors do not prevent movie searches', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ results: [movie] }))
  await db.query('DISCARD TEMP')
  assert.deepEqual(await (await search('Alien')).json(), [movie])
  assert.equal((await request(base + '/api/trending')).status, 503)
})
