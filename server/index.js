import { createServer } from 'node:http'
import process from 'node:process'
import express from 'express'
import pg from 'pg'
import { createApp } from './app.js'
import { connectionString } from './database.js'

if (!process.env.TMDB_READ_ACCESS_TOKEN) throw new Error('Set TMDB_READ_ACCESS_TOKEN in .env.local or the server environment')

const dev = process.argv.includes('--dev')
const pool = new pg.Pool({ connectionString, connectionTimeoutMillis: 3000 })
pool.on('error', error => console.error('PostgreSQL connection error:', error.message))
const app = await createApp(pool)
const server = createServer(app)

if (dev) {
  const { createServer: createViteServer } = await import('vite')
  const vite = await createViteServer({ server: { middlewareMode: true, hmr: { server } } })
  app.use(vite.middlewares)
} else {
  app.use(express.static('dist'))
}

const port = Number(process.env.PORT || (dev ? 5173 : 3000))
const host = process.env.HOST || '127.0.0.1'
server.listen(port, host, () => console.log(`Movie Browser running at http://${host}:${port}`))
