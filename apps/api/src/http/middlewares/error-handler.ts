import type { NextFunction, Request, Response } from 'express'
import type { Logger } from 'pino'
import { AppError } from '../errors/app-error.js'

type BodyParserError = Error & { type?: string; status?: number }
type MulterLikeError = Error & { name: string; code?: string }

function isBodyParserError(error: unknown): error is BodyParserError {
  return error instanceof Error && ('type' in error || 'status' in error)
}

function isMulterError(error: unknown): error is MulterLikeError {
  return error instanceof Error && error.name === 'MulterError'
}

function toAppError(error: unknown): AppError | undefined {
  if (error instanceof AppError) return error

  if (isMulterError(error)) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return new AppError('PAYLOAD_TOO_LARGE', 'El archivo excede el tamaño permitido.')
    }
    return new AppError('VALIDATION_ERROR', 'No se pudo procesar el archivo.')
  }

  if (isBodyParserError(error)) {
    if (error.type === 'entity.too.large') {
      return new AppError('PAYLOAD_TOO_LARGE', 'La solicitud excede el tamaño permitido.')
    }

    if (error.type === 'entity.parse.failed') {
      return new AppError('VALIDATION_ERROR', 'El cuerpo de la solicitud no es válido.', {
        details: {
          issues: [{ path: '', message: 'El cuerpo debe ser un JSON válido.' }],
        },
      })
    }
  }

  return undefined
}

export function createErrorHandler({ logger }: { logger: Logger }) {
  return (error: unknown, request: Request, response: Response, next: NextFunction): void => {
    if (response.headersSent) {
      next(error)
      return
    }

    const requestId = request.requestId
    const appError = toAppError(error)

    if (appError !== undefined) {
      const payload = {
        requestId,
        status: appError.status,
        code: appError.code,
      }

      if (appError.status >= 500) {
        logger.error({ ...payload, err: appError }, 'request_error')
      } else {
        logger.warn(payload, 'request_error')
      }

      response.status(appError.status).json({
        error: {
          code: appError.code,
          message: appError.message,
          requestId,
          ...(appError.details === undefined ? {} : { details: appError.details }),
        },
      })
      return
    }

    logger.error({ err: error, requestId }, 'unhandled_error')
    response.status(500).json({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error inesperado.',
        requestId,
      },
    })
  }
}
