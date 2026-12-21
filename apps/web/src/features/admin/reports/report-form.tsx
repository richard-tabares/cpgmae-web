'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  REPORT_TYPES,
  createReportSchema,
  reportResponseSchema,
  updateReportSchema,
  type Report,
  type ReportType,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { SlugField } from '@/components/admin/slug-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { uploadAdminMedia } from '@/features/admin/upload-media'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/informes'
const ACCEPT = '.pdf,.docx,.xlsx'

const TYPE_LABELS: Record<ReportType, string> = {
  informe_gestion: 'Informe de gestión',
  rendicion_cuentas: 'Rendición de cuentas',
  informe_anual: 'Informe anual',
  otro: 'Otro',
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function ReportForm({ report }: { report?: Report }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    type: report?.type ?? 'informe_gestion',
    title: report?.title ?? '',
    period: report?.period ?? '',
    year: String(report?.year ?? new Date().getFullYear()),
    publicationDate: report?.publicationDate ?? today(),
    slug: report?.slug ?? '',
  })
  const [mediaId, setMediaId] = useState<string | null>(report?.mediaId ?? null)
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
      title: form.title.trim(),
      year: Number(form.year),
      publicationDate: form.publicationDate,
      slug: form.slug.trim(),
      ...(form.period.trim().length === 0 ? {} : { period: form.period.trim() }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      period: form.period.trim().length === 0 ? null : form.period.trim(),
      mediaId,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed =
      report === undefined
        ? createReportSchema.safeParse(basePayload())
        : updateReportSchema.safeParse(editPayload())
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
      setErrors({ file: 'Adjunta el documento del informe.' })
      return
    }

    try {
      setLoading(true)
      let nextMediaId = mediaId
      if (file !== null) nextMediaId = await uploadAdminMedia(file)

      if (report === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post(
            '/admin/reports',
            { ...basePayload(), mediaId: nextMediaId ?? undefined },
            reportResponseSchema,
            { headers },
          ),
        )
        toast({ title: 'Informe creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(
          `/admin/reports/${report.id}`,
          { ...editPayload(), mediaId: nextMediaId },
          reportResponseSchema,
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
          onChange={(event) => update('type', event.target.value as ReportType)}
          error={errors.type}
        >
          {REPORT_TYPES.map((value) => (
            <option key={value} value={value}>
              {TYPE_LABELS[value]}
            </option>
          ))}
        </Select>
        <TextField
          name="title"
          label="Título"
          required
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          error={errors.title}
        />
        <TextField
          name="period"
          label="Periodo"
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
          name="publicationDate"
          type="date"
          label="Fecha de publicación"
          required
          value={form.publicationDate}
          onChange={(event) => update('publicationDate', event.target.value)}
          error={errors.publicationDate}
        />
        <SlugField
          value={form.slug}
          source={form.title}
          onChange={(value) => update('slug', value)}
          error={errors.slug}
        />
      </div>

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Documento del informe
        </legend>
        <p className="font-body text-body text-muted">
          {mediaId === null
            ? 'Sin documento asociado.'
            : 'Documento asociado. Puedes reemplazarlo o quitarlo.'}
        </p>
        <FileField
          name="file"
          label="Archivo del informe"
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
        {report === undefined ? 'Crear informe' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
