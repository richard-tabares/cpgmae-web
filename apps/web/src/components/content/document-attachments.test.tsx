import { render, screen } from '@testing-library/react'
import type { ContentDocument } from '@cpgmae/contracts/content'
import { describe, expect, it } from 'vitest'
import { DocumentAttachments } from './document-attachments'

const documents: ContentDocument[] = [
  {
    mediaId: '11111111-1111-4111-8111-111111111111',
    title: 'Informe anual',
    originalName: 'informe-anual.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 2048,
  },
  {
    mediaId: '22222222-2222-4222-8222-222222222222',
    title: 'Anexo',
    originalName: 'anexo.pdf',
    mimeType: 'application/pdf',
    extension: 'pdf',
    sizeBytes: 4096,
  },
]

describe('DocumentAttachments', () => {
  it('no renderiza nada sin documentos', () => {
    const { container } = render(<DocumentAttachments documents={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renderiza los documentos en orden con enlaces de descarga', () => {
    render(<DocumentAttachments documents={documents} />)

    expect(screen.getByRole('heading', { name: 'Documentos adjuntos' })).toBeInTheDocument()
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual(['Informe anual', 'Anexo'])
    expect(links[0]).toHaveAttribute('href', '/api/v1/media/11111111-1111-4111-8111-111111111111')
    expect(screen.getByText(/informe-anual.pdf/)).toBeInTheDocument()
  })
})
