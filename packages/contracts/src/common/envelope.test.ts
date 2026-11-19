import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import {
  createEnvelopeSchema,
  createItemEnvelopeSchema,
  createListEnvelopeSchema,
} from './envelope.js'

const itemSchema = z.object({ id: z.uuid(), name: z.string() })
const itemId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301'

describe('createItemEnvelopeSchema', () => {
  it('acepta data y meta vacía', () => {
    const schema = createItemEnvelopeSchema(itemSchema)
    expect(schema.parse({ data: { id: itemId, name: 'Item' }, meta: {} })).toEqual({
      data: { id: itemId, name: 'Item' },
      meta: {},
    })
  })

  it('ignora campos desconocidos', () => {
    const schema = createItemEnvelopeSchema(itemSchema)
    const parsed = schema.parse({
      data: { id: itemId, name: 'Item', extra: true },
      meta: {},
      extra: true,
    })
    expect(parsed).toEqual({ data: { id: itemId, name: 'Item' }, meta: {} })
  })

  it('rechaza data inválida', () => {
    const schema = createItemEnvelopeSchema(itemSchema)
    expect(schema.safeParse({ data: { id: 'no-uuid', name: 'Item' }, meta: {} }).success).toBe(
      false,
    )
  })

  it('rechaza meta ausente', () => {
    const schema = createItemEnvelopeSchema(itemSchema)
    expect(schema.safeParse({ data: { id: itemId, name: 'Item' } }).success).toBe(false)
  })
})

describe('createListEnvelopeSchema', () => {
  it('acepta un listado con paginación', () => {
    const schema = createListEnvelopeSchema(itemSchema)
    const result = schema.safeParse({
      data: [{ id: itemId, name: 'Item' }],
      meta: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    })
    expect(result.success).toBe(true)
  })

  it('acepta un listado vacío', () => {
    const schema = createListEnvelopeSchema(itemSchema)
    const result = schema.safeParse({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    })
    expect(result.success).toBe(true)
  })

  it('rechaza metadatos incoherentes', () => {
    const schema = createListEnvelopeSchema(itemSchema)
    const result = schema.safeParse({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 1 },
    })
    expect(result.success).toBe(false)
  })
})

describe('createEnvelopeSchema', () => {
  it('acepta metadatos personalizados', () => {
    const schema = createEnvelopeSchema(itemSchema, z.object({ source: z.string() }))
    const result = schema.safeParse({
      data: { id: itemId, name: 'Item' },
      meta: { source: 'api' },
    })
    expect(result.success).toBe(true)
  })
})
