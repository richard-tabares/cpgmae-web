import { HTTP_STATUS_BY_ERROR_CODE } from '@cpgmae/contracts'
import type { ErrorCode } from '@cpgmae/contracts'
import type { ZodError } from 'zod'

export type AppErrorOptions = {
  details?: unknown
  cause?: unknown
}

export class AppError extends Error {
  readonly code: ErrorCode
  readonly status: number
  readonly details?: unknown

  constructor(code: ErrorCode, message: string, options: AppErrorOptions = {}) {
    super(message, { cause: options.cause })
    this.name = 'AppError'
    this.code = code
    this.status = HTTP_STATUS_BY_ERROR_CODE[code]
    this.details = options.details
  }
}

export class ValidationError extends AppError {
  constructor(error: ZodError, message = 'La solicitud no es válida.') {
    super('VALIDATION_ERROR', message, {
      details: {
        issues: error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      },
    })
  }
}
