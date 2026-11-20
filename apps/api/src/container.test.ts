import { describe, expect, it, vi } from 'vitest'
import { loadEnv } from './config/env.js'
import { createContainer } from './container.js'
import { createFakeDatabase } from './db/test/fake-database.js'

describe('createContainer', () => {
  it('inyecta la base de datos y cierra sus recursos', async () => {
    const database = createFakeDatabase()
    const close = vi.spyOn(database, 'close')
    const container = createContainer(
      loadEnv({
        NODE_ENV: 'test',
        LOG_LEVEL: 'silent',
        APP_VERSION: 'test',
        DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
        BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
      }),
      { database },
    )

    expect(container.database).toBe(database)
    expect(container.readinessService).toBeDefined()

    await container.close()

    expect(close).toHaveBeenCalledOnce()
  })
})
