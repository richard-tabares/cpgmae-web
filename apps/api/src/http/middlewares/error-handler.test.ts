import type { NextFunction, Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { createLogger } from '../../lib/logger.js'
import { AppError, ValidationError } from '../errors/app-error.js'
import { createErrorHandler } from './error-handler.js'

function createResponse(headersSent = false) {
  const json = vi.fn()
  const status = vi.fn(() => ({ json }))
  return {
    json,
    status,
    response: { headersSent, status, json } as unknown as Response,
  }
}

function createRequest(): Request {
  return { requestId: '123e4567-e89b-42d3-a456-426614174000' } as Request
}

function createNext(): NextFunction {
  return vi.fn()
}

const logger = createLogger(
  { LOG_LEVEL: 'silent', APP_VERSION: 'test' },
  { write: () => undefined },
)

describe('createErrorHandler', () => {
  it('responde un AppError con su estado y detalles', () => {
    const { response, status, json } = createResponse()
    const next = createNext()

    createErrorHandler({ logger })(
      new AppError('NOT_FOUND', 'No existe'),
      createRequest(),
      response,
      next,
    )

    expect(status).toHaveBeenCalledWith(404)
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'NOT_FOUND',
        message: 'No existe',
        requestId: '123e4567-e89b-42d3-a456-426614174000',
      },
    })
    expect(next).not.toHaveBeenCalled()
  })

  it('responde un ValidationError con problemas de validación', () => {
    const result = z.object({ title: z.string().min(1) }).safeParse({ title: '' })
    if (result.success) throw new Error('La validación debía fallar')

    const { response, status, json } = createResponse()

    createErrorHandler({ logger })(
      new ValidationError(result.error),
      createRequest(),
      response,
      createNext(),
    )

    expect(status).toHaveBeenCalledWith(400)

    const payload = json.mock.calls[0]?.[0] as {
      error: {
        code: string
        message: string
        requestId: string
        details: { issues: Array<{ path: string; message: string }> }
      }
    }

    expect(payload.error.code).toBe('VALIDATION_ERROR')
    expect(payload.error.message).toBe('La solicitud no es válida.')
    expect(payload.error.requestId).toBe('123e4567-e89b-42d3-a456-426614174000')
    expect(payload.error.details.issues).toHaveLength(1)
    expect(payload.error.details.issues[0]?.path).toBe('title')
    expect(typeof payload.error.details.issues[0]?.message).toBe('string')
  })

  it('traduce un JSON inválido a VALIDATION_ERROR', () => {
    const { response, status, json } = createResponse()
    const error = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
      status: 400,
    })

    createErrorHandler({ logger })(error, createRequest(), response, createNext())

    expect(status).toHaveBeenCalledWith(400)
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'El cuerpo de la solicitud no es válido.',
        requestId: '123e4567-e89b-42d3-a456-426614174000',
        details: {
          issues: [{ path: '', message: 'El cuerpo debe ser un JSON válido.' }],
        },
      },
    })
  })

  it('traduce un cuerpo demasiado grande a PAYLOAD_TOO_LARGE', () => {
    const { response, status, json } = createResponse()
    const error = Object.assign(new Error('too large'), {
      type: 'entity.too.large',
      status: 413,
    })

    createErrorHandler({ logger })(error, createRequest(), response, createNext())

    expect(status).toHaveBeenCalledWith(413)
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'La solicitud excede el tamaño permitido.',
        requestId: '123e4567-e89b-42d3-a456-426614174000',
      },
    })
  })

  it('oculta el stack y la causa en un error inesperado', () => {
    const { response, status, json } = createResponse()
    const error = new Error('detalle interno')

    createErrorHandler({ logger })(error, createRequest(), response, createNext())

    expect(status).toHaveBeenCalledWith(500)
    expect(json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocurrió un error inesperado.',
        requestId: '123e4567-e89b-42d3-a456-426614174000',
      },
    })

    const payload = json.mock.calls[0]?.[0] as { error: Record<string, unknown> }
    expect(JSON.stringify(payload)).not.toContain('detalle interno')
    expect(payload.error).not.toHaveProperty('stack')
  })

  it('delega en Express cuando las cabeceras ya fueron enviadas', () => {
    const { response, status, json } = createResponse(true)
    const next = createNext()
    const error = new Error('tarde')

    createErrorHandler({ logger })(error, createRequest(), response, next)

    expect(next).toHaveBeenCalledWith(error)
    expect(status).not.toHaveBeenCalled()
    expect(json).not.toHaveBeenCalled()
  })
})
