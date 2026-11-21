import { authMeResponseSchema } from '@cpgmae/contracts/auth'
import type { Request, Response } from 'express'
import { AppError } from '../../http/errors/app-error.js'
import type { AuthContext } from './auth-context.js'

export function getMeController(request: Request, response: Response): void {
  const context = request.auth

  if (context === undefined) {
    throw new AppError('UNAUTHORIZED', 'Debes iniciar sesión.')
  }

  const payload = authMeResponseSchema.parse({
    data: toAuthMeData(context),
    meta: {},
  })

  response.status(200).json(payload)
}

function toAuthMeData(context: AuthContext) {
  return {
    user: context.user,
    session: {
      id: context.session.id,
      createdAt: context.session.createdAt.toISOString(),
      expiresAt: context.session.expiresAt.toISOString(),
    },
    roles: context.roles,
    permissions: context.permissions,
    mfaRequired: context.mfaRequired,
    mustChangePassword: context.mustChangePassword,
  }
}
