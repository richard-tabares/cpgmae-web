import { render, screen } from '@testing-library/react'
import type { NewsImage } from '@cpgmae/contracts/content'
import { describe, expect, it } from 'vitest'
import { NewsImageGallery } from './news-image-gallery'

const baseImage: NewsImage = {
  id: '11111111-1111-4111-8111-111111111111',
  newsId: '22222222-2222-4222-8222-222222222222',
  mediaId: '33333333-3333-4333-8333-333333333333',
  originalName: 'primera.jpg',
  altText: 'Primera imagen',
  caption: 'Pie de la primera',
  position: 1,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const secondImage: NewsImage = {
  ...baseImage,
  id: '44444444-4444-4444-8444-444444444444',
  mediaId: '55555555-5555-4555-8555-555555555555',
  originalName: 'segunda.jpg',
  altText: '',
  caption: null,
  position: 0,
}

describe('NewsImageGallery', () => {
  it('no renderiza nada sin imágenes', () => {
    const { container } = render(<NewsImageGallery images={[]} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('ordena por posición, muestra alt y pie de foto', () => {
    render(<NewsImageGallery images={[baseImage, secondImage]} />)
    expect(screen.getByRole('heading', { name: 'Imágenes de la noticia' })).toBeInTheDocument()
    const images = screen.getAllByRole('img')
    expect(images).toHaveLength(2)
    expect(images[0]).toHaveAttribute('alt', 'segunda.jpg')
    expect(images[1]).toHaveAttribute('alt', 'Primera imagen')
    expect(screen.getByText('Pie de la primera')).toBeInTheDocument()
  })
})
