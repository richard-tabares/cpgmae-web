import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TextField } from './text-field'

describe('TextField', () => {
  it('asocia etiqueta, ayuda y error al campo', () => {
    render(
      <TextField
        id="correo"
        label="Correo"
        type="email"
        description="Usa un correo institucional"
        error="El correo no es válido"
        required
      />,
    )

    const input = screen.getByRole('textbox', { name: /Correo/ })
    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'correo-description correo-error')
    expect(screen.getByRole('alert')).toHaveTextContent('El correo no es válido')
  })

  it('permite escribir cuando no está deshabilitado', async () => {
    const user = userEvent.setup()
    render(<TextField label="Nombre" />)

    const input = screen.getByRole('textbox', { name: 'Nombre' })
    await user.type(input, 'Ana')

    expect(input).toHaveValue('Ana')
  })

  it('respeta el estado de solo lectura', () => {
    render(<TextField label="Documento" readOnly defaultValue="123" />)

    expect(screen.getByRole('textbox', { name: 'Documento' })).toHaveAttribute('readonly')
  })
})
