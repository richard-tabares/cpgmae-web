'use client'

import { useId, useState } from 'react'
import { Field, getFieldDescribedBy } from '@/components/ui'

export function FileField({
  name,
  label,
  accept,
  description,
  required = false,
  error,
  disabled = false,
  onSelect,
}: {
  name: string
  label: string
  accept?: string
  description?: string
  required?: boolean
  error?: string
  disabled?: boolean
  onSelect: (file: File | null) => void
}) {
  const id = useId()
  const [fileName, setFileName] = useState('')
  const describedBy = getFieldDescribedBy(id, description, error)

  return (
    <Field id={id} label={label} description={description} error={error} required={required}>
      <input
        id={id}
        name={name}
        type="file"
        accept={accept}
        required={required}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          const file = event.target.files?.[0] ?? null
          setFileName(file?.name ?? '')
          onSelect(file)
        }}
        className="min-h-11 w-full rounded-md border border-border-control bg-background px-3 py-2 font-body text-body text-foreground file:mr-3 file:rounded-md file:border-0 file:bg-action file:px-3 file:py-2 file:font-semibold file:text-inverse focus-visible:focus-ring"
      />
      {fileName.length === 0 ? null : (
        <p className="font-body text-body text-muted">Archivo: {fileName}</p>
      )}
    </Field>
  )
}
