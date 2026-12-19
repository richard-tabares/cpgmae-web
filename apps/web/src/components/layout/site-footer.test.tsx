import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SiteFooter } from './site-footer'

vi.mock('next/image', () => ({
  default: function MockImage() {
    return null
  },
}))

describe('SiteFooter', () => {
  it('muestra el nombre de cada red social en lugar del texto genérico', () => {
    render(
      <SiteFooter
        items={[]}
        settings={{
          'site.social.links': [
            'https://www.facebook.com/cpgmae',
            'https://www.instagram.com/cpgmae',
          ],
        }}
      />,
    )

    const list = screen.getByRole('list', { name: 'Redes sociales oficiales' })
    const facebook = within(list).getByRole('link', { name: 'Facebook' })
    const instagram = within(list).getByRole('link', { name: 'Instagram' })

    expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/cpgmae')
    expect(instagram).toHaveAttribute('href', 'https://www.instagram.com/cpgmae')
    expect(within(list).queryByText('Red social')).not.toBeInTheDocument()
  })

  it('distingue enlaces de la misma red con nombres accesibles únicos', () => {
    render(
      <SiteFooter
        items={[]}
        settings={{
          'site.social.links': [
            'https://facebook.com/cpgmae',
            'https://facebook.com/cpgmae/eventos',
          ],
        }}
      />,
    )

    const list = screen.getByRole('list', { name: 'Redes sociales oficiales' })
    expect(
      within(list).getByRole('link', { name: 'Facebook (facebook.com/cpgmae)' }),
    ).toBeInTheDocument()
    expect(
      within(list).getByRole('link', { name: 'Facebook (facebook.com/cpgmae/eventos)' }),
    ).toBeInTheDocument()
  })
})
