import { describe, expect, it } from 'vitest'
import { groupByYear } from './grouping'

describe('groupByYear', () => {
  it('agrupa por año descendente y conserva el orden interno', () => {
    const items = [
      { id: 'a', year: 2024 },
      { id: 'b', year: 2026 },
      { id: 'c', year: 2024 },
      { id: 'd', year: 2025 },
    ]

    expect(groupByYear(items, (item) => item.year)).toEqual([
      { year: 2026, items: [items[1]] },
      { year: 2025, items: [items[3]] },
      { year: 2024, items: [items[0], items[2]] },
    ])
  })

  it('devuelve arreglo vacío sin elementos', () => {
    expect(groupByYear([], () => 2026)).toEqual([])
  })
})
