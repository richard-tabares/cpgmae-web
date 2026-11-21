import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Request, RequestHandler } from 'express'
import { AppError } from '../errors/app-error.js'

export const CSRF_COOKIE_NAME = 'cpgmae.csrf'
export const CSRF_HEADER_NAME = 'x-csrf-token'
export const CSRF_TTL_MS = 8 * 60 * 60 * 1_000

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const KEY_CONTEXT = 'cpgmae:csrf:v1'
const MAX_CLOCK_SKEW_MS = 60_000

export type CsrfToken = {
  token: string
  expiresAt: Date
}

export type CsrfVerification = { valid: true; expiresAt: Date } | { valid: false }

export type CsrfService = {
  issue: () => CsrfToken
  verify: (token: string) => CsrfVerification
}

export type CreateCsrfServiceOptions = {
  secret: string
  ttlMs?: number
  now?: () => Date
}

type CsrfPayload = {
  v: 1
  iat: number
  nonce: string
}

function deriveKey(secret: string): Buffer {
  return createHmac('sha256', secret).update(KEY_CONTEXT).digest()
}

function sign(payload: string, key: Buffer): string {
  return createHmac('sha256', key).update(payload).digest('base64url')
}

function isCsrfPayload(value: unknown): value is CsrfPayload {
  if (typeof value !== 'object' || value === null) return false
  const payload = value as Record<string, unknown>
  return (
    payload.v === 1 &&
    typeof payload.iat === 'number' &&
    Number.isInteger(payload.iat) &&
    typeof payload.nonce === 'string' &&
    payload.nonce.length >= 16
  )
}

export function createCsrfService({
  secret,
  ttlMs = CSRF_TTL_MS,
  now = () => new Date(),
}: CreateCsrfServiceOptions): CsrfService {
  const key = deriveKey(secret)

  return {
    issue: () => {
      const nowMs = now().getTime()
      const iat = Math.floor(nowMs / 1_000)
      const payload: CsrfPayload = {
        v: 1,
        iat,
        nonce: randomBytes(32).toString('base64url'),
      }
      const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
      return {
        token: `${encoded}.${sign(encoded, key)}`,
        expiresAt: new Date(iat * 1_000 + ttlMs),
      }
    },
    verify: (token) => {
      const parts = token.split('.')
      if (parts.length !== 2) return { valid: false }

      const [encoded, signature] = parts
      if (encoded === undefined || signature === undefined) return { valid: false }

      const expected = Buffer.from(sign(encoded, key), 'base64url')
      let provided: Buffer
      try {
        provided = Buffer.from(signature, 'base64url')
      } catch {
        return { valid: false }
      }

      if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
        return { valid: false }
      }

      let payload: unknown
      try {
        payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
      } catch {
        return { valid: false }
      }

      if (!isCsrfPayload(payload)) return { valid: false }

      const nowMs = now().getTime()
      const issuedAtMs = payload.iat * 1_000
      if (issuedAtMs > nowMs + MAX_CLOCK_SKEW_MS) return { valid: false }

      const expiresAtMs = issuedAtMs + ttlMs
      if (nowMs >= expiresAtMs) return { valid: false }

      return { valid: true, expiresAt: new Date(expiresAtMs) }
    },
  }
}

export function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (cookieHeader === undefined) return null

  for (const segment of cookieHeader.split(';')) {
    const separator = segment.indexOf('=')
    if (separator < 0) continue
    const key = segment.slice(0, separator).trim()
    if (key !== name) continue
    const value = segment.slice(separator + 1).trim()
    try {
      return decodeURIComponent(value)
    } catch {
      return value
    }
  }

  return null
}

function csrfError(): AppError {
  return new AppError('FORBIDDEN', 'La solicitud no superó la validación CSRF.', {
    details: { reason: 'csrf_failed' },
  })
}

export function createCsrfGuard(service: CsrfService): RequestHandler {
  return (request: Request, response, next) => {
    void response
    if (SAFE_METHODS.has(request.method)) {
      next()
      return
    }

    const cookie = readCookie(request.headers.cookie, CSRF_COOKIE_NAME)
    const header = request.get(CSRF_HEADER_NAME)

    if (cookie === null || header === undefined || cookie.length === 0 || cookie !== header) {
      next(csrfError())
      return
    }

    const verification = service.verify(cookie)
    if (!verification.valid) {
      next(csrfError())
      return
    }

    next()
  }
}
