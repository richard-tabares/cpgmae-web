import type { Pool } from 'pg'

export async function assertPostgres18(pool: Pool): Promise<void> {
  const result = await pool.query<{ version: number }>(
    "select current_setting('server_version_num')::int as version",
  )
  const row = result.rows[0]

  if (row === undefined || row.version < 180_000) {
    throw new Error('Se requiere PostgreSQL 18 o superior con la función uuidv7().')
  }

  try {
    await pool.query('select uuidv7()')
  } catch {
    throw new Error('Se requiere PostgreSQL 18 o superior con la función uuidv7().')
  }
}
