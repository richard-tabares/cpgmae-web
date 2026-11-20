import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Checkbox } from './checkbox'

describe('Checkbox', () => {
  it('asocia etiqueta, ayuda y error', () => {
    render(
      <Checkbox
        id="acepto"
        label="Acepto los términos"
        description="Debes aceptar para continuar"
        error="Debes aceptar los términos"
      />,
    )

    const checkbox = screen.getByRole('checkbox', { name: 'Acepto los términos' })
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox).toHaveAttribute('aria-describedby', 'acepto-description acepto-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Debes aceptar los términos')
  })

  it('marca y desmarca con teclado', async () => {
    const user = userEvent.setup()
    render(<Checkbox label="Recibir noticias" />)

    const checkbox = screen.getByRole('checkbox', { name: 'Recibir noticias' })
    await user.tab()
    await user.keyboard(' ')

    expect(checkbox).toBeChecked()
  })

  it('expone el estado indeterminado', () => {
    render(<Checkbox label="Selección parcial" indeterminate />)

    expect(screen.getByRole('checkbox', { name: 'Selección parcial' })).toBePartiallyChecked()
  })

  it('respeta el estado deshabilitado', () => {
    render(<Checkbox label="No disponible" disabled />)

    expect(screen.getByRole('checkbox', { name: 'No disponible' })).toBeDisabled()
  })
})
