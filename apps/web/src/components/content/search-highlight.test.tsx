import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SearchHighlight } from './search-highlight'

describe('SearchHighlight', () => {
  it('renderiza marcas mark y conserva el texto circundante', () => {
    const { container } = render(<SearchHighlight text="<mark>Transp</mark>arencia pública" />)

    expect(container.querySelector('mark')?.textContent).toBe('Transp')
    expect(container.textContent).toBe('Transparencia pública')
  })

  it('renderiza texto plano sin etiquetas como contenido de texto', () => {
    const { container } = render(<SearchHighlight text="Información pública" />)

    expect(container.querySelector('mark')).toBeNull()
    expect(container.textContent).toBe('Información pública')
  })

  it('no interpreta HTML peligroso como elementos', () => {
    const { container } = render(
      <SearchHighlight text={'<script>alert(1)</script><mark>Texto</mark>'} />,
    )

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('mark')?.textContent).toBe('Texto')
    expect(container.textContent).toContain('<script>alert(1)</script>')
  })
})
