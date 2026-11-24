'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createDatasetSchema,
  datasetResponseSchema,
  updateDatasetSchema,
  type Dataset,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Textarea, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/datasets'

function parseFormats(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
}

export function DatasetForm({ dataset }: { dataset?: Dataset }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    name: dataset?.name ?? '',
    description: dataset?.description ?? '',
    formats: dataset?.formats.join(', ') ?? '',
    license: dataset?.license ?? '',
    datosGovUrl: dataset?.datosGovUrl ?? '',
    publicationDate: dataset?.publicationDate ?? '',
    slug: dataset?.slug ?? '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function basePayload() {
    return {
      name: form.name.trim(),
      slug: form.slug.trim(),
      license: form.license.trim(),
      formats: parseFormats(form.formats),
      ...(form.description.trim().length === 0 ? {} : { description: form.description.trim() }),
      ...(form.datosGovUrl.trim().length === 0 ? {} : { datosGovUrl: form.datosGovUrl.trim() }),
      ...(form.publicationDate.length === 0 ? {} : { publicationDate: form.publicationDate }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      description: form.description.trim().length === 0 ? null : form.description.trim(),
      datosGovUrl: form.datosGovUrl.trim().length === 0 ? null : form.datosGovUrl.trim(),
      publicationDate: form.publicationDate.length === 0 ? null : form.publicationDate,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (parseFormats(form.formats).length === 0) {
      setErrors({ formats: 'Agrega al menos un formato.' })
      return
    }
    if (form.publicationDate.length === 0) {
      setErrors({ publicationDate: 'Indica la fecha de publicación del dataset.' })
      return
    }

    const parsed =
      dataset === undefined
        ? createDatasetSchema.safeParse(basePayload())
        : updateDatasetSchema.safeParse(editPayload())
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
      if (dataset === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/datasets', parsed.data, datasetResponseSchema, { headers }),
        )
        toast({ title: 'Dataset creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/datasets/${dataset.id}`, parsed.data, datasetResponseSchema, {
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

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="name"
          label="Nombre"
          required
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
        />
        <TextField
          name="license"
          label="Licencia"
          required
          value={form.license}
          onChange={(event) => update('license', event.target.value)}
          error={errors.license}
        />
        <TextField
          name="formats"
          label="Formatos"
          description="Sepáralos con comas. Ej.: CSV, JSON, XLSX"
          required
          value={form.formats}
          onChange={(event) => update('formats', event.target.value)}
          error={errors.formats}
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
          name="datosGovUrl"
          type="url"
          label="URL en datos.gov.co"
          value={form.datosGovUrl}
          onChange={(event) => update('datosGovUrl', event.target.value)}
          error={errors.datosGovUrl}
        />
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
          <Button variant="secondary" onClick={() => update('slug', slugify(form.name))}>
            Generar desde el nombre
          </Button>
        </div>
      </div>

      <Textarea
        name="description"
        label="Descripción"
        value={form.description}
        onChange={(event) => update('description', event.target.value)}
        error={errors.description}
      />

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {dataset === undefined ? 'Crear dataset' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
