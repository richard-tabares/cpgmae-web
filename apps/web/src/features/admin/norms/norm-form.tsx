'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  NORM_TYPES,
  NORM_VALIDITY_STATUSES,
  createNormSchema,
  normResponseSchema,
  updateNormSchema,
  type Norm,
  type NormType,
  type NormValidityStatus,
} from '@cpgmae/contracts/mission'
import { mediaUploadResponseSchema } from '@cpgmae/contracts/media'
import { Alert, Button, Select, Textarea, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/normatividad/normas'
const ACCEPT = '.pdf,.docx,.xlsx'

const TYPE_LABELS: Record<NormType, string> = {
  ley: 'Ley',
  decreto: 'Decreto',
  resolucion: 'Resolución',
  acuerdo: 'Acuerdo',
  circular: 'Circular',
  ordenanza: 'Ordenanza',
  otro: 'Otro',
}

const VALIDITY_LABELS: Record<NormValidityStatus, string> = {
  vigente: 'Vigente',
  derogada: 'Derogada',
  modificada: 'Modificada',
  compilada: 'Compilada',
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function NormForm({ norm }: { norm?: Norm }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    type: norm?.type ?? 'ley',
    number: norm?.number ?? '',
    year: String(norm?.year ?? new Date().getFullYear()),
    issuingEntity: norm?.issuingEntity ?? '',
    epigraph: norm?.epigraph ?? '',
    summary: norm?.summary ?? '',
    validityStatus: norm?.validityStatus ?? 'vigente',
    publicationDate: norm?.publicationDate ?? today(),
    officialUrl: norm?.officialUrl ?? '',
    slug: norm?.slug ?? '',
  })
  const [mediaId, setMediaId] = useState<string | null>(norm?.mediaId ?? null)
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
      number: form.number.trim(),
      year: Number(form.year),
      issuingEntity: form.issuingEntity.trim(),
      epigraph: form.epigraph.trim(),
      validityStatus: form.validityStatus,
      publicationDate: form.publicationDate,
      slug: form.slug.trim(),
      ...(form.summary.trim().length === 0 ? {} : { summary: form.summary.trim() }),
      ...(form.officialUrl.trim().length === 0 ? {} : { officialUrl: form.officialUrl.trim() }),
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (file === null && mediaId === null && form.officialUrl.trim().length === 0) {
      setErrors({ officialUrl: 'Agrega un enlace oficial o un archivo descargable.' })
      return
    }

    const schema = norm === undefined ? createNormSchema : updateNormSchema
    const parsed = schema.safeParse({
      ...basePayload(),
      ...(norm === undefined
        ? mediaId === null
          ? {}
          : { mediaId }
        : { mediaId }),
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
      let nextMediaId = mediaId
      if (file !== null) {
        const formData = new FormData()
        formData.set('file', file)
        const uploaded = await adminMutate((api, headers) =>
          api.postForm('/admin/media', formData, mediaUploadResponseSchema, { headers }),
        )
        nextMediaId = uploaded.data.id
      }

      const payload = {
        ...basePayload(),
        ...(norm === undefined
          ? nextMediaId === null
            ? {}
            : { mediaId: nextMediaId }
          : { mediaId: nextMediaId }),
      }

      if (norm === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/norms', payload, normResponseSchema, { headers }),
        )
        toast({ title: 'Norma creada', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/norms/${norm.id}`, payload, normResponseSchema, { headers }),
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
          onChange={(event) => update('type', event.target.value as NormType)}
          error={errors.type}
        >
          {NORM_TYPES.map((value) => (
            <option key={value} value={value}>
              {TYPE_LABELS[value]}
            </option>
          ))}
        </Select>
        <TextField
          name="number"
          label="Número"
          required
          value={form.number}
          onChange={(event) => update('number', event.target.value)}
          error={errors.number}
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
        <TextField
          name="issuingEntity"
          label="Entidad emisora"
          required
          value={form.issuingEntity}
          onChange={(event) => update('issuingEntity', event.target.value)}
          error={errors.issuingEntity}
        />
        <Select
          name="validityStatus"
          label="Estado de vigencia"
          required
          value={form.validityStatus}
          onChange={(event) => update('validityStatus', event.target.value as NormValidityStatus)}
          error={errors.validityStatus}
        >
          {NORM_VALIDITY_STATUSES.map((value) => (
            <option key={value} value={value}>
              {VALIDITY_LABELS[value]}
            </option>
          ))}
        </Select>
      </div>

      <TextField
        name="epigraph"
        label="Título / epígrafe"
        required
        value={form.epigraph}
        onChange={(event) => update('epigraph', event.target.value)}
        error={errors.epigraph}
      />
      <Textarea
        name="summary"
        label="Resumen"
        value={form.summary}
        onChange={(event) => update('summary', event.target.value)}
        error={errors.summary}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <TextField
            name="slug"
            label="Slug"
            description="Minúsculas, números y guiones."
            required
            value={form.slug}
            onChange={(event) => update('slug', event.target.value)}
            error={errors.slug}
          />
          <Button variant="secondary" onClick={() => update('slug', slugify(form.epigraph))}>
            Generar desde el título
          </Button>
        </div>
        <TextField
          name="officialUrl"
          type="url"
          label="URL oficial"
          description="Enlace a la norma publicada. También puedes adjuntar un archivo."
          value={form.officialUrl}
          onChange={(event) => update('officialUrl', event.target.value)}
          error={errors.officialUrl}
        />
      </div>

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Archivo descargable
        </legend>
        <p className="font-body text-body text-muted">
          {mediaId === null
            ? 'Sin archivo asociado.'
            : 'Archivo asociado a la norma. Puedes reemplazarlo o quitarlo.'}
        </p>
        <FileField
          name="file"
          label="Archivo de la norma"
          accept={ACCEPT}
          description="PDF, DOCX o XLSX. Máximo 20 MB."
          error={errors.file}
          onSelect={setFile}
          disabled={loading}
        />
        {mediaId === null || file !== null ? null : (
          <Button variant="tertiary" onClick={() => setMediaId(null)} disabled={loading}>
            Quitar archivo
          </Button>
        )}
      </fieldset>

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {norm === undefined ? 'Crear norma' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
