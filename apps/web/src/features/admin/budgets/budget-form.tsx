'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  budgetResponseSchema,
  createBudgetSchema,
  updateBudgetSchema,
  type Budget,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Textarea, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { uploadAdminMedia } from '@/features/admin/upload-media'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/presupuestos'
const ACCEPT = '.pdf,.docx,.xlsx'

export function BudgetForm({ budget }: { budget?: Budget }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    year: String(budget?.year ?? new Date().getFullYear()),
    notes: budget?.notes ?? '',
  })
  const [mediaId, setMediaId] = useState<string | null>(budget?.mediaId ?? null)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function basePayload() {
    return {
      year: Number(form.year),
      ...(form.notes.trim().length === 0 ? {} : { notes: form.notes.trim() }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      notes: form.notes.trim().length === 0 ? null : form.notes.trim(),
      mediaId,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed =
      budget === undefined
        ? createBudgetSchema.safeParse(basePayload())
        : updateBudgetSchema.safeParse(editPayload())
    if (!parsed.success) {
      const next: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }
    if (file === null && mediaId === null) {
      setErrors({ file: 'Adjunta el documento del presupuesto.' })
      return
    }

    try {
      setLoading(true)
      let nextMediaId = mediaId
      if (file !== null) nextMediaId = await uploadAdminMedia(file)

      if (budget === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post(
            '/admin/budgets',
            { ...basePayload(), mediaId: nextMediaId ?? undefined },
            budgetResponseSchema,
            { headers },
          ),
        )
        toast({ title: 'Presupuesto creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(
          `/admin/budgets/${budget.id}`,
          { ...editPayload(), mediaId: nextMediaId },
          budgetResponseSchema,
          { headers },
        ),
      )
      toast({ title: 'Cambios guardados', variant: 'success' })
      setFile(null)
      setMediaId(nextMediaId)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
    >
      {formError === null ? null : <Alert variant="error" title={formError} />}

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="year"
          type="number"
          min={1900}
          max={2100}
          label="Año"
          required
          value={form.year}
          onChange={(event) => update('year', event.target.value)}
          error={errors.year}
        />
      </div>

      <Textarea
        name="notes"
        label="Notas"
        value={form.notes}
        onChange={(event) => update('notes', event.target.value)}
        error={errors.notes}
      />

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Documento del presupuesto
        </legend>
        <p className="font-body text-body text-muted">
          {mediaId === null
            ? 'Sin documento asociado.'
            : 'Documento asociado. Puedes reemplazarlo o quitarlo.'}
        </p>
        <FileField
          name="file"
          label="Archivo del presupuesto"
          accept={ACCEPT}
          description="PDF, DOCX o XLSX. Máximo 20 MB."
          required={mediaId === null && file === null}
          error={errors.file}
          onSelect={setFile}
          disabled={loading}
        />
        {mediaId === null || file !== null ? null : (
          <Button variant="tertiary" onClick={() => setMediaId(null)} disabled={loading}>
            Quitar documento
          </Button>
        )}
      </fieldset>

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {budget === undefined ? 'Crear presupuesto' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
