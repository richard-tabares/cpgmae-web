import type { Pool } from 'pg'
import { describe, expect, it, vi } from 'vitest'
import { assertPostgres18 } from './postgres-version.js'

function createPool(version: number, hasUuidv7 = true): Pool {
  const query = vi.fn((statement: string) => {
    if (statement.includes('uuidv7()')) {
      if (!hasUuidv7) throw new Error('function uuidv7() does not exist')
      return Promise.resolve({ rows: [{ uuidv7: '01a1f6e0-ed25-70a0-a4b6-435e50c4eb54' }] })
    }
    return Promise.resolve({ rows: [{ version }] })
  })

  return { query } as unknown as Pool
}

describe('assertPostgres18', () => {
  it('acepta PostgreSQL 18 con uuidv7', async () => {
    await expect(assertPostgres18(createPool(180_000))).resolves.toBeUndefined()
  })

  it('rechaza versiones anteriores a PostgreSQL 18', async () => {
    await expect(assertPostgres18(createPool(170_000))).rejects.toThrow(/PostgreSQL 18/)
  })

  it('rechaza la ausencia de uuidv7', async () => {
    await expect(assertPostgres18(createPool(180_000, false))).rejects.toThrow(/uuidv7/)
  })
})
