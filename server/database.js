import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

for (const path of ['.env.local', '.env']) {
  if (existsSync(path)) process.loadEnvFile(path)
}

export const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('Set DATABASE_URL in .env.local or the server environment')

const { LOCAL_PG_CTL: pgCtl, LOCAL_PG_DATA: data } = process.env
if (pgCtl && data) {
  const options = { windowsHide: true, stdio: 'ignore' }
  // pg_ctl reports exit code 3 for an initialized cluster that is stopped.
  if (spawnSync(pgCtl, ['status', '-D', data], options).status === 3) {
    execFileSync(pgCtl, ['start', '-D', data, '-l', join(data, 'postgres.log'), '-w'], options)
  }
}

export function ensureSchema(db) {
  return db.query(`
    CREATE TABLE IF NOT EXISTS movie_searches (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      search_term text NOT NULL UNIQUE,
      count integer NOT NULL DEFAULT 1 CHECK (count > 0),
      movie_id integer NOT NULL,
      title text NOT NULL,
      poster_path text,
      vote_average double precision,
      release_date text,
      original_language text
    );
    ALTER TABLE movie_searches ADD COLUMN IF NOT EXISTS media_type text NOT NULL
      DEFAULT 'movie' CHECK (media_type IN ('movie', 'tv'))
  `)
}

export function recordSearch(db, query, movie) {
  return db.query(`
    INSERT INTO movie_searches
      (search_term, movie_id, title, poster_path, vote_average, release_date, original_language, media_type)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ON CONFLICT (search_term) DO UPDATE SET
      count = movie_searches.count + 1,
      media_type = EXCLUDED.media_type,
      movie_id = EXCLUDED.movie_id,
      title = EXCLUDED.title,
      poster_path = EXCLUDED.poster_path,
      vote_average = EXCLUDED.vote_average,
      release_date = EXCLUDED.release_date,
      original_language = EXCLUDED.original_language
  `, [query, movie.id, movie.title, movie.poster_path, movie.vote_average,
    movie.release_date, movie.original_language, movie.media_type ?? 'movie'])
}
