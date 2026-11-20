import { useId, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn'
import { getFieldDescribedBy } from './field'

export type RadioProps = Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'type'> & {
  id?: string
  label: string
  description?: string
  error?: string
}

export function Radio({ id, label, description, error, className, ...props }: RadioProps) {
  const generatedId = useId()
  const radioId = id ?? generatedId
  const describedBy = getFieldDescribedBy(radioId, description, error)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          id={radioId}
          type="radio"
          aria-describedby={describedBy}
          className={cn(
            'mt-0.5 size-5 shrink-0 accent-[var(--color-action)] focus-visible:focus-ring disabled:cursor-not-allowed disabled:accent-[var(--color-neutral-400)]',
            className,
          )}
          {...props}
        />
        <label htmlFor={radioId} className="font-body text-body text-foreground">
          {label}
        </label>
      </div>
      {description ? (
        <p id={`${radioId}-description`} className="pl-8 font-body text-body text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${radioId}-error`}
          role="alert"
          className="pl-8 font-body text-body font-semibold text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
