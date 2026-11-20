import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('une clases y descarta valores falsy', () => {
    expect(cn('a', undefined, null, false, 'b')).toBe('a b')
  })

  it('devuelve una cadena vacía sin clases', () => {
    expect(cn()).toBe('')
  })
})
