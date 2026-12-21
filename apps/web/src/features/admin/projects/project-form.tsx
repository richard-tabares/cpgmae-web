'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  PROJECT_STATUSES,
  createProjectSchema,
  projectResponseSchema,
  updateProjectSchema,
  type Project,
  type ProjectStatus,
} from '@cpgmae/contracts/mission'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { HtmlEditor } from '@/components/admin/html-editor'
import { SlugField } from '@/components/admin/slug-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { uploadAdminMedia } from '@/features/admin/upload-media'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/planeacion/proyectos'
const ACCEPT = '.pdf,.docx,.xlsx'

const STATUS_LABELS: Record<ProjectStatus, string> = {
  formulacion: 'Formulación',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  suspendido: 'Suspendido',
  otro: 'Otro',
}

export function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    name: project?.name ?? '',
    descriptionHtml: project?.descriptionHtml ?? '',
    status: project?.status ?? 'formulacion',
    year: String(project?.year ?? new Date().getFullYear()),
    startDate: project?.startDate ?? '',
    endDate: project?.endDate ?? '',
    budget: project?.budget ?? '',
    slug: project?.slug ?? '',
  })
  const [mediaId, setMediaId] = useState<string | null>(project?.mediaId ?? null)
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function basePayload() {
    return {
      name: form.name.trim(),
      status: form.status,
      year: Number(form.year),
      slug: form.slug.trim(),
      ...(form.descriptionHtml.trim().length === 0
        ? {}
        : { descriptionHtml: form.descriptionHtml }),
      ...(form.startDate.length === 0 ? {} : { startDate: form.startDate }),
      ...(form.endDate.length === 0 ? {} : { endDate: form.endDate }),
      ...(form.budget.trim().length === 0 ? {} : { budget: form.budget.trim() }),
    }
  }

  function editPayload() {
    return {
      ...basePayload(),
      descriptionHtml: form.descriptionHtml.trim().length === 0 ? null : form.descriptionHtml,
      startDate: form.startDate.length === 0 ? null : form.startDate,
      endDate: form.endDate.length === 0 ? null : form.endDate,
      budget: form.budget.trim().length === 0 ? null : form.budget.trim(),
      mediaId,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (form.startDate.length > 0 && form.endDate.length > 0 && form.endDate < form.startDate) {
      setErrors({ endDate: 'La fecha fin no puede ser anterior al inicio.' })
      return
    }
    const parsed =
      project === undefined
        ? createProjectSchema.safeParse(basePayload())
        : updateProjectSchema.safeParse(editPayload())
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
      setErrors({ file: 'Adjunta el documento del proyecto.' })
      return
    }

    try {
      setLoading(true)
      let nextMediaId = mediaId
      if (file !== null) nextMediaId = await uploadAdminMedia(file)

      if (project === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post(
            '/admin/projects',
            { ...basePayload(), mediaId: nextMediaId ?? undefined },
            projectResponseSchema,
            { headers },
          ),
        )
        toast({ title: 'Proyecto creado', variant: 'success' })
        router.push(`${LIST_PATH}/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(
          `/admin/projects/${project.id}`,
          { ...editPayload(), mediaId: nextMediaId },
          projectResponseSchema,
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
          name="name"
          label="Nombre"
          required
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
        />
        <Select
          name="status"
          label="Estado"
          required
          value={form.status}
          onChange={(event) => update('status', event.target.value as ProjectStatus)}
          error={errors.status}
        >
          {PROJECT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value]}
            </option>
          ))}
        </Select>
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
          name="startDate"
          type="date"
          label="Fecha de inicio"
          value={form.startDate}
          onChange={(event) => update('startDate', event.target.value)}
          error={errors.startDate}
        />
        <TextField
          name="endDate"
          type="date"
          label="Fecha de fin"
          value={form.endDate}
          onChange={(event) => update('endDate', event.target.value)}
          error={errors.endDate}
        />
        <TextField
          name="budget"
          label="Presupuesto"
          description="Solo números y hasta dos decimales. Ej.: 1250000.00"
          value={form.budget}
          onChange={(event) => update('budget', event.target.value)}
          error={errors.budget}
        />
        <SlugField
          value={form.slug}
          source={form.name}
          onChange={(value) => update('slug', value)}
          error={errors.slug}
        />
      </div>

      <HtmlEditor
        value={form.descriptionHtml}
        onChange={(value) => update('descriptionHtml', value)}
        label="Descripción"
        error={errors.descriptionHtml}
      />

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Documento del proyecto
        </legend>
        <p className="font-body text-body text-muted">
          {mediaId === null
            ? 'Sin documento asociado.'
            : 'Documento asociado. Puedes reemplazarlo o quitarlo.'}
        </p>
        <FileField
          name="file"
          label="Archivo del proyecto"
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
        {project === undefined ? 'Crear proyecto' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
