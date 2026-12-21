import assert from 'node:assert/strict'
import process from 'node:process'
import test from 'node:test'
import { resolveConfig } from 'vite'

test('Vite keeps server credentials and the old client token out of the browser', async () => {
  const keys = ['TMDB_READ_ACCESS_TOKEN', 'VITE_TMDB_READ_ACCESS_TOKEN', 'DATABASE_URL']
  for (const key of keys) process.env[key] = 'test-only'
  for (const command of ['serve', 'build']) {
    const { env } = await resolveConfig({}, command)
    for (const key of keys) assert.ok(!(key in env), key)
  }
})
