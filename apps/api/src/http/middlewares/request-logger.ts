import type { NextFunction, Request, Response } from 'express'
import type { Logger } from 'pino'

export function createRequestLogger(logger: Logger) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const startedAt = performance.now()

    response.on('finish', () => {
      const durationMs = Math.round((performance.now() - startedAt) * 100) / 100
      const path = request.originalUrl.split('?')[0] ?? '/'

      logger.info(
        {
          requestId: request.requestId,
          method: request.method,
          path,
          status: response.statusCode,
          durationMs,
        },
        'request_completed',
      )
    })

    next()
  }
}
