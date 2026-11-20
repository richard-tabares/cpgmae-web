import { randomUUID } from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'
import { uuidSchema } from '@cpgmae/contracts'

export const REQUEST_ID_HEADER = 'x-request-id'

export function createRequestIdMiddleware(generate: () => string = randomUUID) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const incoming = request.get(REQUEST_ID_HEADER)
    const requestId =
      incoming !== undefined && uuidSchema.safeParse(incoming).success ? incoming : generate()

    request.requestId = requestId
    request.headers[REQUEST_ID_HEADER] = requestId
    response.setHeader(REQUEST_ID_HEADER, requestId)
    next()
  }
}
