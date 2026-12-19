import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Select } from './select'

describe('Select', () => {
  it('asocia etiqueta, ayuda y error al selector', () => {
    render(
      <Select
        id="departamento"
        label="Departamento"
        description="Selecciona el departamento"
        error="Debes seleccionar un departamento"
        required
      >
        <option value="">Seleccione</option>
        <option value="antioquia">Antioquia</option>
      </Select>,
    )

    const select = screen.getByRole('combobox', { name: /Departamento/ })
    expect(select).toBeRequired()
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute(
      'aria-describedby',
      'departamento-description departamento-error',
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Debes seleccionar un departamento')
  })

  it('renderiza una acción asociada a la etiqueta del selector', () => {
    render(
      <Select
        label="Departamento"
        labelAction={
          <button type="button" aria-label="Ayuda de departamentos">
            ?
          </button>
        }
      >
        <option value="antioquia">Antioquia</option>
      </Select>,
    )

    expect(screen.getByRole('combobox', { name: 'Departamento' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ayuda de departamentos' })).toBeInTheDocument()
  })

  it('permite seleccionar una opción', async () => {
    const user = userEvent.setup()
    render(
      <Select label="Departamento" defaultValue="">
        <option value="">Seleccione</option>
        <option value="antioquia">Antioquia</option>
      </Select>,
    )

    await user.selectOptions(screen.getByRole('combobox', { name: 'Departamento' }), 'antioquia')

    expect(screen.getByRole('combobox', { name: 'Departamento' })).toHaveValue('antioquia')
  })
})
