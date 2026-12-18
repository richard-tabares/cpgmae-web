import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { PortalTheme } from './theme-provider'
import { THEME_COOKIE_NAMES } from './theme'

function clearThemeCookies() {
  for (const name of Object.values(THEME_COOKIE_NAMES)) {
    document.cookie = `${name}=; Path=/; Max-Age=0`
  }
}

afterEach(() => {
  vi.restoreAllMocks()
  clearThemeCookies()
})

function renderPortal(initialTheme: 'light' | 'dark' = 'light') {
  return render(
    <PortalTheme portal="public" initialTheme={initialTheme}>
      <ThemeToggle />
    </PortalTheme>,
  )
}

describe('PortalTheme y ThemeToggle', () => {
  it('inicia en claro por defecto y expone el estado del botón', () => {
    const { container } = renderPortal()

    const wrapper = container.querySelector('[data-theme]')
    expect(wrapper).toHaveAttribute('data-theme', 'light')
    expect(wrapper).toHaveStyle({ colorScheme: 'light' })

    const button = screen.getByRole('button', { name: 'Cambiar a tema oscuro' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('aplica el tema inicial recibido del servidor sin esperar interacción', () => {
    const { container } = renderPortal('dark')

    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('alterna el tema, guarda solo la cookie del portal y conserva el foco', async () => {
    const user = userEvent.setup()
    const { container } = renderPortal()
    const button = screen.getByRole('button', { name: 'Cambiar a tema oscuro' })

    await user.click(button)

    const wrapper = container.querySelector('[data-theme]')
    expect(wrapper).toHaveAttribute('data-theme', 'dark')
    expect(wrapper).toHaveStyle({ colorScheme: 'dark' })
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveFocus()
    expect(document.cookie).toContain(`${THEME_COOKIE_NAMES.public}=dark`)
    expect(document.cookie).not.toContain(`${THEME_COOKIE_NAMES.admin}=`)
    expect(screen.getByText('Tema oscuro activado')).toBeInTheDocument()

    await user.click(button)

    expect(wrapper).toHaveAttribute('data-theme', 'light')
    expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(document.cookie).toContain(`${THEME_COOKIE_NAMES.public}=light`)
    expect(screen.getByText('Tema claro activado')).toBeInTheDocument()
  })

  it('opera con teclado y mantiene el foco en el botón', async () => {
    const user = userEvent.setup()
    const { container } = renderPortal()
    const button = screen.getByRole('button', { name: 'Cambiar a tema oscuro' })

    await user.tab()
    expect(button).toHaveFocus()

    await user.keyboard('{Enter}')

    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'dark')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(button).toHaveFocus()
  })

  it('cambia el tema en memoria cuando el almacenamiento está bloqueado', async () => {
    const user = userEvent.setup()
    vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {
      throw new Error('almacenamiento bloqueado')
    })
    const { container } = renderPortal()

    await user.click(screen.getByRole('button', { name: 'Cambiar a tema oscuro' }))

    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('button', { name: 'Cambiar a tema claro' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('Tema oscuro activado')).toBeInTheDocument()
  })
})
