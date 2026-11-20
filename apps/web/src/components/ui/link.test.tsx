import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Link } from './link'

describe('Link', () => {
  it('renderiza un enlace con href y estilo en línea', () => {
    render(<Link href="/transparencia">Transparencia</Link>)

    const link = screen.getByRole('link', { name: 'Transparencia' })
    expect(link).toHaveAttribute('href', '/transparencia')
    expect(link).toHaveClass('underline')
  })

  it('recibe foco con teclado', async () => {
    const user = userEvent.setup()
    render(<Link href="/transparencia">Transparencia</Link>)

    await user.tab()

    expect(screen.getByRole('link', { name: 'Transparencia' })).toHaveFocus()
  })

  it('aplica la variante independiente', () => {
    render(
      <Link href="/transparencia" variant="standalone">
        Transparencia
      </Link>,
    )

    expect(screen.getByRole('link', { name: 'Transparencia' })).toHaveClass('min-h-11')
  })
})
