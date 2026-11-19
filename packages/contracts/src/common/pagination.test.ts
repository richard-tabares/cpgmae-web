import { describe, expect, it } from 'vitest'
import { paginationMetaSchema, paginationQuerySchema } from './pagination.js'

describe('paginationQuerySchema', () => {
  it('aplica los valores por defecto', () => {
    expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 })
  })

  it('convierte cadenas a números', () => {
    expect(paginationQuerySchema.parse({ page: '2', pageSize: '50' })).toEqual({
      page: 2,
      pageSize: 50,
    })
  })

  it('acepta cursor', () => {
    expect(paginationQuerySchema.parse({ cursor: 'abc' })).toEqual({
      page: 1,
      pageSize: 20,
      cursor: 'abc',
    })
  })

  it('rechaza page menor que 1', () => {
    expect(paginationQuerySchema.safeParse({ page: '0' }).success).toBe(false)
  })

  it('rechaza pageSize fuera del rango', () => {
    expect(paginationQuerySchema.safeParse({ pageSize: '0' }).success).toBe(false)
    expect(paginationQuerySchema.safeParse({ pageSize: '101' }).success).toBe(false)
  })

  it('rechaza campos desconocidos', () => {
    expect(paginationQuerySchema.safeParse({ q: 'x' }).success).toBe(false)
  })
})

describe('paginationMetaSchema', () => {
  it('acepta metadatos coherentes', () => {
    const result = paginationMetaSchema.safeParse({
      page: 1,
      pageSize: 20,
      total: 45,
      totalPages: 3,
    })
    expect(result.success).toBe(true)
  })

  it('acepta un listado vacío', () => {
    const result = paginationMetaSchema.safeParse({
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    })
    expect(result.success).toBe(true)
  })

  it('rechaza totalPages incoherente', () => {
    expect(
      paginationMetaSchema.safeParse({ page: 1, pageSize: 20, total: 45, totalPages: 2 }).success,
    ).toBe(false)
    expect(
      paginationMetaSchema.safeParse({ page: 1, pageSize: 20, total: 0, totalPages: 1 }).success,
    ).toBe(false)
  })

  it('acepta nextCursor nulo o texto', () => {
    expect(
      paginationMetaSchema.safeParse({
        page: 1,
        pageSize: 20,
        total: 5,
        totalPages: 1,
        nextCursor: null,
      }).success,
    ).toBe(true)
    expect(
      paginationMetaSchema.safeParse({
        page: 1,
        pageSize: 20,
        total: 5,
        totalPages: 1,
        nextCursor: 'abc',
      }).success,
    ).toBe(true)
  })

  it('rechaza pageSize fuera del rango', () => {
    expect(
      paginationMetaSchema.safeParse({ page: 1, pageSize: 101, total: 1, totalPages: 1 }).success,
    ).toBe(false)
  })
})
