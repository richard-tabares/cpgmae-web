import { describe, expect, it } from 'vitest'
import { generateTemporaryPassword } from './temporary-password'

describe('generateTemporaryPassword', () => {
  it('genera una contraseña de 16 caracteres con todas las categorías', () => {
    const password = generateTemporaryPassword()

    expect(password).toHaveLength(16)
    expect(password).toMatch(/[A-Z]/)
    expect(password).toMatch(/[a-z]/)
    expect(password).toMatch(/[0-9]/)
    expect(password).toMatch(/[!@#$%^&*]/)
  })
})
