import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function getFieldDescriptionId(id: string): string {
  return `${id}-description`
}

export function getFieldErrorId(id: string): string {
  return `${id}-error`
}

export function getFieldDescribedBy(
  id: string,
  description?: string,
  error?: string,
): string | undefined {
  const ids = [
    description ? getFieldDescriptionId(id) : '',
    error ? getFieldErrorId(id) : '',
  ].filter(Boolean)

  return ids.length > 0 ? ids.join(' ') : undefined
}

export type FieldProps = {
  id: string
  label: string
  labelAction?: ReactNode
  description?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}

export function Field({
  id,
  label,
  labelAction,
  description,
  error,
  required = false,
  children,
  className,
}: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="relative flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="font-body text-body font-semibold text-foreground">
          {label}
          {required ? <span className="font-normal text-muted"> (obligatorio)</span> : null}
        </label>
        {labelAction === undefined ? null : <div className="shrink-0">{labelAction}</div>}
      </div>
      {children}
      {description ? (
        <p id={getFieldDescriptionId(id)} className="font-body text-body text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={getFieldErrorId(id)}
          role="alert"
          className="font-body text-body font-semibold text-error"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
