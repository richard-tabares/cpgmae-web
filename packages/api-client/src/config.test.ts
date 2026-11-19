import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_BASE_URL,
  DEFAULT_TIMEOUT_MS,
  isBrowserRuntime,
  resolveBaseUrl,
  resolveTimeout,
} from './config.js'
import { ConfigurationApiError } from './errors.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveBaseUrl', () => {
  it('exige una URL base en servidor', () => {
    expect(() => resolveBaseUrl()).toThrow(ConfigurationApiError)
  })

  it('rechaza una URL relativa en servidor', () => {
    expect(() => resolveBaseUrl('/api/v1')).toThrow(ConfigurationApiError)
  })

  it('normaliza la barra final', () => {
    expect(resolveBaseUrl('http://localhost:3001/api/v1/')).toBe('http://localhost:3001/api/v1')
  })

  it('rechaza una URL vacía', () => {
    expect(() => resolveBaseUrl('   ')).toThrow(ConfigurationApiError)
  })

  it('usa /api/v1 en navegador', () => {
    vi.stubGlobal('window', {})
    expect(isBrowserRuntime()).toBe(true)
    expect(resolveBaseUrl()).toBe(DEFAULT_BASE_URL)
    expect(resolveBaseUrl('/api/v1')).toBe('/api/v1')
  })
})

describe('resolveTimeout', () => {
  it('usa 10 segundos por defecto', () => {
    expect(resolveTimeout()).toBe(DEFAULT_TIMEOUT_MS)
  })

  it('acepta un tiempo positivo', () => {
    expect(resolveTimeout(500)).toBe(500)
  })

  it('rechaza tiempos inválidos', () => {
    expect(() => resolveTimeout(0)).toThrow(ConfigurationApiError)
    expect(() => resolveTimeout(-1)).toThrow(ConfigurationApiError)
    expect(() => resolveTimeout(Number.NaN)).toThrow(ConfigurationApiError)
    expect(() => resolveTimeout(Number.POSITIVE_INFINITY)).toThrow(ConfigurationApiError)
  })
})
