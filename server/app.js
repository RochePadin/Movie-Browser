import express from 'express'
import process from 'node:process'
import { ensureSchema, recordSearch } from './database.js'

async function tmdb(path) {
  const response = await fetch('https://api.themoviedb.org/3/' + path, {
    headers: { Authorization: 'Bearer ' + process.env.TMDB_READ_ACCESS_TOKEN },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('TMDB returned ' + response.status)
  return response.json()
}

async function fetchMovies(query, category, scope) {
  const today = new Date().toISOString().slice(0, 10)
  const tv = category === 'series' || category === 'anime'
  const anime = category === 'anime' ? '&with_genres=16&with_original_language=ja' : ''
  const path = query
    ? 'search/' + (scope === 'all' ? 'multi' : 'movie') + '?query=' + encodeURIComponent(query)
    : tv
      ? 'discover/tv?sort_by=popularity.desc&first_air_date.lte=' + today + anime
      : 'discover/movie?sort_by=popularity.desc&primary_release_date.lte=' + today
  const { results } = await tmdb(path)
  if (!Array.isArray(results)) throw new Error('Invalid TMDB response')
  return results
    .filter(item => !item.adult && (!item.media_type || ['movie', 'tv'].includes(item.media_type)))
    .map(item => tv || item.media_type === 'tv'
      ? { ...item, media_type: 'tv', title: item.name, release_date: item.first_air_date }
      : item)
}

export async function createApp(db) {
  const app = express()
  try {
    await ensureSchema(db)
  } catch (error) {
    console.error('PostgreSQL setup failed. Movie browsing remains available.', error.message)
  }

  async function movies(req, res) {
    let query = ''
    const category = req.method === 'GET' ? req.query.category ?? 'movies' : 'movies'
    if (!['movies', 'series', 'anime'].includes(category)) {
      return res.status(400).json({ error: 'Invalid category' })
    }
    if (req.method === 'POST') {
      const input = req.body?.query
      if (typeof input !== 'string' || !input.trim() || input.length > 500 || input.includes('\0')) {
        return res.status(400).json({ error: 'Invalid search term' })
      }
      query = input.trim()
    }

    let results
    try {
      results = await fetchMovies(query, category, req.body?.scope)
    } catch (error) {
      console.error('Movie request failed:', error.message)
      return res.status(502).json({ error: 'Error fetching movies. Please try again later.' })
    }

    if (query && results.length) {
      try {
        await recordSearch(db, query, results[0])
      } catch (error) {
        console.error('Could not record search:', error.message)
      }
    }
    res.json(results)
  }

  app.get('/api/movies', movies)
  app.post('/api/search', express.json({ limit: '8kb' }), movies)
  app.get('/api/series/:id/seasons', async (req, res) => {
    const { id } = req.params
    if (!/^[1-9]\d{0,9}$/.test(id)) return res.status(400).json({ error: 'Invalid series ID' })
    try {
      const { seasons, last_episode_to_air: last } = await tmdb('tv/' + id)
      const available = seasons
        .filter(s => s.season_number > 0 && s.season_number <= last?.season_number && s.episode_count > 0)
        .map(({ season_number, episode_count }) => ({
          season_number,
          episode_count: season_number === last.season_number
            ? Math.min(episode_count, last.episode_number) : episode_count,
        }))
      res.json(available)
    } catch {
      res.status(502).json({ error: 'Could not load seasons' })
    }
  })
  app.get('/api/trending', async (req, res) => {
    try {
      const { rows } = await db.query(`
        SELECT id, movie_id, title, poster_path, vote_average, release_date, original_language, count, media_type
        FROM movie_searches ORDER BY count DESC, id LIMIT 5
      `)
      res.json(rows.map(({ media_type, ...row }) => media_type === 'tv' ? { ...row, media_type } : row))
    } catch (error) {
      console.error('Could not load trending movies:', error.message)
      res.status(503).json({ error: 'Trending movies unavailable' })
    }
  })
  return app
}
