import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from './field'

describe('Field', () => {
  it('asocia etiqueta, ayuda y error con identificadores estables', () => {
    render(
      <Field
        id="nombre"
        label="Nombre"
        description="Escribe tu nombre completo"
        error="El nombre es obligatorio"
        required
      >
        <input id="nombre" />
      </Field>,
    )

    expect(screen.getByLabelText(/Nombre/)).toHaveAttribute('id', 'nombre')
    expect(screen.getByText('Escribe tu nombre completo')).toHaveAttribute(
      'id',
      'nombre-description',
    )
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'nombre-error')
    expect(screen.getByText('(obligatorio)')).toBeInTheDocument()
  })
})
