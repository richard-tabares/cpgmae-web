import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Radio } from './radio'
import { RadioGroup } from './radio-group'

describe('RadioGroup', () => {
  it('agrupa radios con legend y error', () => {
    render(
      <RadioGroup
        id="canal"
        legend="Canal de contacto"
        description="Selecciona un canal"
        error="Selecciona un canal"
        required
      >
        <Radio name="canal" label="Correo" />
        <Radio name="canal" label="Teléfono" />
      </RadioGroup>,
    )

    const group = screen.getByRole('group', { name: /Canal de contacto/ })
    expect(group).toHaveAttribute('aria-required', 'true')
    expect(group).toHaveAttribute('aria-describedby', 'canal-description canal-error')
    expect(screen.getByRole('radio', { name: 'Correo' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Selecciona un canal')
  })
})
