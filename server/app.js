import express from 'express'
import process from 'node:process'
import { ensureSchema, recordSearch } from './database.js'

async function fetchMovies(query) {
  const path = query
    ? 'search/movie?query=' + encodeURIComponent(query)
    : 'discover/movie?sort_by=popularity.desc'
  const response = await fetch('https://api.themoviedb.org/3/' + path, {
    headers: { Authorization: 'Bearer ' + process.env.TMDB_READ_ACCESS_TOKEN },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('TMDB returned ' + response.status)
  const { results } = await response.json()
  if (!Array.isArray(results)) throw new Error('Invalid TMDB response')
  return results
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
    if (req.method === 'POST') {
      const input = req.body?.query
      if (typeof input !== 'string' || !input.trim() || input.length > 500 || input.includes('\0')) {
        return res.status(400).json({ error: 'Invalid search term' })
      }
      query = input.trim()
    }

    let results
    try {
      results = await fetchMovies(query)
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
  app.get('/api/trending', async (req, res) => {
    try {
      const { rows } = await db.query(`
        SELECT id, movie_id, title, poster_path, vote_average, release_date, original_language, count
        FROM movie_searches ORDER BY count DESC, id LIMIT 5
      `)
      res.json(rows)
    } catch (error) {
      console.error('Could not load trending movies:', error.message)
      res.status(503).json({ error: 'Trending movies unavailable' })
    }
  })
  return app
}
