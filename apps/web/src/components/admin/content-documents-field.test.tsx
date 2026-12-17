import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ContentDocument } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ContentDocumentsField } from './content-documents-field'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/api/client', () => ({ createBrowserApi: () => ({ get: mocks.get }) }))

const firstDocument: ContentDocument = {
  mediaId: '11111111-1111-4111-8111-111111111111',
  title: 'Primero',
  originalName: 'primero.pdf',
  mimeType: 'application/pdf',
  extension: 'pdf',
  sizeBytes: 2048,
}

const secondDocument: ContentDocument = {
  mediaId: '22222222-2222-4222-8222-222222222222',
  title: 'Segundo',
  originalName: 'segundo.pdf',
  mimeType: 'application/pdf',
  extension: 'pdf',
  sizeBytes: 4096,
}

function Harness({
  initial,
  onChange,
}: {
  initial: ContentDocument[]
  onChange: (value: ContentDocument[]) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <ContentDocumentsField
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('ContentDocumentsField', () => {
  it('busca documentos públicos de Medios y agrega el seleccionado', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    mocks.get.mockResolvedValue({
      data: [
        {
          id: firstDocument.mediaId,
          originalName: 'informe.pdf',
          mimeType: 'application/pdf',
          extension: 'pdf',
          sizeBytes: 2048,
        },
      ],
      meta: {},
    })

    render(<ContentDocumentsField value={[]} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Agregar documento' }))

    expect(await screen.findByText('informe.pdf')).toBeInTheDocument()
    expect(mocks.get).toHaveBeenCalledWith(
      '/admin/media',
      expect.anything(),
      expect.objectContaining({
        query: { kind: 'document', visibility: 'public', pageSize: 24, q: undefined },
      }),
    )

    await user.click(screen.getByRole('button', { name: 'Agregar' }))
    expect(onChange).toHaveBeenCalledWith([
      {
        mediaId: firstDocument.mediaId,
        title: 'informe.pdf',
        originalName: 'informe.pdf',
        mimeType: 'application/pdf',
        extension: 'pdf',
        sizeBytes: 2048,
      },
    ])
  })

  it('edita el título, reordena y quita documentos de la lista', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Harness initial={[firstDocument, secondDocument]} onChange={onChange} />)

    const title = screen.getByLabelText('Título del documento 1')
    await user.clear(title)
    await user.type(title, 'Título nuevo')
    expect(screen.getByLabelText('Título del documento 1')).toHaveValue('Título nuevo')

    const secondRow = screen.getByDisplayValue('Segundo').closest('li')
    expect(secondRow).not.toBeNull()
    await user.click(within(secondRow as HTMLElement).getByRole('button', { name: 'Subir' }))
    expect(screen.getByLabelText('Título del documento 1')).toHaveValue('Segundo')
    expect(screen.getByLabelText('Título del documento 2')).toHaveValue('Título nuevo')

    const secondRowAfterMove = screen.getByDisplayValue('Segundo').closest('li')
    expect(secondRowAfterMove).not.toBeNull()
    await user.click(within(secondRowAfterMove as HTMLElement).getByRole('button', { name: 'Quitar' }))
    expect(screen.queryByLabelText('Título del documento 2')).not.toBeInTheDocument()
  })

  it('muestra estados vacíos del selector y deshabilita duplicados', async () => {
    const user = userEvent.setup()
    mocks.get.mockResolvedValueOnce({ data: [], meta: {} })
    const { unmount } = render(<ContentDocumentsField value={[]} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Agregar documento' }))
    expect(
      await screen.findByText(/No hay documentos públicos disponibles en Medios/),
    ).toBeInTheDocument()

    mocks.get.mockResolvedValueOnce({ data: [], meta: {} })
    await user.type(screen.getByLabelText('Buscar por nombre'), 'acta')
    await user.click(screen.getByRole('button', { name: 'Buscar' }))
    expect(
      await screen.findByText('No se encontraron documentos para la búsqueda.'),
    ).toBeInTheDocument()
    unmount()

    mocks.get.mockResolvedValueOnce({
      data: [
        {
          id: firstDocument.mediaId,
          originalName: 'primero.pdf',
          mimeType: 'application/pdf',
          extension: 'pdf',
          sizeBytes: 2048,
        },
      ],
      meta: {},
    })
    render(<ContentDocumentsField value={[firstDocument]} onChange={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Agregar documento' }))
    expect(await screen.findByRole('button', { name: 'Agregado' })).toBeDisabled()
  })

  it('muestra error de carga, permite reintentar y limita a 20 documentos', async () => {
    const user = userEvent.setup()
    mocks.get.mockRejectedValueOnce(new Error('sin conexión')).mockResolvedValueOnce({
      data: [],
      meta: {},
    })
    const { unmount } = render(<ContentDocumentsField value={[]} onChange={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Agregar documento' }))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(/No hay documentos públicos disponibles/)).toBeInTheDocument()
    unmount()

    const twenty = Array.from({ length: 20 }, (_item, index) => ({
      ...firstDocument,
      mediaId: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      title: `Documento ${index}`,
    }))
    render(<ContentDocumentsField value={twenty} onChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Agregar documento' })).toBeDisabled()
  })
})
