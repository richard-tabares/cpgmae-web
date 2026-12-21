'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  PLAN_TYPES,
  createPlanSchema,
  planResponseSchema,
  updatePlanSchema,
  type Plan,
  type PlanType,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { SlugField } from '@/components/admin/slug-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { uploadAdminMedia } from '@/features/admin/upload-media'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/planes'
const ACCEPT = '.pdf,.docx,.xlsx'

const TYPE_LABELS: Record<PlanType, string> = {
  plan_accion: 'Plan de acción',
  plan_desarrollo: 'Plan de desarrollo',
  plan_anticorrupcion: 'Plan anticorrupción',
  otro: 'Otro',
}

export function PlanForm({ plan }: { plan?: Plan }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    type: plan?.type ?? 'plan_accion',
    name: plan?.name ?? '',
    period: plan?.period ?? '',
    year: String(plan?.year ?? new Date().getFullYear()),
    validityStart: plan?.validityStart ?? '',
    validityEnd: plan?.validityEnd ?? '',
    slug: plan?.slug ?? '',
  })
  const [mediaId, setMediaId] = useState<string | null>(plan?.mediaId ?? null)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function basePayload() {
    return {
      type: form.type,
      name: form.name.trim(),
      period: form.period.trim(),
      year: Number(form.year),
      slug: form.slug.trim(),
      ...(form.validityStart.length === 0 ? {} : { validityStart: form.validityStart }),
      ...(form.validityEnd.length === 0 ? {} : { validityEnd: form.validityEnd }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      validityStart: form.validityStart.length === 0 ? null : form.validityStart,
      validityEnd: form.validityEnd.length === 0 ? null : form.validityEnd,
      mediaId,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (
      form.validityStart.length > 0 &&
      form.validityEnd.length > 0 &&
      form.validityEnd < form.validityStart
    ) {
      setErrors({ validityEnd: 'La vigencia final debe ser posterior al inicio.' })
      return
    }
    const parsed =
      plan === undefined
        ? createPlanSchema.safeParse(basePayload())
        : updatePlanSchema.safeParse(editPayload())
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
      setErrors({ file: 'Adjunta el documento del plan.' })
      return
    }

    try {
      setLoading(true)
      let nextMediaId = mediaId
      if (file !== null) nextMediaId = await uploadAdminMedia(file)

      if (plan === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post(
            '/admin/plans',
            { ...basePayload(), mediaId: nextMediaId ?? undefined },
            planResponseSchema,
            { headers },
          ),
        )
        toast({ title: 'Plan creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(
          `/admin/plans/${plan.id}`,
          { ...editPayload(), mediaId: nextMediaId },
          planResponseSchema,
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
        <Select
          name="type"
          label="Tipo"
          required
          value={form.type}
          onChange={(event) => update('type', event.target.value as PlanType)}
          error={errors.type}
        >
          {PLAN_TYPES.map((value) => (
            <option key={value} value={value}>
              {TYPE_LABELS[value]}
            </option>
          ))}
        </Select>
        <TextField
          name="name"
          label="Nombre"
          required
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
        />
        <TextField
          name="period"
          label="Periodo"
          required
          value={form.period}
          onChange={(event) => update('period', event.target.value)}
          error={errors.period}
        />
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
        <TextField
          name="validityStart"
          type="date"
          label="Inicio de vigencia"
          value={form.validityStart}
          onChange={(event) => update('validityStart', event.target.value)}
          error={errors.validityStart}
        />
        <TextField
          name="validityEnd"
          type="date"
          label="Fin de vigencia"
          value={form.validityEnd}
          onChange={(event) => update('validityEnd', event.target.value)}
          error={errors.validityEnd}
        />
        <SlugField
          value={form.slug}
          source={form.name}
          onChange={(value) => update('slug', value)}
          error={errors.slug}
        />
      </div>

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Documento del plan
        </legend>
        <p className="font-body text-body text-muted">
          {mediaId === null
            ? 'Sin documento asociado.'
            : 'Documento asociado. Puedes reemplazarlo o quitarlo.'}
        </p>
        <FileField
          name="file"
          label="Archivo del plan"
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
        {plan === undefined ? 'Crear plan' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
