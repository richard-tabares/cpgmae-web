import type { ReactNode } from 'react'
import { Fieldset } from './fieldset'

export type CheckboxGroupProps = {
  id?: string
  legend: string
  description?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function CheckboxGroup({
  id,
  legend,
  description,
  error,
  required = false,
  children,
  className,
}: CheckboxGroupProps) {
  return (
    <Fieldset
      id={id}
      legend={legend}
      description={description}
      error={error}
      required={required}
      className={className}
    >
      {children}
    </Fieldset>
  )
}
