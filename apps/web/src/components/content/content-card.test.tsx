import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ContentCard } from './content-card'

describe('ContentCard', () => {
  it('expone un nombre accesible descriptivo para el enlace Leer más', () => {
    render(
      <ContentCard
        title="Nueva convocatoria institucional"
        href="/noticias/nueva-convocatoria"
        summary="Resumen de la noticia"
      />,
    )

    const link = screen.getByRole('link', {
      name: 'Leer más sobre Nueva convocatoria institucional',
    })
    expect(link).toHaveAttribute('href', '/noticias/nueva-convocatoria')
    expect(link).toHaveTextContent('Leer más')
  })

  it('usa Leer más como respaldo cuando el título está vacío', () => {
    render(<ContentCard title="   " href="/noticias/sin-titulo" />)

    expect(screen.getByRole('link', { name: 'Leer más' })).toHaveAttribute(
      'href',
      '/noticias/sin-titulo',
    )
  })
})
