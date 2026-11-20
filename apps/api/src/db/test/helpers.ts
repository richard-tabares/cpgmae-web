import { drizzle } from 'drizzle-orm/node-postgres'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from '../schema/index.js'

export function createTestPool(): Pool {
  const connectionString = process.env.TEST_DATABASE_URL

  if (connectionString === undefined || connectionString.trim().length === 0) {
    throw new Error('Falta TEST_DATABASE_URL para ejecutar las pruebas de integración.')
  }

  return new Pool({ connectionString })
}

export async function withRollbackTransaction<T>(
  callback: (db: NodePgDatabase<typeof schema>) => Promise<T>,
): Promise<T> {
  const pool = createTestPool()
  const client = await pool.connect()

  try {
    await client.query('begin')
    const db = drizzle(client, { schema })
    return await callback(db)
  } finally {
    await client.query('rollback')
    client.release()
    await pool.end()
  }
}
