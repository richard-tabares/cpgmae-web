import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AppError, ValidationError } from './app-error.js'

describe('AppError', () => {
  it('asigna código, estado y detalles', () => {
    const error = new AppError('NOT_FOUND', 'No existe', { details: { id: '1' } })

    expect(error.code).toBe('NOT_FOUND')
    expect(error.status).toBe(404)
    expect(error.message).toBe('No existe')
    expect(error.details).toEqual({ id: '1' })
  })

  it('conserva la causa', () => {
    const cause = new Error('origen')
    const error = new AppError('INTERNAL_ERROR', 'Error', { cause })

    expect(error.cause).toBe(cause)
  })
})

describe('ValidationError', () => {
  it('convierte los problemas de Zod en detalles de validación', () => {
    const result = z.object({ title: z.string().min(1) }).safeParse({ title: '' })

    if (result.success) throw new Error('La validación debía fallar')

    const error = new ValidationError(result.error)

    const details = error.details as {
      issues: Array<{ path: string; message: string }>
    }

    expect(error.code).toBe('VALIDATION_ERROR')
    expect(error.status).toBe(400)
    expect(details.issues).toHaveLength(1)
    expect(details.issues[0]?.path).toBe('title')
    expect(typeof details.issues[0]?.message).toBe('string')
  })
})
