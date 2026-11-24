'use client'

import { useId } from 'react'
import { RichText } from '@/components/content/rich-text'
import { Field, getFieldDescribedBy } from '@/components/ui'

const controlClass =
  'min-h-64 w-full rounded-md border border-border-control bg-background px-3 py-2 font-mono text-body text-foreground placeholder:text-muted focus-visible:focus-ring'

export function HtmlEditor({
  value,
  onChange,
  label = 'Cuerpo',
  error,
  required = false,
}: {
  value: string
  onChange: (value: string) => void
  label?: string
  error?: string
  required?: boolean
}) {
  const id = useId()
  const description = 'HTML permitido: títulos, párrafos, listas, enlaces y tablas.'
  const describedBy = getFieldDescribedBy(id, description, error)

  return (
    <div className="flex flex-col gap-3">
      <Field id={id} label={label} description={description} error={error} required={required}>
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={14}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={controlClass}
        />
      </Field>
      <details className="rounded-md border border-border bg-surface p-3">
        <summary className="cursor-pointer font-body text-body font-semibold text-foreground">
          Vista previa del contenido
        </summary>
        <div className="mt-3 rounded-md border border-border bg-background p-4">
          {value.trim().length === 0 ? (
            <p className="font-body text-body text-muted">Aún no hay contenido para previsualizar.</p>
          ) : (
            <RichText html={value} />
          )}
        </div>
      </details>
    </div>
  )
}
