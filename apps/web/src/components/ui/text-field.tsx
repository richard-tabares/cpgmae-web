import { useId, type ComponentPropsWithRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { Field, getFieldDescribedBy } from './field'

export type TextFieldProps = Omit<ComponentPropsWithRef<'input'>, 'id'> & {
  id?: string
  label: string
  description?: string
  error?: string
  required?: boolean
  containerClassName?: string
  action?: ReactNode
}

export function TextField({
  id,
  label,
  description,
  error,
  required = false,
  className,
  containerClassName,
  action,
  ...props
}: TextFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const describedBy = getFieldDescribedBy(fieldId, description, error)

  const input = (
    <input
      id={fieldId}
      required={required}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      className={cn(
        'min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground placeholder:text-muted focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-border disabled:bg-surface disabled:text-muted read-only:bg-surface',
        error ? 'border-error' : '',
        className,
      )}
      {...props}
    />
  )

  return (
    <Field
      id={fieldId}
      label={label}
      description={description}
      error={error}
      required={required}
      className={containerClassName}
    >
      {action === undefined ? (
        input
      ) : (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">{input}</div>
          <div className="shrink-0">{action}</div>
        </div>
      )}
    </Field>
  )
}
