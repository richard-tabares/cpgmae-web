import { describe, expect, it } from 'vitest'
import {
  ERROR_CODES,
  HTTP_STATUS_BY_ERROR_CODE,
  apiErrorSchema,
  errorResponseSchema,
} from './errors.js'

describe('catálogo de errores', () => {
  it('contiene los siete códigos', () => {
    expect(ERROR_CODES).toEqual([
      'VALIDATION_ERROR',
      'UNAUTHORIZED',
      'FORBIDDEN',
      'NOT_FOUND',
      'CONFLICT',
      'RATE_LIMITED',
      'INTERNAL_ERROR',
    ])
  })

  it('mapea cada código a su estado HTTP', () => {
    expect(HTTP_STATUS_BY_ERROR_CODE).toEqual({
      VALIDATION_ERROR: 400,
      UNAUTHORIZED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      RATE_LIMITED: 429,
      INTERNAL_ERROR: 500,
    })
  })

  it.each(ERROR_CODES)('acepta el código %s', (code) => {
    const result = apiErrorSchema.safeParse({
      code,
      message: 'Error de prueba',
      requestId: 'req-1',
    })
    expect(result.success).toBe(true)
  })

  it('rechaza un código desconocido', () => {
    const result = apiErrorSchema.safeParse({
      code: 'TEAPOT',
      message: 'Error de prueba',
      requestId: 'req-1',
    })
    expect(result.success).toBe(false)
  })

  it('rechaza mensaje o requestId vacíos', () => {
    expect(
      apiErrorSchema.safeParse({ code: 'VALIDATION_ERROR', message: '', requestId: 'req-1' })
        .success,
    ).toBe(false)
    expect(
      apiErrorSchema.safeParse({ code: 'VALIDATION_ERROR', message: 'Error', requestId: '' })
        .success,
    ).toBe(false)
  })

  it('acepta details opcionales', () => {
    const result = apiErrorSchema.safeParse({
      code: 'VALIDATION_ERROR',
      message: 'Error de prueba',
      requestId: 'req-1',
      details: { field: 'name' },
    })
    expect(result.success).toBe(true)
  })
})

describe('errorResponseSchema', () => {
  it('parsea el formato uniforme', () => {
    const parsed = errorResponseSchema.parse({
      error: {
        code: 'NOT_FOUND',
        message: 'No encontrado',
        requestId: 'req-1',
      },
    })
    expect(parsed).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'No encontrado',
        requestId: 'req-1',
      },
    })
  })

  it('ignora campos desconocidos en la respuesta', () => {
    const parsed = errorResponseSchema.parse({
      error: {
        code: 'NOT_FOUND',
        message: 'No encontrado',
        requestId: 'req-1',
        extra: true,
      },
      extra: true,
    })
    expect(parsed).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'No encontrado',
        requestId: 'req-1',
      },
    })
  })

  it('rechaza un error sin código', () => {
    expect(
      errorResponseSchema.safeParse({ error: { message: 'Error', requestId: 'req-1' } }).success,
    ).toBe(false)
  })
})
