import { describe, expect, it } from 'vitest'
import { getClientIp, isTrustProxyEnabled } from './client-ip.js'

describe('IP del cliente', () => {
  it('usa las cabeceras reenviadas solo cuando el proxy es confiable', () => {
    const headers = new Headers({
      'x-forwarded-for': '203.0.113.10, 10.0.0.1',
      'x-real-ip': '198.51.100.20',
      'x-cpgmae-client-ip': '192.0.2.30',
    })

    expect(getClientIp(headers, true, 'production')).toBe('203.0.113.10')
    expect(getClientIp(headers, 1, 'production')).toBe('203.0.113.10')
    expect(getClientIp(headers, 'loopback', 'production')).toBe('203.0.113.10')
  })

  it('usa la IP directa inyectada cuando el proxy no es confiable', () => {
    const headers = new Headers({
      'x-forwarded-for': '203.0.113.10',
      'x-cpgmae-client-ip': '192.0.2.30',
    })

    expect(getClientIp(headers, false, 'production')).toBe('192.0.2.30')
    expect(getClientIp(headers, 0, 'production')).toBe('192.0.2.30')
    expect(getClientIp(headers, 'false', 'production')).toBe('192.0.2.30')
  })

  it('usa 127.0.0.1 como respaldo fuera de producción y null en producción', () => {
    const headers = new Headers()
    expect(getClientIp(headers, false, 'development')).toBe('127.0.0.1')
    expect(getClientIp(headers, false, 'test')).toBe('127.0.0.1')
    expect(getClientIp(headers, false, 'production')).toBeNull()
  })

  it('cae a x-real-ip y a la cabecera directa si falta x-forwarded-for', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.20' }), true, 'production')).toBe(
      '198.51.100.20',
    )
    expect(
      getClientIp(new Headers({ 'x-cpgmae-client-ip': '192.0.2.30' }), true, 'production'),
    ).toBe('192.0.2.30')
    expect(getClientIp(new Headers(), true, 'production')).toBeNull()
  })

  it('interpreta la política de proxy', () => {
    expect(isTrustProxyEnabled(true)).toBe(true)
    expect(isTrustProxyEnabled(2)).toBe(true)
    expect(isTrustProxyEnabled('loopback')).toBe(true)
    expect(isTrustProxyEnabled(false)).toBe(false)
    expect(isTrustProxyEnabled(0)).toBe(false)
    expect(isTrustProxyEnabled('false')).toBe(false)
    expect(isTrustProxyEnabled('0')).toBe(false)
    expect(isTrustProxyEnabled('')).toBe(false)
  })
})
