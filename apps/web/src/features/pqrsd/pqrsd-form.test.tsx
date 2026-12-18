import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PqrsdForm } from './pqrsd-form'

function makeFile(name: string, type = 'application/pdf'): File {
  return new File(['contenido'], name, { type, lastModified: 1 })
}

describe('PqrsdForm', () => {
  it('muestra el botón Cargar archivos y valida formatos permitidos', () => {
    render(<PqrsdForm />)

    const input = screen.getByLabelText('Adjuntos (opcional)')
    expect(input).toHaveAttribute('accept', '.pdf,.jpg,.jpeg,.png')
    expect(input).toHaveClass('sr-only')
    expect(screen.getByRole('button', { name: 'Cargar archivos' })).toHaveAttribute(
      'type',
      'button',
    )
    expect(
      screen.getByText('Máximo 3 archivos de 10 MB. Formatos: PDF, JPG o PNG.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Elegí ningún archivo seleccionado/i)).not.toBeInTheDocument()

    const docx = new File(['contenido'], 'documento.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      lastModified: 1,
    })
    fireEvent.change(input, { target: { files: [docx] } })
    expect(screen.getByText('Solo se permiten PDF, JPG o PNG.')).toBeInTheDocument()
    expect(screen.queryByText('documento.docx')).not.toBeInTheDocument()

    fireEvent.change(input, { target: { files: [makeFile('soporte.pdf')] } })
    expect(screen.getByText('soporte.pdf')).toBeInTheDocument()
    expect(screen.queryByText('Solo se permiten PDF, JPG o PNG.')).not.toBeInTheDocument()
  })

  it('abre el selector de archivos al pulsar el botón sin enviar el formulario', () => {
    render(<PqrsdForm />)

    const input = screen.getByLabelText('Adjuntos (opcional)')
    const clickSpy = vi.spyOn(input, 'click').mockImplementation(() => {})
    fireEvent.click(screen.getByRole('button', { name: 'Cargar archivos' }))

    expect(clickSpy).toHaveBeenCalledTimes(1)
  })

  it('acumula archivos sin duplicados, limita a tres y permite quitarlos', () => {
    render(<PqrsdForm />)
    const input = screen.getByLabelText('Adjuntos (opcional)')
    const soporte = makeFile('soporte.pdf')
    const anexo = makeFile('anexo.pdf')
    const imagen = makeFile('imagen.png', 'image/png')
    const cuarto = makeFile('cuarto.jpg', 'image/jpeg')

    fireEvent.change(input, { target: { files: [soporte, anexo] } })
    expect(screen.getByText('soporte.pdf')).toBeInTheDocument()
    expect(screen.getByText('anexo.pdf')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    fireEvent.change(input, { target: { files: [soporte] } })
    expect(screen.getAllByText('soporte.pdf')).toHaveLength(1)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    fireEvent.change(input, { target: { files: [imagen] } })
    expect(screen.getAllByRole('listitem')).toHaveLength(3)

    fireEvent.change(input, { target: { files: [cuarto] } })
    expect(screen.getByText('Puedes adjuntar máximo tres archivos.')).toBeInTheDocument()
    expect(screen.queryByText('cuarto.jpg')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)

    fireEvent.click(screen.getByRole('button', { name: 'Quitar archivo anexo.pdf' }))
    expect(screen.queryByText('anexo.pdf')).not.toBeInTheDocument()
    expect(screen.queryByText('Puedes adjuntar máximo tres archivos.')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)

    fireEvent.change(input, { target: { files: [anexo] } })
    expect(screen.getByText('anexo.pdf')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('conserva los archivos previos cuando la nueva selección es inválida', () => {
    render(<PqrsdForm />)
    const input = screen.getByLabelText('Adjuntos (opcional)')

    fireEvent.change(input, { target: { files: [makeFile('soporte.pdf')] } })
    fireEvent.change(input, {
      target: {
        files: [
          new File(['contenido'], 'documento.docx', {
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            lastModified: 1,
          }),
        ],
      },
    })

    expect(screen.getByText('Solo se permiten PDF, JPG o PNG.')).toBeInTheDocument()
    expect(screen.getByText('soporte.pdf')).toBeInTheDocument()
  })
})
