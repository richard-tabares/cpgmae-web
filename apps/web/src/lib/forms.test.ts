import { describe, expect, it } from 'vitest'
import { readText } from './forms'

describe('readText', () => {
  it('devuelve el texto del campo', () => {
    const form = new FormData()
    form.set('title', 'Hola')
    expect(readText(form, 'title')).toBe('Hola')
  })

  it('devuelve vacío cuando no existe', () => {
    expect(readText(new FormData(), 'missing')).toBe('')
  })

  it('devuelve vacío cuando el valor es un archivo', () => {
    const form = new FormData()
    form.set('file', new File(['x'], 'x.txt'))
    expect(readText(form, 'file')).toBe('')
  })
})
