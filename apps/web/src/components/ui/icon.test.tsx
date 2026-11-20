import { render, screen } from '@testing-library/react'
import { Info } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { Icon } from './icon'

describe('Icon', () => {
  it('expone un nombre cuando es informativo', () => {
    render(<Icon icon={Info} label="Información" />)

    expect(screen.getByRole('img', { name: 'Información' })).toBeInTheDocument()
  })

  it('oculta el icono cuando es decorativo', () => {
    const { container } = render(<Icon icon={Info} decorative />)
    const icon = container.querySelector('svg')

    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })
})
