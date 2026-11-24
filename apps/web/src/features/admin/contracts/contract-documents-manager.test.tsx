import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ContractDetail } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { ContractDocumentsManager } from './contract-documents-manager'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  adminMutateVoid: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({
  adminMutate: mocks.adminMutate,
  adminMutateVoid: mocks.adminMutateVoid,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

const CONTRACT_ID = '123e4567-e89b-42d3-a456-426614174000'
const MEDIA_ID = '223e4567-e89b-42d3-a456-426614174000'
const DOCUMENT_ID = '323e4567-e89b-42d3-a456-426614174000'

function contract(overrides: Partial<ContractDetail> = {}): ContractDetail {
  return {
    id: CONTRACT_ID,
    contractType: 'contrato',
    number: 'CT-001',
    object: 'Prestación de servicios',
    contractor: 'Proveedor SA',
    contractorDocument: null,
    value: '1250000.00',
    modality: null,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    status: 'celebrado',
    secopUrl: null,
    slug: 'ct-001',
    url: '/contratacion/ct-001',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    documents: [],
    ...overrides,
  }
}

function document() {
  return {
    id: DOCUMENT_ID,
    contractId: CONTRACT_ID,
    mediaId: MEDIA_ID,
    documentType: 'contrato',
    title: 'Contrato firmado',
    mediaOriginalName: 'contrato.pdf',
    mediaMimeType: 'application/pdf',
    mediaSizeBytes: 2048,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

function renderManager(value: ContractDetail) {
  return render(
    <ToastProvider>
      <ContractDocumentsManager contract={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('ContractDocumentsManager', () => {
  it('asocia un documento subido', async () => {
    const user = userEvent.setup()
    const postForm = vi.fn(() =>
      Promise.resolve({ data: { id: MEDIA_ID }, meta: { warnings: [] } }),
    )
    const post = vi.fn(() => Promise.resolve({ data: document(), meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ postForm, post }, {}),
    )

    renderManager(contract())

    await user.upload(
      screen.getByLabelText('Archivo (obligatorio)'),
      new File(['contenido'], 'contrato.pdf', { type: 'application/pdf' }),
    )
    await user.type(screen.getByLabelText('Tipo de documento (obligatorio)'), 'contrato')
    await user.type(screen.getByLabelText('Título (obligatorio)'), 'Contrato firmado')
    await user.click(screen.getByRole('button', { name: 'Asociar documento' }))

    expect(postForm).toHaveBeenCalledWith('/admin/media', expect.any(FormData), expect.anything(), {
      headers: {},
    })
    expect(post).toHaveBeenCalledWith(
      `/admin/contracts/${CONTRACT_ID}/documents`,
      {
        mediaId: MEDIA_ID,
        documentType: 'contrato',
        title: 'Contrato firmado',
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('retira un documento', async () => {
    const user = userEvent.setup()
    const deleteRequest = vi.fn(() => Promise.resolve(null))
    mocks.adminMutateVoid.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ delete: deleteRequest }, {}),
    )

    renderManager(contract({ documents: [document()] }))

    await user.click(screen.getByRole('button', { name: 'Retirar' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Retirar' }))

    expect(deleteRequest).toHaveBeenCalledWith(
      `/admin/contracts/${CONTRACT_ID}/documents/${DOCUMENT_ID}`,
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
