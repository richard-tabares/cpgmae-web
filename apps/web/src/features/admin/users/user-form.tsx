'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { createUserResponseSchema, createUserSchema } from '@cpgmae/contracts/users'
import type { Role } from '@cpgmae/contracts/rbac'
import {
  Alert,
  Button,
  Checkbox,
  CheckboxGroup,
  Dialog,
  TextField,
  useToast,
} from '@/components/ui'
import { adminMutate } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'
import { generateTemporaryPassword } from './temporary-password'

export function UserForm({ roles }: { roles: Role[] }) {
  const router = useRouter()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [roleIds, setRoleIds] = useState<string[]>([])
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  function toggleRole(roleId: string) {
    setRoleIds((current) =>
      current.includes(roleId)
        ? current.filter((value) => value !== roleId)
        : [...current, roleId],
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const parsed = createUserSchema.safeParse({
      name: name.trim(),
      email: email.trim(),
      password: generateTemporaryPassword(),
      roleIds,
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
      const created = await adminMutate((api, headers) =>
        api.post('/admin/users', parsed.data, createUserResponseSchema, { headers }),
      )
      setTemporaryPassword(created.data.temporaryPassword)
      setName('')
      setEmail('')
      setRoleIds([])
      toast({ title: 'Usuario creado', variant: 'success' })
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
    <>
      <form
        onSubmit={(event) => void handleSubmit(event)}
        noValidate
        className="flex flex-col gap-4 rounded-md border border-border bg-background p-4"
      >
        {formError === null ? null : <Alert variant="error" title={formError} />}
        {roles.length === 0 ? (
          <Alert variant="warning" title="No hay roles disponibles">
            Crea un rol antes de dar de alta usuarios.
          </Alert>
        ) : null}
        <div className="grid gap-4 md:grid-cols-2">
          <TextField
            name="name"
            label="Nombre"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <TextField
            name="email"
            type="email"
            label="Correo electrónico"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={errors.email}
          />
        </div>
        <CheckboxGroup
          legend="Roles"
          required
          error={errors.roleIds}
          description="La contraseña temporal se genera automáticamente y se muestra una sola vez."
        >
          <div className="grid gap-2 md:grid-cols-2">
            {roles.map((role) => (
              <Checkbox
                key={role.id}
                label={role.name}
                description={role.slug}
                checked={roleIds.includes(role.id)}
                onChange={() => toggleRole(role.id)}
              />
            ))}
          </div>
        </CheckboxGroup>
        <Button
          type="submit"
          isLoading={loading}
          loadingLabel="Creando"
          disabled={roles.length === 0}
        >
          Crear usuario
        </Button>
      </form>
      <Dialog
        open={temporaryPassword !== null}
        onClose={() => setTemporaryPassword(null)}
        title="Usuario creado"
        description="Esta contraseña temporal no volverá a mostrarse. Entrégala a la persona por un canal seguro."
        footer={
          <Button type="button" onClick={() => setTemporaryPassword(null)}>
            Entendido
          </Button>
        }
      >
        <p className="font-body text-body text-muted">Contraseña temporal</p>
        <code className="mt-2 block select-all rounded-md border border-border bg-surface px-3 py-2 font-mono text-body break-all text-foreground">
          {temporaryPassword}
        </code>
      </Dialog>
    </>
  )
}
