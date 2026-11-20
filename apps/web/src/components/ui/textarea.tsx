import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '@/lib/cn'
import { Field, getFieldDescribedBy } from './field'

export type TextareaProps = Omit<ComponentPropsWithRef<'textarea'>, 'id'> & {
  id?: string
  label: string
  description?: string
  error?: string
  required?: boolean
  containerClassName?: string
}

export function Textarea({
  id,
  label,
  description,
  error,
  required = false,
  className,
  containerClassName,
  ...props
}: TextareaProps) {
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
      <textarea
        id={fieldId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-24 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground placeholder:text-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-600 read-only:bg-surface',
          error ? 'border-error' : '',
          className,
        )}
        {...props}
      />
    </Field>
  )
}
