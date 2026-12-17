import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './dialog'

describe('Dialog', () => {
  it('se centra y se ajusta al viewport con el tamaño solicitado', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Editar" description="Descripción" size="lg">
        <p>Contenido</p>
      </Dialog>,
    )

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass('fixed', 'inset-0', 'm-auto', 'max-h-[calc(100dvh-2rem)]')
    expect(dialog).toHaveClass('w-[calc(100%-2rem)]', 'max-w-4xl', 'open:flex')
    expect(dialog).not.toHaveClass('flex')
  })

  it.each([
    ['sm', 'max-w-md'],
    ['md', 'max-w-2xl'],
    ['lg', 'max-w-4xl'],
  ] as const)('aplica el ancho máximo del tamaño %s', (size, expectedClass) => {
    render(
      <Dialog open onClose={vi.fn()} title="Título" size={size}>
        <p>Contenido</p>
      </Dialog>,
    )

    expect(screen.getByRole('dialog')).toHaveClass(expectedClass)
  })

  it('asocia título y descripción con el diálogo', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Título accesible" description="Descripción accesible">
        <p>Contenido</p>
      </Dialog>,
    )

    const dialog = screen.getByRole('dialog')
    const titleId = dialog.getAttribute('aria-labelledby')
    const descriptionId = dialog.getAttribute('aria-describedby')
    expect(titleId).toBeTruthy()
    expect(descriptionId).toBeTruthy()
    expect(dialog).toHaveAccessibleName('Título accesible')
    expect(dialog).toHaveAccessibleDescription('Descripción accesible')
  })

  it('cierra con el botón Cerrar', async () => {
    const onClose = vi.fn()
    const user = userEvent.setup()
    render(
      <Dialog open onClose={onClose} title="Título">
        <p>Contenido</p>
      </Dialog>,
    )

    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('cierra al recibir el evento cancel de Escape', () => {
    const onClose = vi.fn()
    render(
      <Dialog open onClose={onClose} title="Título">
        <p>Contenido</p>
      </Dialog>,
    )

    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('bloquea el scroll del documento mientras está abierto', () => {
    const { unmount } = render(
      <Dialog open onClose={vi.fn()} title="Título">
        <p>Contenido</p>
      </Dialog>,
    )

    expect(document.body.style.overflow).toBe('hidden')
    unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
