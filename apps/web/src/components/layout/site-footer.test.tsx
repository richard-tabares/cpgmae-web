import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SiteFooter } from './site-footer'

vi.mock('next/image', () => ({
  default: function MockImage() {
    return null
  },
}))

describe('SiteFooter', () => {
  it('muestra las redes configuradas en una columna Redes con icono a la izquierda', () => {
    render(
      <SiteFooter
        items={[]}
        settings={{
          'site.social.links': {
            facebook: 'https://www.facebook.com/cpgmae',
            instagram: '',
            linkedin: 'https://www.linkedin.com/company/cpgmae',
            youtube: 'https://www.youtube.com/@cpgmae',
            twitter: 'https://x.com/cpgmae',
          },
          'site.contact.email': 'contacto@cpgmae.gov.co',
        }}
      />,
    )

    expect(screen.getByRole('contentinfo')).toHaveClass('bg-footer')
    expect(screen.getByText('contacto@cpgmae.gov.co').closest('p')).toHaveClass('text-link')

    const heading = screen.getByRole('heading', { name: 'Redes' })
    const section = heading.closest('section')
    expect(section).not.toBeNull()
    const list = within(section as HTMLElement).getByRole('list', {
      name: 'Redes sociales oficiales',
    })

    expect(heading.nextElementSibling).toBe(list)
    expect(list).toHaveClass('flex-col')
    const entitySection = screen.getByRole('heading', { name: 'CPGMAE' }).closest('section')
    expect(entitySection).not.toBeNull()
    expect(
      within(entitySection as HTMLElement).queryByRole('list', {
        name: 'Redes sociales oficiales',
      }),
    ).not.toBeInTheDocument()
    const links = within(list).getAllByRole('link')
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Facebook',
      'LinkedIn',
      'YouTube',
      'X',
    ])

    const facebook = within(list).getByRole('link', { name: 'Facebook' })
    expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/cpgmae')
    expect(facebook).toHaveAttribute('target', '_blank')
    expect(facebook).toHaveAttribute('rel', 'noopener noreferrer')
    const icon = facebook.querySelector('svg')
    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('aria-hidden', 'true')
    expect(facebook.firstElementChild).toBe(icon)
    expect(within(list).queryByText('Instagram')).not.toBeInTheDocument()
  })

  it('oculta la lista cuando no hay redes configuradas', () => {
    render(
      <SiteFooter
        items={[]}
        settings={{
          'site.social.links': {
            facebook: '',
            instagram: '   ',
            linkedin: '',
            youtube: '',
            twitter: '',
          },
        }}
      />,
    )

    expect(screen.queryByRole('list', { name: 'Redes sociales oficiales' })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Redes' })).not.toBeInTheDocument()
  })

  it('oculta las URLs inválidas y las configuraciones previas no soportadas', () => {
    render(
      <SiteFooter
        items={[]}
        settings={{
          'site.social.links': ['https://www.facebook.com/cpgmae'],
        }}
      />,
    )

    expect(screen.queryByRole('list', { name: 'Redes sociales oficiales' })).not.toBeInTheDocument()
  })
})
