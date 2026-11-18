import { describe, expect, it } from 'vitest'
import { APP_DESCRIPTION, APP_NAME } from './app-info'

describe('app-info', () => {
  it('expone el nombre del portal', () => {
    expect(APP_NAME).toBe('CPGMAE')
  })

  it('expone una descripción no vacía', () => {
    expect(APP_DESCRIPTION.length).toBeGreaterThan(0)
  })
})
