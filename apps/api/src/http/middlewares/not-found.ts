import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors/app-error.js'

export function createNotFoundHandler() {
  return (_request: Request, _response: Response, next: NextFunction): void => {
    next(new AppError('NOT_FOUND', 'El recurso solicitado no existe.'))
  }
}
