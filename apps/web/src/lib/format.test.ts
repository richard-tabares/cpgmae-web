import { describe, expect, it } from 'vitest'
import { formatCurrency, formatFileSize, truncate } from './format'

describe('formatCurrency', () => {
  it('formatea pesos colombianos', () => {
    expect(formatCurrency('1234.5')).toContain('$')
    expect(formatCurrency('1234.5')).toContain('1.234')
  })

  it('maneja valores vacíos', () => {
    expect(formatCurrency(null)).toBe('No registra')
  })
})

describe('formatFileSize', () => {
  it('convierte bytes a unidades legibles', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.0 MB')
  })
})

describe('truncate', () => {
  it('recorta y agrega elipsis', () => {
    expect(truncate('abcdefghij', 5)).toBe('abcde…')
    expect(truncate('abc', 5)).toBe('abc')
  })
})
