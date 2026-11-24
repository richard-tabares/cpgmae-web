'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createEventSchema,
  eventResponseSchema,
  updateEventSchema,
  type Event,
} from '@cpgmae/contracts/content'
import { Alert, Button, Checkbox, TextField, useToast } from '@/components/ui'
import { HtmlEditor } from '@/components/admin/html-editor'
import { MediaPicker } from '@/components/admin/media-picker'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LIST_PATH = '/gestion/contenido/eventos'

function toLocalInput(iso: string | null | undefined): string {
  if (iso === null || iso === undefined || iso.length === 0) return ''
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toIso(value: string): string | null {
  if (value.trim().length === 0) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function EventForm({ event }: { event?: Event }) {
  const router = useRouter()
  const { toast } = useToast()
  const [form, setForm] = useState({
    title: event?.title ?? '',
    slug: event?.slug ?? '',
    descriptionHtml: event?.descriptionHtml ?? '',
    startAt: toLocalInput(event?.startAt),
    endAt: toLocalInput(event?.endAt),
    allDay: event?.allDay ?? false,
    location: event?.location ?? '',
    virtualUrl: event?.virtualUrl ?? '',
    coverMediaId: event?.coverMediaId ?? null,
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault()
    setErrors({})
    setFormError(null)

    const startAt = toIso(form.startAt)
    const endAt = toIso(form.endAt)
    if (startAt === null) {
      setErrors({ startAt: 'La fecha de inicio es obligatoria y debe ser válida.' })
      return
    }
    if (form.endAt.trim().length > 0 && endAt === null) {
      setErrors({ endAt: 'La fecha de fin no es válida.' })
      return
    }
    if (endAt !== null && new Date(endAt).getTime() < new Date(startAt).getTime()) {
      setErrors({ endAt: 'La fecha de fin no puede ser anterior al inicio.' })
      return
    }

    const base = {
      title: form.title.trim(),
      slug: form.slug.trim(),
      startAt,
      allDay: form.allDay,
    }

    const payload =
      event === undefined
        ? {
            ...base,
            ...(form.descriptionHtml.trim().length === 0
              ? {}
              : { descriptionHtml: form.descriptionHtml }),
            ...(endAt === null ? {} : { endAt }),
            ...(form.location.trim().length === 0 ? {} : { location: form.location.trim() }),
            ...(form.virtualUrl.trim().length === 0
              ? {}
              : { virtualUrl: form.virtualUrl.trim() }),
            ...(form.coverMediaId === null ? {} : { coverMediaId: form.coverMediaId }),
          }
        : {
            ...base,
            descriptionHtml:
              form.descriptionHtml.trim().length === 0 ? null : form.descriptionHtml,
            endAt,
            location: form.location.trim().length === 0 ? null : form.location.trim(),
            virtualUrl: form.virtualUrl.trim().length === 0 ? null : form.virtualUrl.trim(),
            coverMediaId: form.coverMediaId,
          }

    const schema = event === undefined ? createEventSchema : updateEventSchema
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
      if (event === undefined) {
        await adminMutate((api, headers) =>
          api.post('/admin/events', parsed.data, eventResponseSchema, { headers }),
        )
        toast({ title: 'Evento creado', variant: 'success' })
        router.push(LIST_PATH)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/events/${event.id}`, parsed.data, eventResponseSchema, { headers }),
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
      onSubmit={(event_) => void handleSubmit(event_)}
      noValidate
      className="flex flex-col gap-6"
    >
      {formError === null ? null : <Alert variant="error" title={formError} />}
      <div className="grid gap-4 md:grid-cols-2">
        <TextField
          name="title"
          label="Título"
          required
          value={form.title}
          onChange={(event_) => update('title', event_.target.value)}
          error={errors.title}
        />
        <div className="flex flex-col gap-2">
          <TextField
            name="slug"
            label="Slug"
            description="Minúsculas, números y guiones."
            required
            value={form.slug}
            onChange={(event_) => update('slug', event_.target.value)}
            error={errors.slug}
          />
          <Button variant="secondary" onClick={() => update('slug', slugify(form.title))}>
            Generar desde el título
          </Button>
        </div>
        <TextField
          name="startAt"
          type="datetime-local"
          label="Fecha de inicio"
          required
          value={form.startAt}
          onChange={(event_) => update('startAt', event_.target.value)}
          error={errors.startAt}
        />
        <TextField
          name="endAt"
          type="datetime-local"
          label="Fecha de fin"
          value={form.endAt}
          onChange={(event_) => update('endAt', event_.target.value)}
          error={errors.endAt}
        />
        <TextField
          name="location"
          label="Lugar"
          value={form.location}
          onChange={(event_) => update('location', event_.target.value)}
          error={errors.location}
        />
        <TextField
          name="virtualUrl"
          type="url"
          label="Enlace virtual"
          description="URL HTTP/HTTPS para eventos virtuales."
          value={form.virtualUrl}
          onChange={(event_) => update('virtualUrl', event_.target.value)}
          error={errors.virtualUrl}
        />
        <div className="flex items-center">
          <Checkbox
            name="allDay"
            label="Todo el día"
            checked={form.allDay}
            onChange={(event_) => update('allDay', event_.target.checked)}
          />
        </div>
      </div>

      <MediaPicker
        value={form.coverMediaId}
        onChange={(value) => update('coverMediaId', value)}
        label="Imagen del evento (opcional)"
      />

      <HtmlEditor
        value={form.descriptionHtml}
        onChange={(value) => update('descriptionHtml', value)}
        label="Descripción"
        error={errors.descriptionHtml}
      />

      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {event === undefined ? 'Crear evento' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
