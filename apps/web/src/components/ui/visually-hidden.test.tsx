import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { VisuallyHidden } from './visually-hidden'

describe('VisuallyHidden', () => {
  it('mantiene el texto disponible para lectores de pantalla', () => {
    render(<VisuallyHidden>Texto solo para lectores</VisuallyHidden>)

    expect(screen.getByText('Texto solo para lectores')).toHaveClass('sr-only')
  })
})
