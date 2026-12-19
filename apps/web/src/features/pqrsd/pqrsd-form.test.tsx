import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PqrsdForm } from './pqrsd-form'

function makeFile(name: string, type = 'application/pdf'): File {
  return new File(['contenido'], name, { type, lastModified: 1 })
}

describe('PqrsdForm', () => {
  it('muestra la ayuda con ejemplos al pasar el mouse por el icono', async () => {
    const user = userEvent.setup()
    render(<PqrsdForm />)

    const select = screen.getByRole('combobox', { name: /Tipo de PQRSD/ })
    expect(select).toHaveAccessibleDescription(
      'Usa el icono de ayuda junto al título para ver ejemplos de cada tipología.',
    )

    const trigger = screen.getByRole('button', { name: 'Ayuda para elegir el tipo de PQRSD' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Ayuda para elegir el tipo de PQRSD' }),
    ).not.toBeInTheDocument()

    await user.hover(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('heading', { level: 2, name: 'Ayuda para elegir el tipo de PQRSD' }),
    ).toBeVisible()
    const help = screen.getByRole('region', {
      name: 'Ayuda para elegir el tipo de PQRSD',
    })

    const expected = [
      ['Petición', 'Solicito que se me informe el estado de un trámite o se expida una copia de un documento.'],
      ['Queja', 'Presento una inconformidad por el trato recibido o por la forma en que se prestó un servicio.'],
      ['Reclamo', 'Reclamo porque no se respondió una solicitud dentro del término o porque se presentó un error en la atención.'],
      ['Solicitud de información', 'Solicito conocer el presupuesto ejecutado, los contratos o la información pública de la entidad.'],
      ['Denuncia', 'Denuncio una posible irregularidad o conducta que afecta el interés público.'],
      ['Sugerencia o propuesta', 'Sugiero una mejora en los servicios, canales de atención o contenidos del portal.'],
    ] as const

    for (const [label, example] of expected) {
      expect(within(help).getByText(label)).toBeInTheDocument()
      expect(within(help).getByText(example)).toBeInTheDocument()
    }

    await user.unhover(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Ayuda para elegir el tipo de PQRSD' }),
    ).not.toBeInTheDocument()
  })

  it('muestra la ayuda al enfocar el icono con teclado y la oculta al salir', async () => {
    const user = userEvent.setup()
    render(<PqrsdForm />)

    const trigger = screen.getByRole('button', { name: 'Ayuda para elegir el tipo de PQRSD' })
    await user.tab()
    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('heading', { level: 2, name: 'Ayuda para elegir el tipo de PQRSD' }),
    ).toBeVisible()

    await user.tab()

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Ayuda para elegir el tipo de PQRSD' }),
    ).not.toBeInTheDocument()
  })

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
