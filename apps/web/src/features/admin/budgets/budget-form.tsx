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
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/presupuestos'

export function BudgetForm({ budget }: { budget?: Budget }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    year: String(budget?.year ?? new Date().getFullYear()),
    notes: budget?.notes ?? '',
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

    const payload = {
      year: Number(form.year),
      ...(form.notes.trim().length === 0 ? {} : { notes: form.notes.trim() }),
    }
    const parsed =
      budget === undefined
        ? createBudgetSchema.safeParse(payload)
        : updateBudgetSchema.safeParse({
            ...payload,
            notes: form.notes.trim().length === 0 ? null : form.notes.trim(),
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
      if (budget === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/budgets', parsed.data, budgetResponseSchema, { headers }),
        )
        toast({ title: 'Presupuesto creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/budgets/${budget.id}`, parsed.data, budgetResponseSchema, {
          headers,
        }),
      )
      toast({ title: 'Cambios guardados', variant: 'success' })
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
      <Alert variant="info" title="Totales automáticos">
        Los totales aprobado y ejecutado se calculan con la suma de los rubros del presupuesto.
      </Alert>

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

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {budget === undefined ? 'Crear presupuesto' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
