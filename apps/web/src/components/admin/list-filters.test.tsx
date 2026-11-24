import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ListFilters } from './list-filters'

describe('ListFilters', () => {
  it('renderiza búsqueda, selección y casilla', () => {
    render(
      <ListFilters
        action="/gestion/paginas"
        resetHref="/gestion/paginas"
        fields={[
          { kind: 'search', name: 'q', label: 'Buscar', defaultValue: 'hola' },
          {
            kind: 'select',
            name: 'section',
            label: 'Sección',
            defaultValue: 'planes',
            options: [
              { value: '', label: 'Todas' },
              { value: 'planes', label: 'Planes' },
            ],
          },
          { kind: 'checkbox', name: 'includeDeleted', label: 'Incluir retiradas' },
        ]}
      />,
    )

    expect(screen.getByLabelText('Buscar')).toHaveValue('hola')
    expect(screen.getByLabelText('Sección')).toHaveValue('planes')
    expect(screen.getByLabelText('Incluir retiradas')).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Filtrar' })).toHaveAttribute('type', 'submit')
  })

  it('permite limpiar los filtros', () => {
    render(
      <ListFilters
        action="/gestion/paginas"
        resetHref="/gestion/paginas"
        fields={[{ kind: 'search', name: 'q', label: 'Buscar' }]}
      />,
    )

    expect(screen.getByRole('link', { name: 'Limpiar' })).toHaveAttribute(
      'href',
      '/gestion/paginas',
    )
  })
})
