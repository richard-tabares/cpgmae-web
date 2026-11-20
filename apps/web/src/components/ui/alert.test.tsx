import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Alert } from './alert'

describe('Alert', () => {
  it('usa status para información y éxito', () => {
    const { rerender } = render(<Alert variant="info" title="Aviso" />)
    expect(screen.getByRole('status')).toHaveTextContent('Aviso')

    rerender(<Alert variant="success" title="Listo" />)
    expect(screen.getByRole('status')).toHaveTextContent('Listo')
  })

  it('usa alert para advertencia y error', () => {
    const { rerender } = render(<Alert variant="warning" title="Cuidado" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Cuidado')

    rerender(<Alert variant="error" title="Error" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Error')
  })

  it('muestra descripción y acción', () => {
    render(
      <Alert
        variant="error"
        title="No se pudo guardar"
        action={<button type="button">Reintentar</button>}
      >
        Revisa la conexión
      </Alert>,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Revisa la conexión')
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
