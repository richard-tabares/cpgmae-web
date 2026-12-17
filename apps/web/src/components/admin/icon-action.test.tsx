import { render, screen } from '@testing-library/react'
import { Pencil, Trash2 } from 'lucide-react'
import { describe, expect, it, vi } from 'vitest'
import { IconActionButton, IconActionLink } from './icon-action'

describe('IconActionLink', () => {
  it('expone aria-label y title con el nombre de la acción', () => {
    render(<IconActionLink href="/gestion/contenido/paginas/1" icon={Pencil} label="Editar" />)

    const link = screen.getByRole('link', { name: 'Editar' })
    expect(link).toHaveAttribute('href', '/gestion/contenido/paginas/1')
    expect(link).toHaveAttribute('title', 'Editar')
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('IconActionButton', () => {
  it('expone aria-label, title y ejecuta la acción', () => {
    const onClick = vi.fn()
    render(<IconActionButton icon={Trash2} label="Eliminar" variant="danger" onClick={onClick} />)

    const button = screen.getByRole('button', { name: 'Eliminar' })
    expect(button).toHaveAttribute('title', 'Eliminar')
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('conserva el nombre accesible y el estado deshabilitado', () => {
    render(<IconActionButton icon={Trash2} label="Eliminar" disabled />)

    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeDisabled()
  })

  it('conserva el nombre accesible y el estado de carga', () => {
    render(<IconActionButton icon={Trash2} label="Retirar" isLoading />)

    const button = screen.getByRole('button', { name: 'Retirar' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})
