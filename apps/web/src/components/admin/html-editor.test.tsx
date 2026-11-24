import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HtmlEditor } from './html-editor'

describe('HtmlEditor', () => {
  it('edita el HTML y muestra el error', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<HtmlEditor value="<p>Hola</p>" onChange={onChange} error="El cuerpo es obligatorio" />)

    const textarea = screen.getByLabelText('Cuerpo')
    expect(textarea).toHaveValue('<p>Hola</p>')
    expect(textarea).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('El cuerpo es obligatorio')).toBeInTheDocument()

    await user.type(textarea, '!')
    expect(onChange).toHaveBeenCalled()
  })

  it('previsualiza el contenido', () => {
    render(<HtmlEditor value="<p>Texto de prueba</p>" onChange={() => undefined} />)

    expect(screen.getByText('Vista previa del contenido')).toBeInTheDocument()
    expect(screen.getByText('Texto de prueba')).toBeInTheDocument()
  })

  it('avisa cuando no hay contenido', () => {
    render(<HtmlEditor value="" onChange={() => undefined} />)
    expect(screen.getByText('Aún no hay contenido para previsualizar.')).toBeInTheDocument()
  })
})
