import type { ReactNode } from 'react'
import { Fieldset } from './fieldset'

export type RadioGroupProps = {
  id?: string
  legend: string
  description?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function RadioGroup({
  id,
  legend,
  description,
  error,
  required = false,
  children,
  className,
}: RadioGroupProps) {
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
