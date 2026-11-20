'use client'

import { useEffect, useId, useRef, type ComponentPropsWithoutRef } from 'react'
import { cn } from '@/lib/cn'
import { getFieldDescribedBy } from './field'

export type CheckboxProps = Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'type'> & {
  id?: string
  label: string
  description?: string
  error?: string
  indeterminate?: boolean
}

export function Checkbox({
  id,
  label,
  description,
  error,
  indeterminate = false,
  className,
  ...props
}: CheckboxProps) {
  const generatedId = useId()
  const checkboxId = id ?? generatedId
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate
    }
  }, [indeterminate])

  const describedBy = getFieldDescribedBy(checkboxId, description, error)

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          ref={inputRef}
          id={checkboxId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'mt-0.5 size-5 shrink-0 accent-[var(--color-action)] focus-visible:focus-ring disabled:cursor-not-allowed disabled:accent-[var(--color-neutral-400)]',
            className,
          )}
          {...props}
        />
        <label htmlFor={checkboxId} className="font-body text-body text-foreground">
          {label}
        </label>
      </div>
      {description ? (
        <p id={`${checkboxId}-description`} className="pl-8 font-body text-body text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={`${checkboxId}-error`}
          role="alert"
          className="pl-8 font-body text-body font-semibold text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
