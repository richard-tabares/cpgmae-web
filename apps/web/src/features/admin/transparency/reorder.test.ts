import { describe, expect, it } from 'vitest'
import { moveItem, positionsFor } from './reorder'

const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

describe('moveItem', () => {
  it('intercambia un ítem con su vecino y conserva el resto', () => {
    expect(moveItem(items, 'b', 'up')?.map((item) => item.id)).toEqual(['b', 'a', 'c'])
    expect(moveItem(items, 'b', 'down')?.map((item) => item.id)).toEqual(['a', 'c', 'b'])
  })

  it('no mueve fuera de los límites ni ítems inexistentes', () => {
    expect(moveItem(items, 'a', 'up')).toBeNull()
    expect(moveItem(items, 'c', 'down')).toBeNull()
    expect(moveItem(items, 'missing', 'up')).toBeNull()
  })

  it('genera posiciones consecutivas desde cero', () => {
    expect(positionsFor(items)).toEqual([
      { id: 'a', position: 0 },
      { id: 'b', position: 1 },
      { id: 'c', position: 2 },
    ])
  })
})
