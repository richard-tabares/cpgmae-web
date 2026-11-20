import { describe, expect, it, vi } from 'vitest'
import { loadEnv } from './config/env.js'
import { createContainer } from './container.js'
import { createFakeDatabase } from './db/test/fake-database.js'
import { resolveUploadDir } from './storage/upload-dir.js'

describe('createContainer', () => {
  it('inyecta la base de datos y cierra sus recursos', async () => {
    const database = createFakeDatabase()
    const close = vi.spyOn(database, 'close')
    const env = loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      APP_VERSION: 'test',
      DATABASE_URL: 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test',
      BETTER_AUTH_SECRET: 'test-secret-with-at-least-thirty-two-characters',
    })
    const container = createContainer(env, { database })

    expect(container.database).toBe(database)
    expect(container.uploadDir).toBe(resolveUploadDir(env.UPLOAD_DIR))
    expect(container.readinessService).toBeDefined()

    await container.close()

    expect(close).toHaveBeenCalledOnce()
  })
})
