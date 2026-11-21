import { describe, expect, it } from 'vitest'
import {
  addBusinessDays,
  bogotaCivilDate,
  businessDaysBetween,
  colombiaHolidayKeys,
  isBusinessDay,
  isColombianHoliday,
} from './business-days.js'

describe('días hábiles de Colombia', () => {
  it('reconoce festivos fijos, Emiliani y de Semana Santa', () => {
    expect(isColombianHoliday({ year: 2026, month: 1, day: 1 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 1, day: 12 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 4, day: 2 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 4, day: 3 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 5, day: 18 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 6, day: 8 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 6, day: 15 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 8, day: 17 })).toBe(true)
    expect(isColombianHoliday({ year: 2026, month: 11, day: 16 })).toBe(true)
    expect(colombiaHolidayKeys(2026).size).toBe(18)
  })

  it('excluye fines de semana y festivos', () => {
    expect(isBusinessDay({ year: 2026, month: 2, day: 2 })).toBe(true)
    expect(isBusinessDay({ year: 2026, month: 2, day: 7 })).toBe(false)
    expect(isBusinessDay({ year: 2026, month: 2, day: 8 })).toBe(false)
    expect(isBusinessDay({ year: 2026, month: 2, day: 20 })).toBe(true)
    expect(isBusinessDay({ year: 2026, month: 4, day: 3 })).toBe(false)
  })

  it('calcula el vencimiento al final del día hábil en Bogotá', () => {
    const receivedAt = new Date('2026-02-01T13:00:00.000Z')
    expect(bogotaCivilDate(receivedAt)).toEqual({ year: 2026, month: 2, day: 1 })
    expect(addBusinessDays(receivedAt, 15).toISOString()).toBe('2026-02-21T04:59:59.999Z')
    expect(addBusinessDays(receivedAt, 10).toISOString()).toBe('2026-02-14T04:59:59.999Z')
  })

  it('cuenta días hábiles transcurridos sin incluir el día inicial', () => {
    expect(
      businessDaysBetween(
        new Date('2026-02-02T13:00:00.000Z'),
        new Date('2026-02-10T13:00:00.000Z'),
      ),
    ).toBe(6)
    expect(
      businessDaysBetween(
        new Date('2026-02-10T13:00:00.000Z'),
        new Date('2026-02-09T13:00:00.000Z'),
      ),
    ).toBe(0)
  })

  it('salta los festivos de Semana Santa', () => {
    const receivedAt = new Date('2026-03-30T15:00:00.000Z')
    expect(addBusinessDays(receivedAt, 5).toISOString()).toBe('2026-04-09T04:59:59.999Z')
  })
})
