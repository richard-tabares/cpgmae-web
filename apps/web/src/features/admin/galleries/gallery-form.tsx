'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createGallerySchema,
  galleryResponseSchema,
  updateGallerySchema,
  type Gallery,
} from '@cpgmae/contracts/content'
import { Alert, Button, Textarea, TextField, useToast } from '@/components/ui'
import { MediaPicker } from '@/components/admin/media-picker'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

export function GalleryForm({ gallery }: { gallery?: Gallery }) {
  const router = useRouter()
  const { toast } = useToast()
  const [title, setTitle] = useState(gallery?.title ?? '')
  const [slug, setSlug] = useState(gallery?.slug ?? '')
  const [description, setDescription] = useState(gallery?.description ?? '')
  const [coverMediaId, setCoverMediaId] = useState<string | null>(gallery?.coverMediaId ?? null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const payload =
      gallery === undefined
        ? {
            title: title.trim(),
            slug: slug.trim(),
            ...(description.trim().length === 0 ? {} : { description: description.trim() }),
            ...(coverMediaId === null ? {} : { coverMediaId }),
          }
        : {
            title: title.trim(),
            slug: slug.trim(),
            description: description.trim().length === 0 ? null : description.trim(),
            coverMediaId,
          }
    const schema = gallery === undefined ? createGallerySchema : updateGallerySchema
    const parsed = schema.safeParse(payload)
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
      if (gallery === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/galleries', parsed.data, galleryResponseSchema, { headers }),
        )
        toast({ title: 'Galería creada', variant: 'success' })
        router.push(`/gestion/contenido/galerias/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/galleries/${gallery.id}`, parsed.data, galleryResponseSchema, {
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
          name="title"
          label="Título"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={errors.title}
        />
        <div className="flex flex-col gap-2">
          <TextField
            name="slug"
            label="Slug"
            description="Minúsculas, números y guiones."
            required
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            error={errors.slug}
          />
          <Button variant="secondary" onClick={() => setSlug(slugify(title))}>
            Generar desde el título
          </Button>
        </div>
      </div>
      <Textarea
        name="description"
        label="Descripción"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={errors.description}
      />
      <MediaPicker
        value={coverMediaId}
        onChange={setCoverMediaId}
        label="Imagen de portada (opcional)"
      />
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {gallery === undefined ? 'Crear galería' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
