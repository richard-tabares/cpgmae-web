import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Radio } from './radio'

describe('Radio', () => {
  it('asocia etiqueta y descripción', () => {
    render(
      <Radio
        id="opcion-a"
        name="opcion"
        label="Opción A"
        description="Primera alternativa"
        defaultChecked
      />,
    )

    const radio = screen.getByRole('radio', { name: 'Opción A' })
    expect(radio).toBeChecked()
    expect(radio).toHaveAttribute('aria-describedby', 'opcion-a-description')
  })

  it('permite seleccionar con teclado', async () => {
    const user = userEvent.setup()
    render(
      <div>
        <Radio name="opcion" label="Opción A" />
        <Radio name="opcion" label="Opción B" />
      </div>,
    )

    await user.tab()
    await user.keyboard('{ArrowDown}')

    expect(screen.getByRole('radio', { name: 'Opción B' })).toBeChecked()
  })

  it('expone el error y el estado deshabilitado', () => {
    render(<Radio label="Opción C" error="Selección inválida" disabled />)

    const radio = screen.getByRole('radio', { name: 'Opción C' })
    expect(radio).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Selección inválida')
  })
})
