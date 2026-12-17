import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SlugField } from './slug-field'

function Harness({
  initialSlug = '',
  initialSource = '',
}: {
  initialSlug?: string
  initialSource?: string
}) {
  const [slug, setSlug] = useState(initialSlug)
  const [source, setSource] = useState(initialSource)

  return (
    <div>
      <label htmlFor="source">Título</label>
      <input
        id="source"
        value={source}
        onChange={(event) => setSource(event.target.value)}
      />
      <SlugField value={slug} source={source} onChange={setSlug} />
    </div>
  )
}

describe('SlugField', () => {
  it('muestra el botón Generar Slug junto al campo y conserva la ayuda accesible', () => {
    render(<SlugField value="" source="" onChange={vi.fn()} error="El slug es inválido" />)

    const input = screen.getByRole('textbox', { name: /Slug/ })
    const action = screen.getByRole('button', { name: 'Generar Slug' })

    expect(input).toBeRequired()
    expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('-description'))
    expect(input).toHaveAttribute('aria-describedby', expect.stringContaining('-error'))
    expect(screen.getByRole('alert')).toHaveTextContent('El slug es inválido')
    expect(action.parentElement?.parentElement).toContainElement(input)
  })

  it('genera el slug automáticamente al escribir el título y permite editarlo manualmente', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const source = screen.getByLabelText('Título')
    const slug = screen.getByRole('textbox', { name: /Slug/ })

    await user.type(source, 'Mi página de prueba')
    expect(slug).toHaveValue('mi-pagina-de-prueba')

    await user.clear(slug)
    await user.type(slug, 'slug-manual')
    await user.type(source, ' Otro')
    expect(slug).toHaveValue('slug-manual')

    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    expect(slug).toHaveValue('mi-pagina-de-prueba-otro')

    await user.type(source, ' final')
    expect(slug).toHaveValue('mi-pagina-de-prueba-otro-final')
  })

  it('vacía el slug automático cuando el título queda vacío', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const source = screen.getByLabelText('Título')
    const slug = screen.getByRole('textbox', { name: /Slug/ })

    await user.type(source, 'Hola')
    expect(slug).toHaveValue('hola')

    await user.clear(source)
    expect(slug).toHaveValue('')
  })

  it('respeta un slug existente personalizado al cambiar el título', async () => {
    const user = userEvent.setup()
    render(<Harness initialSlug="personalizado" initialSource="Título original" />)

    const source = screen.getByLabelText('Título')
    const slug = screen.getByRole('textbox', { name: /Slug/ })

    expect(slug).toHaveValue('personalizado')

    await user.type(source, ' nuevo')
    expect(slug).toHaveValue('personalizado')

    await user.click(screen.getByRole('button', { name: 'Generar Slug' }))
    expect(slug).toHaveValue('titulo-original-nuevo')
  })

  it('actualiza un slug existente que coincide con el título inicial', async () => {
    const user = userEvent.setup()
    render(<Harness initialSlug="titulo-inicial" initialSource="Título inicial" />)

    await user.type(screen.getByLabelText('Título'), ' nuevo')

    expect(screen.getByRole('textbox', { name: /Slug/ })).toHaveValue('titulo-inicial-nuevo')
  })
})
