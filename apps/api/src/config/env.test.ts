import { describe, expect, it } from 'vitest'
import { loadEnv } from './env.js'

const DATABASE_URL = 'postgresql://cpgmae:cpgmae@localhost:5434/cpgmae_test'
const BETTER_AUTH_SECRET = 'test-secret-with-at-least-thirty-two-characters'

function environment(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return { DATABASE_URL, BETTER_AUTH_SECRET, ...overrides }
}

describe('loadEnv', () => {
  it('aplica los valores por defecto', () => {
    expect(loadEnv(environment())).toEqual({
      NODE_ENV: 'development',
      PORT: 3001,
      LOG_LEVEL: 'info',
      APP_VERSION: '0.0.0',
      TRUST_PROXY: false,
      DATABASE_URL,
      BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: 'http://localhost:3001',
      BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
      UPLOAD_DIR: './var/uploads',
    })
  })

  it('acepta una configuración válida', () => {
    expect(
      loadEnv(
        environment({
          NODE_ENV: 'production',
          PORT: '8080',
          LOG_LEVEL: 'debug',
          APP_VERSION: '1.2.3',
          TRUST_PROXY: 'loopback',
          UPLOAD_DIR: '/var/lib/cpgmae/uploads',
        }),
      ),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      LOG_LEVEL: 'debug',
      APP_VERSION: '1.2.3',
      TRUST_PROXY: 'loopback',
      DATABASE_URL,
      BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: 'http://localhost:3001',
      BETTER_AUTH_TRUSTED_ORIGINS: 'http://localhost:3000',
      UPLOAD_DIR: '/var/lib/cpgmae/uploads',
    })
  })

  it('conserva un UPLOAD_DIR explícito en desarrollo', () => {
    expect(loadEnv(environment({ UPLOAD_DIR: './almacenamiento-local' })).UPLOAD_DIR).toBe(
      './almacenamiento-local',
    )
  })

  it('exige UPLOAD_DIR en producción', () => {
    expect(() => loadEnv(environment({ NODE_ENV: 'production' }))).toThrow(/UPLOAD_DIR/)
  })

  it('exige UPLOAD_DIR absoluto en producción', () => {
    expect(() =>
      loadEnv(environment({ NODE_ENV: 'production', UPLOAD_DIR: 'var/uploads' })),
    ).toThrow(/UPLOAD_DIR.*absoluta/)
  })

  it('interpreta la política de proxy booleana y numérica', () => {
    expect(loadEnv(environment({ TRUST_PROXY: 'true' })).TRUST_PROXY).toBe(true)
    expect(loadEnv(environment({ TRUST_PROXY: 'false' })).TRUST_PROXY).toBe(false)
    expect(loadEnv(environment({ TRUST_PROXY: '2' })).TRUST_PROXY).toBe(2)
  })

  it('ignora variables desconocidas', () => {
    expect(loadEnv(environment({ OTRA_VARIABLE: 'valor' }))).not.toHaveProperty('OTRA_VARIABLE')
  })

  it('rechaza un puerto inválido sin exponer el valor', () => {
    expect(() => loadEnv(environment({ PORT: 'abc' }))).toThrow(/PORT/)
    expect(() => loadEnv(environment({ PORT: 'abc' }))).not.toThrow(/abc/)
    expect(() => loadEnv(environment({ PORT: '0' }))).toThrow(/PORT/)
    expect(() => loadEnv(environment({ PORT: '70000' }))).toThrow(/PORT/)
    expect(() => loadEnv(environment({ PORT: '1.5' }))).toThrow(/PORT/)
  })

  it('rechaza un entorno o nivel de log inválido', () => {
    expect(() => loadEnv(environment({ NODE_ENV: 'staging' }))).toThrow(/NODE_ENV/)
    expect(() => loadEnv(environment({ LOG_LEVEL: 'verbose' }))).toThrow(/LOG_LEVEL/)
  })

  it('exige una URL de PostgreSQL válida', () => {
    expect(() => loadEnv({ BETTER_AUTH_SECRET })).toThrow(/DATABASE_URL/)
    expect(() => loadEnv({ BETTER_AUTH_SECRET, DATABASE_URL: 'https://example.com' })).toThrow(
      /DATABASE_URL/,
    )
    expect(() => loadEnv({ BETTER_AUTH_SECRET, DATABASE_URL: 'no-es-url' })).toThrow(/DATABASE_URL/)
  })

  it('exige un secreto de Better Auth de al menos 32 caracteres', () => {
    expect(() => loadEnv({ DATABASE_URL })).toThrow(/BETTER_AUTH_SECRET/)
    expect(() => loadEnv({ DATABASE_URL, BETTER_AUTH_SECRET: 'corto' })).toThrow(
      /BETTER_AUTH_SECRET/,
    )
  })
})
