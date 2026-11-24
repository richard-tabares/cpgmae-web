import { HttpApiError } from '@cpgmae/api-client'
import { describe, expect, it } from 'vitest'
import { getFieldErrors, getFormError } from './form-errors'

describe('errores de formulario', () => {
  it('extrae errores por campo', () => {
    const error = new HttpApiError('VALIDATION_ERROR', 'La solicitud no es válida.', {
      status: 400,
      details: {
        issues: [
          { path: 'title', message: 'El título es obligatorio.' },
          { path: 'categoryIds', message: 'Selecciona una categoría.' },
        ],
      },
    })

    expect(getFieldErrors(error)).toEqual({
      title: 'El título es obligatorio.',
      categoryIds: 'Selecciona una categoría.',
    })
    expect(getFormError(error)).toBeNull()
  })

  it('devuelve el mensaje general cuando no hay campos', () => {
    const error = new HttpApiError('CONFLICT', 'El slug ya existe.', { status: 409 })
    expect(getFieldErrors(error)).toEqual({})
    expect(getFormError(error)).toBe('El slug ya existe.')
  })

  it('devuelve mensaje genérico para errores desconocidos', () => {
    expect(getFormError(new Error('boom'))).toBe(
      'Ocurrió un error inesperado. Inténtalo de nuevo.',
    )
  })
})
