import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Textarea } from './textarea'

describe('Textarea', () => {
  it('asocia etiqueta y error al área de texto', () => {
    render(
      <Textarea
        id="mensaje"
        label="Mensaje"
        description="Máximo 500 caracteres"
        error="El mensaje es obligatorio"
        required
      />,
    )

    const textarea = screen.getByRole('textbox', { name: /Mensaje/ })
    expect(textarea).toBeRequired()
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(textarea).toHaveAttribute('aria-describedby', 'mensaje-description mensaje-error')
    expect(screen.getByRole('alert')).toHaveTextContent('El mensaje es obligatorio')
  })

  it('permite escribir texto', async () => {
    const user = userEvent.setup()
    render(<Textarea label="Comentario" />)

    const textarea = screen.getByRole('textbox', { name: 'Comentario' })
    await user.type(textarea, 'Hola')

    expect(textarea).toHaveValue('Hola')
  })
})
