import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Setting } from '@cpgmae/contracts/content'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToastProvider } from '@/components/ui'
import { SettingsForm } from './settings-form'

const mocks = vi.hoisted(() => ({
  adminMutate: vi.fn(),
  refresh: vi.fn(),
}))

vi.mock('@/features/admin/client', () => ({ adminMutate: mocks.adminMutate }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }))

function setting(overrides: Partial<Setting>): Setting {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    key: 'site.name',
    value: '',
    scope: 'public',
    description: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

const settings: Setting[] = [
  setting({ key: 'site.name', value: 'CPGMAE' }),
  setting({
    id: '223e4567-e89b-42d3-a456-426614174000',
    key: 'site.maintenance.enabled',
    value: false,
    scope: 'private',
  }),
  setting({
    id: '323e4567-e89b-42d3-a456-426614174000',
    key: 'pqrsd.retention_years',
    value: 5,
    scope: 'private',
  }),
  setting({
    id: '423e4567-e89b-42d3-a456-426614174000',
    key: 'site.social.links',
    value: {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: 'https://x.com/cpgmae',
    },
  }),
]

function renderForm(customSettings: Setting[] = settings) {
  return render(
    <ToastProvider>
      <SettingsForm settings={customSettings} />
    </ToastProvider>,
  )
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('SettingsForm', () => {
  it('guarda solo los valores modificados', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve({ data: {}, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ put }, {}),
    )

    renderForm()

    const name = screen.getByLabelText('Nombre del sitio')
    await user.clear(name)
    await user.type(name, 'CPGMAE 2026')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith(
      '/admin/settings/site.name',
      { value: 'CPGMAE 2026' },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(mocks.refresh).toHaveBeenCalled()
  })

  it('convierte la casilla de mantenimiento y los años', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve({ data: {}, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ put }, {}),
    )

    renderForm()

    await user.click(screen.getByLabelText('Modo mantenimiento'))
    const years = screen.getByLabelText('Años de retención de PQRSD')
    await user.clear(years)
    await user.type(years, '7')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(put).toHaveBeenCalledWith(
      '/admin/settings/site.maintenance.enabled',
      { value: true },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
    expect(put).toHaveBeenCalledWith(
      '/admin/settings/pqrsd.retention_years',
      { value: 7 },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('muestra cinco campos de redes y guarda un único objeto', async () => {
    const user = userEvent.setup()
    const put = vi.fn(() => Promise.resolve({ data: {}, meta: {} }))
    mocks.adminMutate.mockImplementation((run: (api: unknown, headers: unknown) => unknown) =>
      run({ put }, {}),
    )

    renderForm()

    for (const label of ['Facebook', 'Instagram', 'LinkedIn', 'YouTube', 'X']) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }

    await user.type(screen.getByLabelText('Facebook'), 'https://facebook.com/cpgmae')
    await user.type(screen.getByLabelText('LinkedIn'), 'https://linkedin.com/company/cpgmae')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith(
      '/admin/settings/site.social.links',
      {
        value: {
          facebook: 'https://facebook.com/cpgmae',
          instagram: '',
          linkedin: 'https://linkedin.com/company/cpgmae',
          youtube: '',
          twitter: 'https://x.com/cpgmae',
        },
      },
      expect.anything(),
      expect.objectContaining({ headers: {} }),
    )
  })

  it('rechaza URLs inválidas sin guardar cambios', async () => {
    const user = userEvent.setup()

    renderForm()

    await user.type(screen.getByLabelText('Instagram'), 'no-es-url')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(mocks.adminMutate).not.toHaveBeenCalled()
    expect(screen.getByText('Revisa las URLs de redes sociales.')).toBeInTheDocument()
    expect(
      screen.getByText('Ingresa una URL HTTP o HTTPS válida o deja el campo vacío.'),
    ).toBeInTheDocument()
  })

  it('trata como vacía una configuración previa en formato de arreglo', () => {
    const legacySettings = settings.map((item) =>
      item.key === 'site.social.links'
        ? { ...item, value: ['https://www.facebook.com/cpgmae'] }
        : item,
    )

    renderForm(legacySettings)

    for (const label of ['Facebook', 'Instagram', 'LinkedIn', 'YouTube', 'X']) {
      expect(screen.getByLabelText(label)).toHaveValue('')
    }
  })
})
