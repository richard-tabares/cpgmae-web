import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Checkbox } from './checkbox'
import { CheckboxGroup } from './checkbox-group'

describe('CheckboxGroup', () => {
  it('agrupa casillas con legend, ayuda y error', () => {
    render(
      <CheckboxGroup
        id="intereses"
        legend="Intereses"
        description="Selecciona al menos uno"
        error="Selecciona un interés"
        required
      >
        <Checkbox label="Noticias" />
        <Checkbox label="Proyectos" />
      </CheckboxGroup>,
    )

    const group = screen.getByRole('group', { name: /Intereses/ })
    expect(group).toHaveAttribute('aria-required', 'true')
    expect(group).toHaveAttribute('aria-describedby', 'intereses-description intereses-error')
    expect(screen.getByRole('checkbox', { name: 'Noticias' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Selecciona un interés')
  })
})
