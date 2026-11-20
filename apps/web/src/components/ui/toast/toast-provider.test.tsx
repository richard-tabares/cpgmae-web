import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from './toast-provider'
import { useToast } from './use-toast'

function Harness() {
  const { toast } = useToast()

  return (
    <div>
      <button type="button" onClick={() => toast({ title: 'Guardado', variant: 'success' })}>
        Éxito
      </button>
      <button
        type="button"
        onClick={() =>
          toast({ title: 'Error', description: 'Falló la operación', variant: 'error' })
        }
      >
        Error
      </button>
      <button type="button" onClick={() => toast({ title: 'Aviso', variant: 'warning' })}>
        Advertencia
      </button>
      <button
        type="button"
        onClick={() => {
          for (let index = 0; index < 4; index += 1) {
            toast({ title: `Toast ${index}`, variant: 'info' })
          }
        }}
      >
        Cuatro
      </button>
    </div>
  )
}

function renderHarness() {
  return render(
    <ToastProvider>
      <Harness />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.useRealTimers()
})

describe('ToastProvider', () => {
  it('anuncia una notificación de éxito en la región polite', async () => {
    const user = userEvent.setup()
    renderHarness()

    await user.click(screen.getByRole('button', { name: 'Éxito' }))

    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent('Guardado')
    expect(screen.getByRole('group', { name: 'Guardado' })).toBeInTheDocument()
  })

  it('anuncia un error en la región assertive', async () => {
    const user = userEvent.setup()
    renderHarness()

    await user.click(screen.getByRole('button', { name: 'Error' }))

    expect(document.querySelector('[aria-live="assertive"]')).toHaveTextContent(
      'Error. Falló la operación',
    )
    expect(screen.getByRole('group', { name: 'Error' })).toHaveTextContent('Falló la operación')
  })

  it('cierra automáticamente una notificación de éxito después de 8 segundos', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Éxito' }))
    expect(screen.getByRole('group', { name: 'Guardado' })).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(8000)
    })

    expect(screen.queryByRole('group', { name: 'Guardado' })).not.toBeInTheDocument()
  })

  it('mantiene visible un error hasta el cierre manual', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Error' }))

    act(() => {
      vi.advanceTimersByTime(10000)
    })

    expect(screen.getByRole('group', { name: 'Error' })).toBeInTheDocument()
  })

  it('pausa el cierre al pasar el puntero y lo reanuda al salir', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Éxito' }))
    const toast = screen.getByRole('group', { name: 'Guardado' })

    fireEvent.mouseEnter(toast)
    act(() => {
      vi.advanceTimersByTime(9000)
    })
    expect(screen.getByRole('group', { name: 'Guardado' })).toBeInTheDocument()

    fireEvent.mouseLeave(toast)
    act(() => {
      vi.advanceTimersByTime(8000)
    })
    expect(screen.queryByRole('group', { name: 'Guardado' })).not.toBeInTheDocument()
  })

  it('pausa el cierre al recibir foco y lo reanuda al perderlo', () => {
    vi.useFakeTimers()
    renderHarness()

    fireEvent.click(screen.getByRole('button', { name: 'Éxito' }))
    const closeButton = screen.getByRole('button', { name: 'Cerrar notificación' })
    fireEvent.focus(closeButton)

    act(() => {
      vi.advanceTimersByTime(9000)
    })
    expect(screen.getByRole('group', { name: 'Guardado' })).toBeInTheDocument()

    fireEvent.blur(closeButton)
    act(() => {
      vi.advanceTimersByTime(8000)
    })
    expect(screen.queryByRole('group', { name: 'Guardado' })).not.toBeInTheDocument()
  })

  it('cierra con Escape y devuelve el foco al elemento de origen', async () => {
    const user = userEvent.setup()
    renderHarness()

    const trigger = screen.getByRole('button', { name: 'Éxito' })
    await user.click(trigger)
    const closeButton = screen.getByRole('button', { name: 'Cerrar notificación' })
    closeButton.focus()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('group', { name: 'Guardado' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('limita a tres notificaciones visibles y promueve la siguiente', async () => {
    const user = userEvent.setup()
    renderHarness()

    await user.click(screen.getByRole('button', { name: 'Cuatro' }))

    expect(screen.getAllByRole('group')).toHaveLength(3)
    expect(screen.queryByRole('group', { name: 'Toast 3' })).not.toBeInTheDocument()

    const firstClose = screen.getAllByRole('button', { name: 'Cerrar notificación' }).at(0)
    if (!firstClose) throw new Error('No se encontró el botón de cierre')

    await user.click(firstClose)

    expect(screen.getAllByRole('group')).toHaveLength(3)
    expect(screen.getByRole('group', { name: 'Toast 3' })).toBeInTheDocument()
  })
})
