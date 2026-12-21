import { render, screen } from '@testing-library/react'
import type { TransparencyItem } from '@cpgmae/contracts/mission'
import { describe, expect, it } from 'vitest'
import { TransparencySubsectionLink } from './transparency-subsection-link'

function item(overrides: Partial<TransparencyItem> = {}): TransparencyItem {
  return {
    id: '423e4567-e89b-42d3-a456-426614174000',
    subsectionId: '323e4567-e89b-42d3-a456-426614174000',
    contentType: 'page',
    contentId: '523e4567-e89b-42d3-a456-426614174000',
    position: 0,
    contentTitle: 'Contenido',
    contentSummary: null,
    contentUrl: '/institucional/pagina',
    contentPublishedAt: null,
    isExternal: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('TransparencySubsectionLink', () => {
  it('enlaza internamente el contenido del portal', () => {
    render(
      <TransparencySubsectionLink name="Información" description="Descripción" item={item()} />,
    )
    const link = screen.getByRole('link', { name: /Información/ })
    expect(link).toHaveAttribute('href', '/institucional/pagina')
    expect(link).not.toHaveAttribute('target')
  })

  it('abre en pestaña nueva enlaces externos y medios', () => {
    const { rerender } = render(
      <TransparencySubsectionLink
        name="Externo"
        description={null}
        item={item({ contentUrl: 'https://example.test', isExternal: true })}
      />,
    )
    const external = screen.getByRole('link', { name: /Externo/ })
    expect(external).toHaveAttribute('target', '_blank')
    expect(external).toHaveAttribute('rel', 'noopener noreferrer')

    rerender(
      <TransparencySubsectionLink
        name="Medio"
        description={null}
        item={item({ contentType: 'media', contentUrl: '/api/v1/media/123' })}
      />,
    )
    const media = screen.getByRole('link', { name: /Medio/ })
    expect(media).toHaveAttribute('href', '/api/v1/media/123')
    expect(media).toHaveAttribute('target', '_blank')
  })

  it('no renderiza enlace cuando no hay ítem', () => {
    render(<TransparencySubsectionLink name="Vacía" description={null} item={null} />)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    expect(screen.getByText('Esta subsección aún no tiene contenido publicado.')).toBeVisible()
  })
})
