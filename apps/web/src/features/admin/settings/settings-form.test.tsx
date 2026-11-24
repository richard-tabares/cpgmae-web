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
    value: ['https://example.test'],
  }),
]

function renderForm() {
  return render(
    <ToastProvider>
      <SettingsForm settings={settings} />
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
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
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
    mocks.adminMutate.mockImplementation(
      (run: (api: unknown, headers: unknown) => unknown) => run({ put }, {}),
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
})
