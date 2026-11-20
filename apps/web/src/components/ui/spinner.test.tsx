import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Spinner } from './spinner'

describe('Spinner', () => {
  it('anuncia el estado con una etiqueta textual', () => {
    render(<Spinner label="Cargando datos" />)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando datos')
  })

  it('puede renderizarse sin anuncio para evitar duplicados', () => {
    render(<Spinner announce={false} />)

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
