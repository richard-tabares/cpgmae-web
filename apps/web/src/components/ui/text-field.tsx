import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '@/lib/cn'
import { Field, getFieldDescribedBy } from './field'

export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'id'> & {
  id?: string
  label: string
  description?: string
  error?: string
  required?: boolean
  containerClassName?: string
}

export function TextField({
  id,
  label,
  description,
  error,
  required = false,
  className,
  containerClassName,
  ...props
}: TextFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const describedBy = getFieldDescribedBy(fieldId, description, error)

  return (
    <Field
      id={fieldId}
      label={label}
      description={description}
      error={error}
      required={required}
      className={containerClassName}
    >
      <input
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground placeholder:text-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-600 read-only:bg-surface',
          error ? 'border-error' : '',
          className,
        )}
        {...props}
      />
    </Field>
  )
}
