import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingState } from './loading-state'

describe('LoadingState', () => {
  it('anuncia la carga con un texto visible', () => {
    render(<LoadingState label="Cargando documentos" />)

    expect(screen.getByRole('status')).toHaveTextContent('Cargando documentos')
    expect(screen.getByText('Cargando documentos')).toBeVisible()
  })
})
