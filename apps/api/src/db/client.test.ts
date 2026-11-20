import type { Pool } from 'pg'
import type { Logger } from 'pino'
import { describe, expect, it, vi } from 'vitest'
import { createDatabase } from './index.js'

function createFakePool() {
  const listeners = new Map<string, (error: Error) => void>()
  const query = vi.fn(() => Promise.resolve({ rows: [{ '?column?': 1 }] }))
  const end = vi.fn(() => Promise.resolve(undefined))
  const on = vi.fn((event: string, listener: (error: Error) => void) => {
    listeners.set(event, listener)
    return pool
  })
  const pool = { query, end, on } as unknown as Pool
  return { end, listeners, pool, query }
}

describe('createDatabase', () => {
  it('consulta la base y mide la latencia', async () => {
    const { pool, query } = createFakePool()
    const database = createDatabase('postgresql://localhost/test', {
      poolFactory: () => pool,
    })

    const result = await database.checkHealth()

    expect(query).toHaveBeenCalledWith('select 1')
    expect(result.latencyMs).toBeGreaterThanOrEqual(0)
  })

  it('cierra el pool', async () => {
    const { end, pool } = createFakePool()
    const database = createDatabase('postgresql://localhost/test', {
      poolFactory: () => pool,
    })

    await database.close()

    expect(end).toHaveBeenCalledOnce()
  })

  it('registra los errores del pool', () => {
    const { listeners, pool } = createFakePool()
    const logger = { error: vi.fn() } as unknown as Logger
    createDatabase('postgresql://localhost/test', {
      poolFactory: () => pool,
      logger,
    })

    const listener = listeners.get('error')
    const error = new Error('conexión perdida')
    listener?.(error)

    expect(logger.error).toHaveBeenCalledWith({ err: error }, 'database_pool_error')
  })
})
