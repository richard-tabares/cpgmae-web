import type { Request } from 'express'
import { AppError } from './errors/app-error.js'

export type RequestActor = {
  userId: string
  ipAddress: string | null
  userAgent: string | null
  requestId: string | null
}

export function requestActor(request: Request): RequestActor {
  const context = request.auth
  if (context === undefined) {
    throw new AppError('UNAUTHORIZED', 'Debes iniciar sesión.')
  }

  const userAgent = request.headers['user-agent']

  return {
    userId: context.user.id,
    ipAddress: request.ip ?? null,
    userAgent: typeof userAgent === 'string' ? userAgent : null,
    requestId: request.requestId ?? null,
  }
}
