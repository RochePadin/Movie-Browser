import process from 'node:process'
import pg from 'pg'
import { connectionString, ensureSchema } from '../server/database.js'

async function readHistory() {
  const url = new URL('https://fra.cloud.appwrite.io/v1/tablesdb/6ad8e3bb00063c38aae4/tables/6ad8e4b8001be7721544/rows')
  url.searchParams.set('queries[0]', JSON.stringify({ method: 'limit', values: [100] }))
  const history = []
  let cursor
  while (true) {
    const response = await fetch(url, {
      headers: { 'X-Appwrite-Project': '6ad8db47002185c172d1' },
      signal: AbortSignal.timeout(15000),
    })
    const { rows, total, message } = await response.json()
    if (!response.ok) throw new Error(message || 'Could not read Appwrite history')
    history.push(...rows)
    if (history.length === total) return history
    const next = rows.at(-1)?.$id
    if (!next || next === cursor) throw new Error('Incomplete Appwrite history')
    cursor = next
    url.searchParams.set('queries[1]', JSON.stringify({ method: 'cursorAfter', values: [cursor] }))
  }
}

export async function importSearches(db) {
  const history = await readHistory()
  await db.query('BEGIN')
  try {
    await ensureSchema(db)
    await db.query('CREATE TABLE IF NOT EXISTS imported_searches (source_id text PRIMARY KEY)')
    let imported = 0
    for (const row of history) {
      const poster = row.poster_url?.match(/^https:\/\/image\.tmdb\.org\/t\/p\/w500(\/[^/]+)$/)?.[1]
      const result = await db.query(`
        WITH fresh AS (
          INSERT INTO imported_searches VALUES ($1) ON CONFLICT DO NOTHING RETURNING source_id
        )
        INSERT INTO movie_searches
          (search_term, count, movie_id, title, poster_path, vote_average, release_date, original_language)
        SELECT $2, $3, $4, $5, $6, $7, $8, $9 FROM fresh
        ON CONFLICT (search_term) DO UPDATE SET count = movie_searches.count + EXCLUDED.count
      `, [row.$id, row.searchTerm.trim(), row.count, row.movie_id, row.title ?? '', poster,
        row.vote_average, row.release_date, row.original_language])
      imported += result.rowCount
    }
    await db.query('COMMIT')
    return imported
  } catch (error) {
    await db.query('ROLLBACK')
    throw error
  }
}

if (import.meta.main) {
  const db = new pg.Client({ connectionString })
  try {
    await db.connect()
    console.log('Imported search records:', await importSearches(db))
  } catch (error) {
    console.error('Import failed:', error.message)
    process.exitCode = 1
  } finally {
    await db.end()
  }
}
