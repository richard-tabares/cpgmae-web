'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  PAGE_SECTIONS,
  createPageSchema,
  pageResponseSchema,
  updatePageSchema,
  type Page,
  type PageSection,
} from '@cpgmae/contracts/content'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { ContentDocumentsField } from '@/components/admin/content-documents-field'
import { HtmlEditor } from '@/components/admin/html-editor'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const SECTION_LABELS: Record<PageSection, string> = {
  institucional: 'Institucional',
  transparencia: 'Transparencia',
  atencion: 'Atención y servicios',
  participa: 'Participa',
  planes: 'Planes y proyectos',
  'datos-abiertos': 'Datos abiertos',
  politicas: 'Políticas',
  otra: 'Otra',
}

const LIST_PATH = '/gestion/contenido/paginas'

function toLocalInput(iso: string | undefined): string {
  if (iso === undefined) return ''
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function parseDate(value: string): string | null {
  if (value.trim().length === 0) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

type Errors = Record<string, string>

function normalizeFieldErrors(errors: Errors): Errors {
  const next: Errors = {}
  for (const [key, message] of Object.entries(errors)) {
    const field = key.startsWith('documents') ? 'documents' : key
    if (next[field] === undefined) next[field] = message
  }
  return next
}

export function PageForm({ page }: { page?: Page }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    title: page?.title ?? '',
    slug: page?.slug ?? '',
    section: page?.section ?? 'institucional',
    excerpt: page?.excerpt ?? '',
    bodyHtml: page?.bodyHtml ?? '',
    documents: page?.documents ?? [],
    metaTitle: page?.metaTitle ?? '',
    metaDescription: page?.metaDescription ?? '',
    publishedAt: toLocalInput(page?.publishedAt),
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
    const publishNow = submitter?.dataset.publishNow === 'true'
    const parsedDate = publishNow ? new Date().toISOString() : parseDate(form.publishedAt)

    if (!publishNow && form.publishedAt.trim().length > 0 && parsedDate === null) {
      setErrors({ publishedAt: 'La fecha de publicación no es válida.' })
      return
    }

    const common = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      section: form.section,
      bodyHtml: form.bodyHtml,
      documents: form.documents.map((document) => ({
        mediaId: document.mediaId,
        title: document.title,
      })),
    }

    const payload =
      page === undefined
        ? {
            ...common,
            excerpt: form.excerpt.trim().length === 0 ? undefined : form.excerpt.trim(),
            metaTitle: form.metaTitle.trim().length === 0 ? undefined : form.metaTitle.trim(),
            metaDescription:
              form.metaDescription.trim().length === 0 ? undefined : form.metaDescription.trim(),
            ...(parsedDate === null ? {} : { publishedAt: parsedDate }),
          }
        : {
            ...common,
            excerpt: form.excerpt.trim().length === 0 ? null : form.excerpt.trim(),
            metaTitle: form.metaTitle.trim().length === 0 ? null : form.metaTitle.trim(),
            metaDescription:
              form.metaDescription.trim().length === 0 ? null : form.metaDescription.trim(),
            ...(parsedDate === null ? {} : { publishedAt: parsedDate }),
          }

    const schema = page === undefined ? createPageSchema : updatePageSchema
    const parsed = schema.safeParse(payload)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setLoading(true)
      if (page === undefined) {
        await adminMutate((api, headers) =>
          api.post('/admin/pages', parsed.data, pageResponseSchema, { headers }),
        )
        toast({ title: 'Página creada', variant: 'success' })
        router.push(LIST_PATH)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/pages/${page.id}`, parsed.data, pageResponseSchema, { headers }),
      )
      toast({ title: 'Cambios guardados', variant: 'success' })
      router.refresh()
    } catch (error) {
      const fieldErrors = normalizeFieldErrors(getFieldErrors(error))
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors)
      } else {
        setFormError(getFormError(error) ?? toUserMessage(error))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-6">
      {formError === null ? null : <Alert variant="error" title={formError} />}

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
        <Select
          name="section"
          label="Sección"
          required
          value={form.section}
          onChange={(event) => update('section', event.target.value as PageSection)}
          error={errors.section}
        >
          {PAGE_SECTIONS.map((section) => (
            <option key={section} value={section}>
              {SECTION_LABELS[section]}
            </option>
          ))}
        </Select>
        <TextField
          name="publishedAt"
          type="datetime-local"
          label="Fecha de publicación"
          description="Vacío = publicar ahora. Una fecha futura la programa."
          value={form.publishedAt}
          onChange={(event) => update('publishedAt', event.target.value)}
          error={errors.publishedAt}
        />
      </div>

      <TextField
        name="excerpt"
        label="Resumen"
        description="Máximo 500 caracteres."
        value={form.excerpt}
        onChange={(event) => update('excerpt', event.target.value)}
        error={errors.excerpt}
      />

      <HtmlEditor
        value={form.bodyHtml}
        onChange={(value) => update('bodyHtml', value)}
        error={errors.bodyHtml}
        required
      />

      <ContentDocumentsField
        value={form.documents}
        onChange={(value) => update('documents', value)}
        error={errors.documents}
        disabled={loading}
      />

      <fieldset className="flex flex-col gap-4 rounded-md border border-border p-4">
        <legend className="px-2 font-body text-body font-semibold text-foreground">
          Metadatos para buscadores
        </legend>
        <TextField
          name="metaTitle"
          label="Título para buscadores"
          value={form.metaTitle}
          onChange={(event) => update('metaTitle', event.target.value)}
          error={errors.metaTitle}
        />
        <TextField
          name="metaDescription"
          label="Descripción para buscadores"
          value={form.metaDescription}
          onChange={(event) => update('metaDescription', event.target.value)}
          error={errors.metaDescription}
        />
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <Button type="submit" isLoading={loading} loadingLabel="Guardando">
          {page === undefined ? 'Crear página' : 'Guardar cambios'}
        </Button>
        <Button
          type="submit"
          variant="secondary"
          data-publish-now="true"
          isLoading={loading}
          loadingLabel="Publicando"
        >
          Publicar ahora
        </Button>
      </div>
    </form>
  )
}
