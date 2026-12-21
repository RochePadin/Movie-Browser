import test from 'node:test'
import assert from 'node:assert/strict'
import { playerUrl } from '../src/lib/playback.js'

test('playback uses the TMDB ID even when the trending row has a separate database ID', () => {
  const movie = { id: 7, movie_id: 550 }
  const source = new URL(playerUrl(movie))
  assert.equal(source.origin, 'https://bingeapi.st')
  assert.equal(source.pathname, '/embed/movie/550')
  assert.equal(source.searchParams.has('servers'), false)
  assert.equal(playerUrl({ id: 550 }), playerUrl(movie))
  assert.equal(playerUrl({ id: 0 }), null)
})

test('TV and anime play a specific season and episode within the aired range', () => {
  const show = { id: 1396, media_type: 'tv' }
  const season = { season_number: 2, episode_count: 13 }
  const source = new URL(playerUrl(show, season, 13))
  assert.equal(source.pathname, '/embed/tv/1396/2/13')
  assert.equal(source.searchParams.get('autonext'), '0')
  assert.equal(source.searchParams.get('episodes'), '0')
  assert.equal(playerUrl(show), null)
  assert.equal(playerUrl(show, { ...season, season_number: 0 }, 1), null)
  for (const episode of [0, -1, 1.5, 14]) assert.equal(playerUrl(show, season, episode), null)
})

test('BingeAPI prioritizes the requested server group without forcing a resolution', () => {
  for (const [mode, servers] of [['4k', '80,87,95,84,94,88'], ['hd', '85,81,86,93,82,91,92']]) {
    const source = new URL(playerUrl({ id: 27205 }, null, null, mode))
    assert.equal(source.origin, 'https://bingeapi.st')
    assert.equal(source.searchParams.get('servers'), servers)
    assert.equal(source.searchParams.has('quality'), false)
  }
})

test('manually choosing the backup keeps the same movie or episode', () => {
  const movie = new URL(playerUrl({ id: 550 }, null, null, 'vidlink'))
  assert.equal(movie.origin + movie.pathname, 'https://vidlink.pro/movie/550')
  const show = { id: 46260, media_type: 'tv' }
  const season = { season_number: 1, episode_count: 10 }
  const source = new URL(playerUrl(show, season, 3, 'vidlink'))
  assert.equal(source.origin + source.pathname, 'https://vidlink.pro/tv/46260/1/3')
  assert.equal(playerUrl(show, season, 12, 'vidlink'), null)
})
