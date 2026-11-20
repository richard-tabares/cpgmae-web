import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ErrorState } from './error-state'

describe('ErrorState', () => {
  it('anuncia el error y ofrece una acción de reintento', () => {
    render(
      <ErrorState
        title="No se pudo cargar"
        description="Revisa la conexión e inténtalo de nuevo"
        action={<button type="button">Reintentar</button>}
      />,
    )

    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar')
    expect(screen.getByRole('heading', { level: 2, name: 'No se pudo cargar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})
