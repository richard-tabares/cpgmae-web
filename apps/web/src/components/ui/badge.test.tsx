import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Badge } from './badge'

describe('Badge', () => {
  it('renderiza el texto y la variante neutral', () => {
    render(<Badge>Vigente</Badge>)

    expect(screen.getByText('Vigente')).toHaveClass('bg-neutral-100')
  })

  it('aplica la variante de error', () => {
    render(<Badge variant="error">Vencido</Badge>)

    expect(screen.getByText('Vencido')).toHaveClass('bg-error-bg')
  })
})
