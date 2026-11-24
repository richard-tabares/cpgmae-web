import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DatasetDetail, DatasetResource } from '@cpgmae/contracts/mission'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { DatasetResourcesManager } from './dataset-resources-manager'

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

const DATASET_ID = '123e4567-e89b-42d3-a456-426614174000'

function resource(overrides: Partial<DatasetResource> = {}): DatasetResource {
  return {
    id: '223e4567-e89b-42d3-a456-426614174000',
    datasetId: DATASET_ID,
    name: 'Contratación 2026',
    format: 'CSV',
    mediaId: null,
    url: 'https://example.test/contratacion.csv',
    mediaOriginalName: null,
    mediaMimeType: null,
    mediaSizeBytes: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function dataset(resources: DatasetResource[]): DatasetDetail {
  return {
    id: DATASET_ID,
    name: 'Contratación',
    slug: 'contratacion',
    description: null,
    formats: ['CSV'],
    license: 'CC-BY-4.0',
    datosGovUrl: null,
    publicationDate: null,
    url: '/datos-abiertos/contratacion',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    deletedAt: null,
    resources,
  }
}

function renderManager(value: DatasetDetail) {
  return render(
    <ToastProvider>
      <DatasetResourcesManager dataset={value} canWrite />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('DatasetResourcesManager', () => {
  it('exige archivo o enlace', async () => {
    const user = userEvent.setup()
    renderManager(dataset([]))

    await user.click(screen.getByRole('button', { name: 'Agregar recurso' }))

    expect(
      screen.getByText('Agrega un archivo o una URL para el recurso.'),
    ).toBeInTheDocument()
    expect(mocks.adminMutate).not.toHaveBeenCalled()
  })

  it('agrega un recurso con enlace', async () => {
    const user = userEvent.setup()
    const post = vi.fn(() => Promise.resolve({ data: resource(), meta: {} }))
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ post }, {}),
    )

    renderManager(dataset([]))

    await user.type(screen.getAllByLabelText('Nombre (obligatorio)')[0]!, 'Contratación 2026')
    await user.type(screen.getAllByLabelText('Formato (obligatorio)')[0]!, 'CSV')
    await user.type(
      screen.getAllByLabelText('URL del recurso')[0]!,
      'https://example.test/contratacion.csv',
    )
    await user.click(screen.getByRole('button', { name: 'Agregar recurso' }))

    expect(post).toHaveBeenCalledWith(
      `/admin/datasets/${DATASET_ID}/resources`,
      {
        name: 'Contratación 2026',
        format: 'CSV',
        url: 'https://example.test/contratacion.csv',
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })
})
