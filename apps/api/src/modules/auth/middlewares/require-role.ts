import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../../../http/errors/app-error.js'
import type { AuthContextService } from '../auth-context.js'
import { createRequireSession } from './require-session.js'

export function createRequireRole(
  authContextService: AuthContextService,
  ...requiredRoles: string[]
) {
  const requireSession = createRequireSession(authContextService)

  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    await requireSession(request, response, (error?: unknown) => {
      if (error !== undefined) {
        next(error)
        return
      }

      const context = request.auth
      if (context === undefined) {
        next(new AppError('UNAUTHORIZED', 'Debes iniciar sesión.'))
        return
      }

      if (context.mfaRequired) {
        next(
          new AppError('FORBIDDEN', 'Debes configurar el segundo factor.', {
            details: { reason: 'mfa_required' },
          }),
        )
        return
      }

      if (context.mustChangePassword) {
        next(
          new AppError('FORBIDDEN', 'Debes cambiar la contraseña temporal.', {
            details: { reason: 'password_change_required' },
          }),
        )
        return
      }

      if (!requiredRoles.some((role) => context.roles.includes(role))) {
        next(
          new AppError('FORBIDDEN', 'No tienes el rol requerido.', {
            details: {
              reason: 'role_required',
              requiredRoles,
            },
          }),
        )
        return
      }

      next()
    })
  }
}
