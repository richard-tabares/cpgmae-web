import { drizzle } from 'drizzle-orm/node-postgres'
import type { Pool } from 'pg'
import type { Database } from '../client.js'
import * as schema from '../schema/index.js'

export type FakeDatabaseOptions = {
  failHealth?: boolean
  latencyMs?: number
}

export function createFakeDatabase(options: FakeDatabaseOptions = {}): Database {
  const pool = {} as Pool
  const db = drizzle(pool, { schema })

  return {
    db,
    pool,
    checkHealth: () => {
      if (options.failHealth === true) {
        return Promise.reject(new Error('Base de datos no disponible'))
      }

      return Promise.resolve({ latencyMs: options.latencyMs ?? 1 })
    },
    close: () => Promise.resolve(),
  }
}
