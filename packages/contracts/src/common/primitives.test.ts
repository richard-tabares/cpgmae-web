import { describe, expect, it } from 'vitest'
import { isoDateTimeSchema, uuidSchema } from './primitives.js'

describe('uuidSchema', () => {
  it('acepta un UUID en string', () => {
    expect(uuidSchema.safeParse('3f2504e0-4f89-41d3-9a0c-0305e82c3301').success).toBe(true)
  })

  it('rechaza un valor que no es UUID', () => {
    expect(uuidSchema.safeParse('no-es-uuid').success).toBe(false)
  })

  it('rechaza un UUID numérico', () => {
    expect(uuidSchema.safeParse(123).success).toBe(false)
  })
})

describe('isoDateTimeSchema', () => {
  it('acepta ISO 8601 en UTC', () => {
    expect(isoDateTimeSchema.safeParse('2026-11-18T12:00:00Z').success).toBe(true)
    expect(isoDateTimeSchema.safeParse('2026-11-18T12:00:00.000Z').success).toBe(true)
  })

  it('rechaza fechas con offset', () => {
    expect(isoDateTimeSchema.safeParse('2026-11-18T12:00:00+01:00').success).toBe(false)
  })

  it('rechaza fechas locales', () => {
    expect(isoDateTimeSchema.safeParse('2026-11-18T12:00:00').success).toBe(false)
  })

  it('rechaza una fecha sin hora', () => {
    expect(isoDateTimeSchema.safeParse('2026-11-18').success).toBe(false)
  })
})
