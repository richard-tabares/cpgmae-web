import { describe, expect, it } from 'vitest'
import { loadEnv } from './env.js'

describe('loadEnv', () => {
  it('aplica los valores por defecto', () => {
    expect(loadEnv({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3001,
      LOG_LEVEL: 'info',
      APP_VERSION: '0.0.0',
      TRUST_PROXY: false,
    })
  })

  it('acepta una configuración válida', () => {
    expect(
      loadEnv({
        NODE_ENV: 'production',
        PORT: '8080',
        LOG_LEVEL: 'debug',
        APP_VERSION: '1.2.3',
        TRUST_PROXY: 'loopback',
      }),
    ).toEqual({
      NODE_ENV: 'production',
      PORT: 8080,
      LOG_LEVEL: 'debug',
      APP_VERSION: '1.2.3',
      TRUST_PROXY: 'loopback',
    })
  })

  it('interpreta la política de proxy booleana y numérica', () => {
    expect(loadEnv({ TRUST_PROXY: 'true' }).TRUST_PROXY).toBe(true)
    expect(loadEnv({ TRUST_PROXY: 'false' }).TRUST_PROXY).toBe(false)
    expect(loadEnv({ TRUST_PROXY: '2' }).TRUST_PROXY).toBe(2)
  })

  it('ignora variables desconocidas', () => {
    expect(loadEnv({ OTRA_VARIABLE: 'valor' })).not.toHaveProperty('OTRA_VARIABLE')
  })

  it('rechaza un puerto inválido sin exponer el valor', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(/PORT/)
    expect(() => loadEnv({ PORT: 'abc' })).not.toThrow(/abc/)
    expect(() => loadEnv({ PORT: '0' })).toThrow(/PORT/)
    expect(() => loadEnv({ PORT: '70000' })).toThrow(/PORT/)
    expect(() => loadEnv({ PORT: '1.5' })).toThrow(/PORT/)
  })

  it('rechaza un entorno o nivel de log inválido', () => {
    expect(() => loadEnv({ NODE_ENV: 'staging' })).toThrow(/NODE_ENV/)
    expect(() => loadEnv({ LOG_LEVEL: 'verbose' })).toThrow(/LOG_LEVEL/)
  })
})
