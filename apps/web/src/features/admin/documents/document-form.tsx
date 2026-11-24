'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createDocumentSchema,
  documentCreateResponseSchema,
  documentResponseSchema,
  updateDocumentSchema,
  type Document,
} from '@cpgmae/contracts/content'
import { mediaUploadResponseSchema } from '@cpgmae/contracts/media'
import {
  Alert,
  Button,
  Checkbox,
  CheckboxGroup,
  Textarea,
  TextField,
  useToast,
} from '@/components/ui'
import { FileField } from '@/components/admin/file-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/contenido/documentos'
const ACCEPT = '.pdf,.docx,.xlsx'
const DUMMY_MEDIA_ID = '00000000-0000-4000-8000-000000000000'

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function DocumentForm({
  document,
  sections,
}: {
  document?: Document
  sections: Array<{ code: string; name: string }>
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    title: document?.title ?? '',
    slug: document?.slug ?? '',
    description: document?.description ?? '',
    documentType: document?.documentType ?? '',
    publicationDate: document?.publicationDate ?? today(),
    source: document?.source ?? '',
    author: document?.author ?? '',
    accessibilityChecked: document?.accessibilityChecked ?? false,
    accessibilityNotes: document?.accessibilityNotes ?? '',
    sectionCodes: document?.transparencySectionCodes ?? [],
  })
  const [file, setFile] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function toggleSection(code: string) {
    setForm((current) => ({
      ...current,
      sectionCodes: current.sectionCodes.includes(code)
        ? current.sectionCodes.filter((item) => item !== code)
        : [...current.sectionCodes, code],
    }))
  }

  function basePayload() {
    return {
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      documentType: form.documentType.trim(),
      publicationDate: form.publicationDate,
      accessibilityChecked: form.accessibilityChecked,
      ...(form.source.trim().length === 0 ? {} : { source: form.source.trim() }),
      ...(form.author.trim().length === 0 ? {} : { author: form.author.trim() }),
      ...(form.accessibilityNotes.trim().length === 0
        ? {}
        : { accessibilityNotes: form.accessibilityNotes.trim() }),
      transparencySectionCodes: form.sectionCodes,
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (!form.accessibilityChecked) {
      setErrors({ accessibilityChecked: 'Debes confirmar la revisión de accesibilidad.' })
      return
    }
    if (form.sectionCodes.length === 0) {
      setErrors({ transparencySectionCodes: 'Selecciona al menos una sección.' })
      return
    }

    if (document === undefined) {
      if (file === null) {
        setErrors({ file: 'Selecciona el archivo del documento.' })
        return
      }

      const parsed = createDocumentSchema.safeParse({
        ...basePayload(),
        mediaId: DUMMY_MEDIA_ID,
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
        const formData = new FormData()
        formData.set('file', file)
        const uploaded = await adminMutate((api, headers) =>
          api.postForm('/admin/media', formData, mediaUploadResponseSchema, { headers }),
        )

        const finalPayload = { ...basePayload(), mediaId: uploaded.data.id }
        await adminMutate((api, headers) =>
          api.post('/admin/documents', finalPayload, documentCreateResponseSchema, { headers }),
        )

        toast({ title: 'Documento creado', variant: 'success' })
        router.push(LIST_PATH)
        router.refresh()
      } catch (error) {
        const fieldErrors = getFieldErrors(error)
        if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
        else setFormError(getFormError(error) ?? toUserMessage(error))
      } finally {
        setLoading(false)
      }
      return
    }

    const payload = {
      ...basePayload(),
      source: form.source.trim().length === 0 ? null : form.source.trim(),
      author: form.author.trim().length === 0 ? null : form.author.trim(),
      accessibilityNotes:
        form.accessibilityNotes.trim().length === 0 ? null : form.accessibilityNotes.trim(),
    }
    const parsed = updateDocumentSchema.safeParse(payload)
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
        api.patch(`/admin/documents/${document.id}`, parsed.data, documentResponseSchema, {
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
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-6">
      {formError === null ? null : <Alert variant="error" title={formError} />}

      {document === undefined ? (
        <FileField
          name="file"
          label="Archivo del documento"
          accept={ACCEPT}
          description="PDF, DOCX o XLSX. Máximo 20 MB."
          required
          error={errors.file}
          onSelect={setFile}
          disabled={loading}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="title"
          label="Título"
          required
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          error={errors.title}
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
          <Button variant="secondary" onClick={() => update('slug', slugify(form.title))}>
            Generar desde el título
          </Button>
        </div>
        <TextField
          name="documentType"
          label="Tipo de documento"
          description="Ej.: informe, acuerdo, resolución."
          required
          value={form.documentType}
          onChange={(event) => update('documentType', event.target.value)}
          error={errors.documentType}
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
          name="source"
          label="Fuente"
          value={form.source}
          onChange={(event) => update('source', event.target.value)}
          error={errors.source}
        />
        <TextField
          name="author"
          label="Autor"
          value={form.author}
          onChange={(event) => update('author', event.target.value)}
          error={errors.author}
        />
      </div>

      <Textarea
        name="description"
        label="Descripción"
        required
        value={form.description}
        onChange={(event) => update('description', event.target.value)}
        error={errors.description}
      />

      <fieldset className="flex flex-col gap-3 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Accesibilidad
        </legend>
        <Checkbox
          name="accessibilityChecked"
          label="Revisé la accesibilidad del documento"
          description="Obligatorio para publicar documentos accesibles."
          checked={form.accessibilityChecked}
          onChange={(event) => update('accessibilityChecked', event.target.checked)}
          error={errors.accessibilityChecked}
        />
        <TextField
          name="accessibilityNotes"
          label="Notas de accesibilidad"
          value={form.accessibilityNotes}
          onChange={(event) => update('accessibilityNotes', event.target.value)}
          error={errors.accessibilityNotes}
        />
      </fieldset>

      <CheckboxGroup
        legend="Secciones de Transparencia"
        description="El documento aparecerá en las secciones seleccionadas."
        required
        error={errors.transparencySectionCodes}
      >
        {sections.length === 0 ? (
          <p className="font-body text-body text-muted">
            No hay secciones disponibles. Verifica tus permisos de Transparencia.
          </p>
        ) : (
          sections.map((section) => (
            <Checkbox
              key={section.code}
              name="transparencySectionCodes"
              label={`${section.code} · ${section.name}`}
              checked={form.sectionCodes.includes(section.code)}
              onChange={() => toggleSection(section.code)}
            />
          ))
        )}
      </CheckboxGroup>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" isLoading={loading} loadingLabel="Guardando">
          {document === undefined ? 'Crear documento' : 'Guardar cambios'}
        </Button>
      </div>
    </form>
  )
}
