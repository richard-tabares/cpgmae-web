import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { NavItem } from '@/lib/navigation'
import { SiteNavigation } from './site-navigation'

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}))

const items: NavItem[] = [
  { label: 'Inicio', href: '/' },
  {
    label: 'Planes y Proyectos',
    href: '/planes',
    children: [
      { label: 'Planes de Acción', href: '/planes/accion' },
      { label: 'Presupuesto', href: '/planes/presupuesto' },
    ],
  },
  {
    label: 'Atención y Servicios',
    href: '/atencion',
    children: [{ label: 'Trámites y servicios', href: '/atencion/tramites' }],
  },
]

function getDesktopNav() {
  return screen.getByRole('navigation', { name: 'Menú principal' })
}

describe('SiteNavigation de escritorio', () => {
  it('enlaza la opción principal a su página y muestra el submenú al pasar el puntero', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const link = within(nav).getByRole('link', { name: 'Planes y Proyectos' })
    const trigger = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })

    expect(link).toHaveAttribute('href', '/planes')

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()

    await user.hover(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(within(nav).getByRole('link', { name: 'Planes de Acción' })).toBeVisible()

    await user.unhover(trigger)

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()
  })

  it('mantiene abierto el submenú al pasar a una subopción y cierra el anterior al cambiar de elemento', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const plans = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })
    const services = within(nav).getByRole('button', { name: 'Submenú de Atención y Servicios' })
    const plansItem = plans.closest('li')

    expect(plansItem).not.toBeNull()

    await user.hover(plans)
    const child = within(nav).getByRole('link', { name: 'Planes de Acción' })

    fireEvent.pointerLeave(plansItem as HTMLElement, {
      pointerType: 'mouse',
      relatedTarget: child,
    })

    expect(plans).toHaveAttribute('aria-expanded', 'true')
    expect(child).toBeVisible()

    await user.hover(services)

    expect(plans).toHaveAttribute('aria-expanded', 'false')
    expect(services).toHaveAttribute('aria-expanded', 'true')
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Trámites y servicios' })).toBeVisible()
  })

  it('conserva la apertura por clic', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const trigger = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(within(nav).getByRole('link', { name: 'Presupuesto' })).toBeVisible()

    await user.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Presupuesto' })).not.toBeInTheDocument()
  })

  it('permite abrir con teclado, cerrar con Escape y devolver el foco al control', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const link = within(nav).getByRole('link', { name: 'Planes y Proyectos' })
    const trigger = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })

    await user.tab()
    await user.tab()
    expect(link).toHaveFocus()

    await user.tab()
    expect(trigger).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    await user.tab()
    expect(within(nav).getByRole('link', { name: 'Planes de Acción' })).toHaveFocus()

    await user.keyboard('{Escape}')

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(trigger).toHaveFocus()
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()
  })

  it('cierra el submenú cuando el foco sale del grupo', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const trigger = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })
    const services = within(nav).getByRole('link', { name: 'Atención y Servicios' })

    await user.click(trigger)
    await user.tab()
    await user.tab()
    await user.tab()

    expect(services).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()
  })

  it('no abre el submenú con puntero táctil', () => {
    render(<SiteNavigation items={items} />)

    const nav = getDesktopNav()
    const trigger = within(nav).getByRole('button', { name: 'Submenú de Planes y Proyectos' })
    const item = trigger.closest('li')

    expect(item).not.toBeNull()
    fireEvent.pointerEnter(item as HTMLElement, { pointerType: 'touch' })

    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(within(nav).queryByRole('link', { name: 'Planes de Acción' })).not.toBeInTheDocument()
  })

  it('conserva el menú móvil por toque', async () => {
    const user = userEvent.setup()
    render(<SiteNavigation items={items} />)

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }))

    const mobileNav = screen.getByRole('navigation', { name: 'Menú principal móvil' })
    expect(within(mobileNav).getByRole('link', { name: 'Planes y Proyectos' })).toBeVisible()
    expect(within(mobileNav).getByRole('link', { name: 'Planes de Acción' })).toBeVisible()
  })
})
