import type { RequestHandler } from 'express'
import { AppError } from '../errors/app-error.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export type OriginGuardOptions = {
  allowedOrigins: readonly string[]
}

function normalizeOrigin(value: string): string | null {
  const trimmed = value.trim().replace(/\/$/, '')
  if (trimmed.length === 0 || trimmed.toLowerCase() === 'null') return null

  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

function originFromHeader(value: string): string | null {
  const trimmed = value.trim().replace(/\/$/, '')
  if (trimmed.length === 0 || trimmed.toLowerCase() === 'null') return null

  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin === trimmed ? url.origin : null
  } catch {
    return null
  }
}

function originFromReferer(value: string): string | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    return url.origin
  } catch {
    return null
  }
}

export function normalizeAllowedOrigins(values: readonly string[]): string[] {
  const origins = new Set<string>()
  for (const value of values) {
    const origin = normalizeOrigin(value)
    if (origin !== null) origins.add(origin)
  }
  return [...origins]
}

export function createOriginGuard({ allowedOrigins }: OriginGuardOptions): RequestHandler {
  const allowed = new Set(normalizeAllowedOrigins(allowedOrigins))

  return (request, response, next) => {
    void response
    if (SAFE_METHODS.has(request.method)) {
      next()
      return
    }

    const originHeader = request.get('origin')
    const origin =
      originHeader === undefined
        ? originFromReferer(request.get('referer') ?? '')
        : originFromHeader(originHeader)

    if (origin === null || !allowed.has(origin)) {
      next(
        new AppError('FORBIDDEN', 'El origen de la solicitud no está permitido.', {
          details: { reason: 'origin_not_allowed' },
        }),
      )
      return
    }

    next()
  }
}
