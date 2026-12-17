'use client'

import { useEffect, useRef, type ChangeEvent } from 'react'
import { Button, TextField } from '@/components/ui'
import { slugify } from '@/features/admin/slug'

export type SlugFieldProps = {
  value: string
  source: string
  onChange: (value: string) => void
  error?: string
}

export function SlugField({ value, source, onChange, error }: SlugFieldProps) {
  const manualRef = useRef(value.length > 0 && value !== slugify(source))
  const previousSourceRef = useRef(source)

  useEffect(() => {
    if (previousSourceRef.current === source) return
    previousSourceRef.current = source
    if (manualRef.current) return
    const next = slugify(source)
    if (next !== value) onChange(next)
  }, [source, value, onChange])

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    manualRef.current = true
    onChange(event.target.value)
  }

  function handleGenerate() {
    manualRef.current = false
    onChange(slugify(source))
  }

  return (
    <TextField
      name="slug"
      label="Slug"
      description="Minúsculas, números y guiones."
      required
      value={value}
      onChange={handleChange}
      error={error}
      action={
        <Button variant="secondary" className="whitespace-nowrap" onClick={handleGenerate}>
          Generar Slug
        </Button>
      }
    />
  )
}
