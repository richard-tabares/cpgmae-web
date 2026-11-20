import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { create } from 'zustand'

const titleSchema = z.object({
  title: z.string().min(1),
})

type CounterState = {
  count: number
  increment: () => void
}

describe('dependencias del frontend', () => {
  it('resuelve y valida con zod', () => {
    expect(typeof z.object).toBe('function')
    expect(titleSchema.safeParse({ title: 'Noticia' }).success).toBe(true)
    expect(titleSchema.safeParse({ title: '' }).success).toBe(false)
  })

  it('resuelve y conserva estado con zustand', () => {
    const useCounter = create<CounterState>((set) => ({
      count: 0,
      increment: () => set((state) => ({ count: state.count + 1 })),
    }))

    expect(typeof create).toBe('function')
    expect(useCounter.getState().count).toBe(0)

    useCounter.getState().increment()

    expect(useCounter.getState().count).toBe(1)
  })
})
