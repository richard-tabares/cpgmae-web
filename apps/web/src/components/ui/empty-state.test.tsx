import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { EmptyState } from './empty-state'

describe('EmptyState', () => {
  it('usa un título, descripción y acción', () => {
    render(
      <EmptyState
        title="Sin resultados"
        description="No se encontraron documentos"
        action={<button type="button">Limpiar filtros</button>}
      />,
    )

    const region = screen.getByRole('region', { name: 'Sin resultados' })
    expect(region).toHaveTextContent('No se encontraron documentos')
    expect(screen.getByRole('heading', { level: 2, name: 'Sin resultados' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Limpiar filtros' })).toBeInTheDocument()
  })
})
