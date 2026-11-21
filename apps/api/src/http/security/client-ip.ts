import type { RequestHandler } from 'express'
import type { Env } from '../../config/env.js'

export const CLIENT_IP_HEADER = 'x-cpgmae-client-ip'

export function isTrustProxyEnabled(value: Env['TRUST_PROXY']): boolean {
  if (value === true) return true
  if (value === false) return false
  if (typeof value === 'number') return value > 0

  const normalized = value.trim().toLowerCase()
  return normalized.length > 0 && normalized !== 'false' && normalized !== '0'
}

function firstForwardedValue(value: string | null): string | null {
  if (value === null) return null
  const first = value.split(',')[0]?.trim()
  return first !== undefined && first.length > 0 ? first : null
}

export function getClientIp(
  headers: Headers,
  trustProxy: Env['TRUST_PROXY'],
  nodeEnv: Env['NODE_ENV'],
): string | null {
  if (isTrustProxyEnabled(trustProxy)) {
    return (
      firstForwardedValue(headers.get('x-forwarded-for')) ??
      headers.get('x-real-ip')?.trim() ??
      headers.get(CLIENT_IP_HEADER)?.trim() ??
      null
    )
  }

  const direct = headers.get(CLIENT_IP_HEADER)?.trim()
  if (direct !== undefined && direct.length > 0) return direct
  if (nodeEnv === 'production') return null
  return '127.0.0.1'
}

export function createClientIpMiddleware(): RequestHandler {
  return (request, response, next) => {
    void response
    const ip = request.ip?.trim()
    if (ip === undefined || ip.length === 0) {
      delete request.headers[CLIENT_IP_HEADER]
    } else {
      request.headers[CLIENT_IP_HEADER] = ip
    }
    next()
  }
}
