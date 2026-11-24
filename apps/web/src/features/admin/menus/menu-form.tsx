'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  MENU_LOCATIONS,
  createMenuSchema,
  menuResponseSchema,
  updateMenuSchema,
  type Menu,
  type MenuLocation,
} from '@cpgmae/contracts/content'
import { Alert, Button, Select, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

const LOCATION_LABELS: Record<MenuLocation, string> = {
  header: 'Encabezado',
  footer: 'Pie de página',
  sidebar: 'Lateral',
  other: 'Otro',
}

export function MenuForm({ menu }: { menu?: Menu }) {
  const router = useRouter()
  const { toast } = useToast()
  const [name, setName] = useState(menu?.name ?? '')
  const [slug, setSlug] = useState(menu?.slug ?? '')
  const [location, setLocation] = useState<MenuLocation>(menu?.location ?? 'header')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const payload = { name: name.trim(), slug: slug.trim(), location }
    const schema = menu === undefined ? createMenuSchema : updateMenuSchema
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
      if (menu === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/menus', parsed.data, menuResponseSchema, { headers }),
        )
        toast({ title: 'Menú creado', variant: 'success' })
        router.push(`/gestion/configuracion/menus/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/menus/${menu.id}`, parsed.data, menuResponseSchema, { headers }),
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
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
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
          <Button variant="secondary" onClick={() => setSlug(slugify(name))}>
            Generar desde el nombre
          </Button>
        </div>
        <Select
          name="location"
          label="Ubicación"
          required
          value={location}
          onChange={(event) => setLocation(event.target.value as MenuLocation)}
          error={errors.location}
        >
          {MENU_LOCATIONS.map((value) => (
            <option key={value} value={value}>
              {LOCATION_LABELS[value]}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {menu === undefined ? 'Crear menú' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
