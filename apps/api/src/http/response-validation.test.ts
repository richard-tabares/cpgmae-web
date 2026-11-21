import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { AppError } from './errors/app-error.js'
import { validateResponse } from './response-validation.js'

const contract = z.object({ id: z.uuid(), name: z.string().min(1) }).strict()
const id = '123e4567-e89b-42d3-a456-426614174000'

describe('validateResponse', () => {
  it('devuelve la respuesta tipada cuando cumple el contrato', () => {
    expect(validateResponse(contract, { id, name: 'Contrato' })).toEqual({ id, name: 'Contrato' })
  })

  it('falla con INTERNAL_ERROR cuando falta un campo', () => {
    try {
      validateResponse(contract, { id }, 'recurso')
      throw new Error('No se lanzó el error esperado')
    } catch (error) {
      expect(error).toBeInstanceOf(AppError)
      expect(error).toMatchObject({
        status: 500,
        code: 'INTERNAL_ERROR',
        message: 'La recurso no cumple el contrato compartido.',
      })
    }
  })
})
