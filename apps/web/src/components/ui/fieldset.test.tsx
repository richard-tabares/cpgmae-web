import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Fieldset } from './fieldset'

describe('Fieldset', () => {
  it('usa legend y asocia ayuda y error al grupo', () => {
    render(
      <Fieldset
        id="preferencias"
        legend="Preferencias"
        description="Selecciona una opción"
        error="Debes seleccionar una opción"
        required
      >
        <label>
          <input type="radio" name="preferencia" /> Opción A
        </label>
      </Fieldset>,
    )

    const group = screen.getByRole('group', { name: /Preferencias/ })
    expect(group).toHaveAttribute('aria-required', 'true')
    expect(group).toHaveAttribute('aria-describedby', 'preferencias-description preferencias-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Debes seleccionar una opción')
  })
})
