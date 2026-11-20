import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './button'

describe('Button', () => {
  it('renderiza un botón nativo con type button', () => {
    render(<Button>Guardar</Button>)

    const button = screen.getByRole('button', { name: 'Guardar' })
    expect(button).toHaveAttribute('type', 'button')
  })

  it('se activa con teclado', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(<Button onClick={handleClick}>Guardar</Button>)

    await user.tab()
    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('no se activa cuando está deshabilitado', async () => {
    const user = userEvent.setup()
    const handleClick = vi.fn()
    render(
      <Button disabled onClick={handleClick}>
        Guardar
      </Button>,
    )

    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(handleClick).not.toHaveBeenCalled()
  })

  it('expone el estado de carga y bloquea el botón', () => {
    render(<Button isLoading>Guardar</Button>)

    const button = screen.getByRole('button', { name: /Guardar/ })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveTextContent('Cargando')
  })

  it('aplica la variante de peligro', () => {
    render(<Button variant="danger">Eliminar</Button>)

    expect(screen.getByRole('button', { name: 'Eliminar' })).toHaveClass('bg-danger')
  })
})
