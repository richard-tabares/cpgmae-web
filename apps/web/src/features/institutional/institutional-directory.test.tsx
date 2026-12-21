import { render, screen } from '@testing-library/react'
import type { DirectoryEntry } from '@cpgmae/contracts/content'
import { describe, expect, it } from 'vitest'
import { InstitutionalDirectory } from './institutional-directory'

function entry(overrides: Partial<DirectoryEntry> = {}): DirectoryEntry {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    dependency: 'Secretaría General',
    name: 'Ana Pérez',
    address: 'Calle 1 # 2-3',
    phone: '+57 (601) 555-0101',
    email: 'ana@example.test',
    position: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

describe('InstitutionalDirectory', () => {
  it('muestra tarjetas independientes con enlaces de contacto', () => {
    render(
      <InstitutionalDirectory
        entries={[
          entry(),
          entry({
            id: '223e4567-e89b-42d3-a456-426614174000',
            dependency: 'Oficina de Comunicaciones',
            name: 'Luis Gómez',
            address: null,
            phone: '5550102',
            email: 'luis@example.test',
          }),
        ]}
      />,
    )

    expect(screen.getByRole('heading', { level: 2, name: 'Secretaría General' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Oficina de Comunicaciones' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Calle 1 # 2-3')).toBeInTheDocument()
    expect(screen.getAllByText('Dirección')).toHaveLength(1)
    expect(screen.getByRole('link', { name: '+57 (601) 555-0101' })).toHaveAttribute(
      'href',
      'tel:+576015550101',
    )
    expect(screen.getByRole('link', { name: 'ana@example.test' })).toHaveAttribute(
      'href',
      'mailto:ana@example.test',
    )
  })
})
