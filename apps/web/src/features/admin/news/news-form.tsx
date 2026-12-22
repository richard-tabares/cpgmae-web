'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createNewsSchema,
  newsResponseSchema,
  updateNewsSchema,
  type News,
  type NewsCategory,
  type NewsTag,
} from '@cpgmae/contracts/content'
import { Alert, Button, Checkbox, CheckboxGroup, TextField, useToast } from '@/components/ui'
import { ContentDocumentsField } from '@/components/admin/content-documents-field'
import { NewsImagesField, type NewsImageSelection } from '@/components/admin/news-images-field'
import { HtmlEditor } from '@/components/admin/html-editor'
import { MediaPicker } from '@/components/admin/media-picker'
import { SlugField } from '@/components/admin/slug-field'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/contenido/noticias'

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
    const field = key.startsWith('documents')
      ? 'documents'
      : key.startsWith('images')
        ? 'images'
        : key
    if (next[field] === undefined) next[field] = message
  }
  return next
}

export function NewsForm({
  news,
  categories,
  tags,
}: {
  news?: News
  categories: NewsCategory[]
  tags: NewsTag[]
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    title: news?.title ?? '',
    slug: news?.slug ?? '',
    excerpt: news?.excerpt ?? '',
    bodyHtml: news?.bodyHtml ?? '',
    images: (news?.images ?? []).map((image): NewsImageSelection => ({
      mediaId: image.mediaId,
      originalName: image.originalName,
      altText: image.altText,
      caption: image.caption,
    })),
    documents: news?.documents ?? [],
    author: news?.author ?? '',
    source: news?.source ?? '',
    isFeatured: news?.isFeatured ?? false,
    coverMediaId: news?.coverMediaId ?? null,
    publishedAt: toLocalInput(news?.publishedAt),
    categoryIds: news?.categories.map((category) => category.id) ?? [],
    tagIds: news?.tags.map((tag) => tag.id) ?? [],
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function toggleCategory(id: string) {
    setForm((current) => ({
      ...current,
      categoryIds: current.categoryIds.includes(id)
        ? current.categoryIds.filter((item) => item !== id)
        : [...current.categoryIds, id],
    }))
  }

  function toggleTag(id: string) {
    setForm((current) => ({
      ...current,
      tagIds: current.tagIds.includes(id)
        ? current.tagIds.filter((item) => item !== id)
        : [...current.tagIds, id],
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    if (form.categoryIds.length === 0) {
      setErrors({ categoryIds: 'Selecciona al menos una categoría.' })
      return
    }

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
      bodyHtml: form.bodyHtml,
      isFeatured: form.isFeatured,
      categoryIds: form.categoryIds,
      tagIds: form.tagIds,
      images: form.images.map((image) => ({ mediaId: image.mediaId })),
      documents: form.documents.map((document) => ({
        mediaId: document.mediaId,
        title: document.title,
      })),
    }

    const payload =
      news === undefined
        ? {
            ...common,
            excerpt: form.excerpt.trim().length === 0 ? undefined : form.excerpt.trim(),
            author: form.author.trim().length === 0 ? undefined : form.author.trim(),
            source: form.source.trim().length === 0 ? undefined : form.source.trim(),
            ...(form.coverMediaId === null ? {} : { coverMediaId: form.coverMediaId }),
            ...(parsedDate === null ? {} : { publishedAt: parsedDate }),
          }
        : {
            ...common,
            excerpt: form.excerpt.trim().length === 0 ? null : form.excerpt.trim(),
            author: form.author.trim().length === 0 ? null : form.author.trim(),
            source: form.source.trim().length === 0 ? null : form.source.trim(),
            coverMediaId: form.coverMediaId,
            ...(parsedDate === null ? {} : { publishedAt: parsedDate }),
          }

    const schema = news === undefined ? createNewsSchema : updateNewsSchema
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
      if (news === undefined) {
        await adminMutate((api, headers) =>
          api.post('/admin/news', parsed.data, newsResponseSchema, { headers }),
        )
        toast({ title: 'Noticia creada', variant: 'success' })
        router.push(LIST_PATH)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/news/${news.id}`, parsed.data, newsResponseSchema, { headers }),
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
        <SlugField
          value={form.slug}
          source={form.title}
          onChange={(value) => update('slug', value)}
          error={errors.slug}
        />
        <TextField
          name="author"
          label="Autor"
          value={form.author}
          onChange={(event) => update('author', event.target.value)}
          error={errors.author}
        />
        <TextField
          name="source"
          label="Fuente"
          value={form.source}
          onChange={(event) => update('source', event.target.value)}
          error={errors.source}
        />
        <TextField
          name="publishedAt"
          type="datetime-local"
          label="Fecha de publicación"
          description="Vacío = publicar ahora. Una fecha futura la programa."
          value={form.publishedAt}
          onChange={(event) => update('publishedAt', event.target.value)}
          error={errors.publishedAt}
        />
        <div className="flex items-center">
          <Checkbox
            name="isFeatured"
            label="Destacar en la portada"
            checked={form.isFeatured}
            onChange={(event) => update('isFeatured', event.target.checked)}
          />
        </div>
      </div>

      <TextField
        name="excerpt"
        label="Resumen"
        description="Máximo 500 caracteres."
        value={form.excerpt}
        onChange={(event) => update('excerpt', event.target.value)}
        error={errors.excerpt}
      />

      <MediaPicker value={form.coverMediaId} onChange={(value) => update('coverMediaId', value)} />

      <div className="grid gap-6 md:grid-cols-2">
        <CheckboxGroup legend="Categorías" required error={errors.categoryIds}>
          {categories.length === 0 ? (
            <p className="font-body text-body text-muted">
              No hay categorías. Crea una en “Categorías y etiquetas”.
            </p>
          ) : (
            categories.map((category) => (
              <Checkbox
                key={category.id}
                name="categoryIds"
                label={category.name}
                checked={form.categoryIds.includes(category.id)}
                onChange={() => toggleCategory(category.id)}
              />
            ))
          )}
        </CheckboxGroup>
        <CheckboxGroup legend="Etiquetas">
          {tags.length === 0 ? (
            <p className="font-body text-body text-muted">No hay etiquetas disponibles.</p>
          ) : (
            tags.map((tag) => (
              <Checkbox
                key={tag.id}
                name="tagIds"
                label={tag.name}
                checked={form.tagIds.includes(tag.id)}
                onChange={() => toggleTag(tag.id)}
              />
            ))
          )}
        </CheckboxGroup>
      </div>

      <HtmlEditor
        value={form.bodyHtml}
        onChange={(value) => update('bodyHtml', value)}
        error={errors.bodyHtml}
        required
      />

      <NewsImagesField
        value={form.images}
        onChange={(value) => update('images', value)}
        error={errors.images}
        disabled={loading}
      />

      <ContentDocumentsField
        value={form.documents}
        onChange={(value) => update('documents', value)}
        error={errors.documents}
        disabled={loading}
      />

      <div className="flex flex-wrap gap-3">
        <Button type="submit" isLoading={loading} loadingLabel="Guardando">
          {news === undefined ? 'Crear noticia' : 'Guardar cambios'}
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
