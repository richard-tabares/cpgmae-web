import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PqrsdForm } from './pqrsd-form'

describe('PqrsdForm', () => {
  it('acepta solo PDF, JPG y PNG como adjuntos', () => {
    render(<PqrsdForm />)

    const input = screen.getByLabelText('Adjuntos (opcional)')
    expect(input).toHaveAttribute('accept', '.pdf,.jpg,.jpeg,.png')
    expect(
      screen.getByText('Máximo 3 archivos de 10 MB. Formatos: PDF, JPG o PNG.'),
    ).toBeInTheDocument()

    const docx = new File(['contenido'], 'documento.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    fireEvent.change(input, { target: { files: [docx] } })
    expect(screen.getByText('Solo se permiten PDF, JPG o PNG.')).toBeInTheDocument()

    const pdf = new File(['contenido'], 'soporte.pdf', { type: 'application/pdf' })
    fireEvent.change(input, { target: { files: [pdf] } })
    expect(screen.getByText('soporte.pdf')).toBeInTheDocument()
    expect(screen.queryByText('Solo se permiten PDF, JPG o PNG.')).not.toBeInTheDocument()
  })
})
