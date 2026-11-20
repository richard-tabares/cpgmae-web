import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type FieldsetProps = {
  id?: string
  legend: string
  description?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Fieldset({
  id,
  legend,
  description,
  error,
  required = false,
  children,
  className,
}: FieldsetProps) {
  const generatedId = useId()
  const fieldsetId = id ?? generatedId
  const descriptionId = description ? `${fieldsetId}-description` : undefined
  const errorId = error ? `${fieldsetId}-error` : undefined
  const describedBy = [descriptionId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <fieldset
      id={fieldsetId}
      aria-describedby={describedBy}
      aria-required={required || undefined}
      className={cn('flex flex-col gap-2', className)}
    >
      <legend className="font-body text-body font-semibold text-foreground">
        {legend}
        {required ? <span className="font-normal text-muted"> (obligatorio)</span> : null}
      </legend>
      {children}
      {description ? (
        <p id={descriptionId} className="font-body text-body text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="font-body text-body font-semibold text-error">
          {error}
        </p>
      ) : null}
    </fieldset>
  )
}
