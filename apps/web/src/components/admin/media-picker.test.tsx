import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MediaPicker } from './media-picker'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('@/lib/api/client', () => ({ createBrowserApi: () => ({ get: mocks.get }) }))

const media = {
  id: '11111111-1111-4111-8111-111111111111',
  originalName: 'portada.jpg',
  altText: 'Portada',
  mimeType: 'image/jpeg',
  extension: 'jpg',
  sizeBytes: 2048,
}

afterEach(() => {
  vi.clearAllMocks()
})

describe('MediaPicker', () => {
  it('selecciona una imagen desde el selector con una acción icono accesible', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    mocks.get.mockResolvedValue({ data: [media], meta: {} })

    render(<MediaPicker value={null} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Elegir medio' }))

    const selectButton = await screen.findByRole('button', { name: 'Seleccionar' })
    expect(selectButton).toHaveAttribute('title', 'Seleccionar')
    await user.click(selectButton)

    expect(onChange).toHaveBeenCalledWith(media.id)
  })

  it('muestra la imagen seleccionada con una acción icono deshabilitada por estado', async () => {
    const user = userEvent.setup()
    mocks.get.mockResolvedValue({ data: [media], meta: {} })

    render(<MediaPicker value={media.id} onChange={vi.fn()} />)
    await user.click(screen.getByRole('button', { name: 'Cambiar medio' }))

    const selectedButton = await screen.findByRole('button', { name: 'Seleccionada' })
    expect(selectedButton).toHaveAttribute('title', 'Seleccionada')
  })
})
