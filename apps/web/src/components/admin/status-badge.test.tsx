import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './status-badge'

describe('StatusBadge', () => {
  it('muestra publicada', () => {
    render(<StatusBadge status="published" />)
    expect(screen.getByText('Publicada')).toBeInTheDocument()
  })

  it('muestra programada', () => {
    render(<StatusBadge status="scheduled" />)
    expect(screen.getByText('Programada')).toBeInTheDocument()
  })

  it('prioriza el estado retirada', () => {
    render(<StatusBadge status="published" deleted />)
    expect(screen.getByText('Retirada')).toBeInTheDocument()
  })
})
