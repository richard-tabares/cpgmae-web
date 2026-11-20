import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../../../http/errors/app-error.js'
import type { AuthContextService } from '../auth-context.js'
import { isSessionExpired } from '../authorization.js'

export function createRequireSession(authContextService: AuthContextService) {
  return async (request: Request, _response: Response, next: NextFunction): Promise<void> => {
    const context = await authContextService.fromRequest(request)

    if (context === null) {
      next(new AppError('UNAUTHORIZED', 'Debes iniciar sesión.'))
      return
    }

    if (isSessionExpired(context.session.createdAt, new Date())) {
      next(
        new AppError('UNAUTHORIZED', 'La sesión expiró.', {
          details: { reason: 'session_expired' },
        }),
      )
      return
    }

    request.auth = context
    next()
  }
}
