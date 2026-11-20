import { loadEnv } from '../../src/config/env.js'

export function resolveDatabaseUrl(test: boolean): string {
  if (test) {
    const url = process.env.TEST_DATABASE_URL
    if (url === undefined || url.trim().length === 0) {
      throw new Error('Falta TEST_DATABASE_URL para ejecutar operaciones sobre la base de pruebas.')
    }
    return url
  }

  return loadEnv().DATABASE_URL
}
