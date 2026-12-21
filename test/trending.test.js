import test from 'node:test'
import assert from 'node:assert/strict'
import { groupTrending } from '../src/lib/trending.js'

test('trending groups matching movies, sums their searches and preserves ties and source rows', () => {
  const rows = [
    { movie_id: 1, title: 'Solo', count: 4 },
    { movie_id: 2, title: 'Dune', count: 4 },
    { movie_id: 3, title: 'Dune', count: 3 },
    { movie_id: 3, title: 'Dune', count: 2 },
  ]
  assert.deepEqual(groupTrending(rows), [
    { movie_id: 3, title: 'Dune', count: 5 }, rows[0], rows[1],
  ])
  assert.equal(rows[2].count, 3)
  assert.deepEqual(groupTrending([]), [])
})

test('TV shows and movies with the same TMDB number stay separate', () => {
  const film = { movie_id: 3, count: 2 }
  const show = { movie_id: 3, media_type: 'tv', count: 3 }
  assert.deepEqual(groupTrending([film, show]), [show, film])
})
