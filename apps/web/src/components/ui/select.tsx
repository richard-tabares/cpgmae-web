import { ChevronDown } from 'lucide-react'
import { useId, type ComponentPropsWithRef } from 'react'
import { cn } from '@/lib/cn'
import { Field, getFieldDescribedBy } from './field'
import { Icon } from './icon'

export type SelectProps = Omit<ComponentPropsWithRef<'select'>, 'id'> & {
  id?: string
  label: string
  description?: string
  error?: string
  required?: boolean
  containerClassName?: string
}

export function Select({
  id,
  label,
  description,
  error,
  required = false,
  className,
  containerClassName,
  children,
  ...props
}: SelectProps) {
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
      <div className="relative">
        <select
          id={fieldId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-h-11 w-full appearance-none rounded-md border border-border-control bg-background px-3 py-2 pr-10 font-body text-body text-foreground focus-visible:focus-ring disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-100 disabled:text-neutral-600',
            error ? 'border-error' : '',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <Icon
          icon={ChevronDown}
          decorative
          size="sm"
          className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted"
        />
      </div>
    </Field>
  )
}
