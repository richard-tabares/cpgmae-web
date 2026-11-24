'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createNormProjectSchema,
  normCommentResponseSchema,
  type Norm,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Select, Textarea, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function inDays(days: number): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function NormProjectForm({ norms }: { norms: Norm[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    normId: norms[0]?.id ?? '',
    title: '',
    body: '',
    commentPeriodStart: today(),
    commentPeriodEnd: inDays(30),
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (form.commentPeriodEnd < form.commentPeriodStart) {
      setErrors({ commentPeriodEnd: 'El fin del periodo debe ser posterior al inicio.' })
      return
    }

    const parsed = createNormProjectSchema.safeParse({
      commentType: 'proyecto_normativo',
      normId: form.normId,
      title: form.title.trim(),
      body: form.body.trim(),
      commentPeriodStart: form.commentPeriodStart,
      commentPeriodEnd: form.commentPeriodEnd,
    })
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setLoading(true)
      await adminMutate((api, headers) =>
        api.post(
          '/admin/norms/comments',
          parsed.data,
          normCommentResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Proyecto normativo creado', variant: 'success' })
      setForm({
        normId: form.normId,
        title: '',
        body: '',
        commentPeriodStart: today(),
        commentPeriodEnd: inDays(30),
      })
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  if (norms.length === 0) {
    return (
      <Alert variant="warning" title="No hay normas disponibles">
        Crea una norma antes de publicar un proyecto normativo.
      </Alert>
    )
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
    >
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <div className="grid gap-4 md:grid-cols-2">
        <Select
          name="normId"
          label="Norma asociada"
          required
          value={form.normId}
          onChange={(event) => update('normId', event.target.value)}
          error={errors.normId}
        >
          {norms.map((norm) => (
            <option key={norm.id} value={norm.id}>
              {norm.number} de {norm.year} · {norm.epigraph}
            </option>
          ))}
        </Select>
        <TextField
          name="title"
          label="Título del proyecto"
          required
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          error={errors.title}
        />
        <TextField
          name="commentPeriodStart"
          type="date"
          label="Inicio del periodo de comentarios"
          required
          value={form.commentPeriodStart}
          onChange={(event) => update('commentPeriodStart', event.target.value)}
          error={errors.commentPeriodStart}
        />
        <TextField
          name="commentPeriodEnd"
          type="date"
          label="Fin del periodo de comentarios"
          required
          value={form.commentPeriodEnd}
          onChange={(event) => update('commentPeriodEnd', event.target.value)}
          error={errors.commentPeriodEnd}
        />
      </div>
      <Textarea
        name="body"
        label="Descripción del proyecto"
        required
        value={form.body}
        onChange={(event) => update('body', event.target.value)}
        error={errors.body}
      />
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        Crear proyecto normativo
      </Button>
    </form>
  )
}
