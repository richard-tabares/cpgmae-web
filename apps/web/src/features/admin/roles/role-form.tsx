'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  createRoleSchema,
  roleResponseSchema,
  updateRoleSchema,
  type Role,
} from '@cpgmae/contracts/rbac'
import { Alert, Button, Textarea, TextField, useToast } from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { slugify } from '@/features/admin/slug'
import { toUserMessage } from '@/lib/api/errors'

export function RoleForm({ role }: { role?: Role }) {
  const router = useRouter()
  const { toast } = useToast()
  const [slug, setSlug] = useState(role?.slug ?? '')
  const [name, setName] = useState(role?.name ?? '')
  const [description, setDescription] = useState(role?.description ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const trimmedDescription = description.trim()
    const parsed =
      role === undefined
        ? createRoleSchema.safeParse({
            slug: slug.trim(),
            name: name.trim(),
            ...(trimmedDescription.length === 0 ? {} : { description: trimmedDescription }),
          })
        : updateRoleSchema.safeParse({
            name: name.trim(),
            description: trimmedDescription.length === 0 ? null : trimmedDescription,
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
      if (role === undefined) {
        const created = await adminMutate((api, headers) =>
          api.post('/admin/roles', parsed.data, roleResponseSchema, { headers }),
        )
        toast({ title: 'Rol creado', variant: 'success' })
        router.push(`/gestion/roles/${created.data.id}`)
        router.refresh()
        return
      }

      await adminMutate((api, headers) =>
        api.patch(`/admin/roles/${role.id}`, parsed.data, roleResponseSchema, { headers }),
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
        {role === undefined ? (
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
        ) : (
          <p className="flex items-end pb-2 font-body text-body text-muted">Slug: {role.slug}</p>
        )}
      </div>
      <Textarea
        name="description"
        label="Descripción"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        error={errors.description}
      />
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        {role === undefined ? 'Crear rol' : 'Guardar cambios'}
      </Button>
    </form>
  )
}
