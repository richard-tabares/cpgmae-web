'use client'

import { useId, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { KeyRound, Pencil, Trash2, UserCheck, UserX } from 'lucide-react'
import { z } from 'zod'
import type { Role } from '@cpgmae/contracts/rbac'
import {
  assignRolesSchema,
  updateUserSchema,
  userResponseSchema,
  type User,
} from '@cpgmae/contracts/users'
import {
  Alert,
  Button,
  Checkbox,
  CheckboxGroup,
  ConfirmDialog,
  Dialog,
  TextField,
  useToast,
} from '@/components/ui'
import { IconActionButton } from '@/components/admin/icon-action'
import { adminMutate, adminMutateVoid } from '@/features/admin/client'
import { getFieldErrors, getFormError } from '@/features/admin/form-errors'
import { toUserMessage } from '@/lib/api/errors'

export function UserRowActions({
  user,
  roles,
  canWrite,
  canDelete,
  isSelf,
}: {
  user: User
  roles: Role[]
  canWrite: boolean
  canDelete: boolean
  isSelf: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const editFormId = useId()
  const [editing, setEditing] = useState(false)
  const [confirmingDeactivate, setConfirmingDeactivate] = useState(false)
  const [confirmingReset, setConfirmingReset] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [working, setWorking] = useState(false)
  const [name, setName] = useState(user.name)
  const [roleIds, setRoleIds] = useState(user.roles.map((role) => role.id))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (!canWrite && !canDelete) return null

  const isAdminTarget = user.roles.some((role) => role.slug === 'admin')

  function openEdit() {
    setName(user.name)
    setRoleIds(user.roles.map((role) => role.id))
    setErrors({})
    setFormError(null)
    setEditing(true)
  }

  function toggleRole(roleId: string) {
    setRoleIds((current) =>
      current.includes(roleId)
        ? current.filter((value) => value !== roleId)
        : [...current, roleId],
    )
  }

  async function handleEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    setFormError(null)

    const profile = updateUserSchema.safeParse({ name: name.trim() })
    const assignment = assignRolesSchema.safeParse({ roleIds })
    if (!profile.success || !assignment.success) {
      const issues = [
        ...(profile.success ? [] : profile.error.issues),
        ...(assignment.success ? [] : assignment.error.issues),
      ]
      const next: Record<string, string> = {}
      for (const issue of issues) {
        const key = issue.path[0]
        if (typeof key === 'string') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setWorking(true)
      await adminMutate((api, headers) =>
        api.patch(`/admin/users/${user.id}`, profile.data, userResponseSchema, { headers }),
      )
      await adminMutate((api, headers) =>
        api.put(`/admin/users/${user.id}/roles`, assignment.data, userResponseSchema, { headers }),
      )
      toast({ title: 'Usuario actualizado', variant: 'success' })
      setEditing(false)
      router.refresh()
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else setFormError(getFormError(error) ?? toUserMessage(error))
    } finally {
      setWorking(false)
    }
  }

  async function handleDeactivate() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/users/${user.id}/deactivate`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Usuario desactivado', variant: 'success' })
      setConfirmingDeactivate(false)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo desactivar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleReactivate() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/users/${user.id}/reactivate`, {}, z.unknown(), { headers }),
      )
      toast({ title: 'Usuario reactivado', variant: 'success' })
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo reactivar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleResetPassword() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.post(`/admin/users/${user.id}/reset-password`, {}, z.unknown(), { headers }),
      )
      toast({
        title: 'Restablecimiento solicitado',
        description: 'Se enviaron las instrucciones al correo del usuario.',
        variant: 'success',
      })
      setConfirmingReset(false)
    } catch (error) {
      toast({
        title: 'No se pudo solicitar el restablecimiento',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  async function handleDelete() {
    try {
      setWorking(true)
      await adminMutateVoid((api, headers) =>
        api.delete(`/admin/users/${user.id}`, z.unknown(), { headers }),
      )
      toast({ title: 'Usuario eliminado', variant: 'success' })
      setConfirmingDelete(false)
      router.refresh()
    } catch (error) {
      toast({
        title: 'No se pudo eliminar',
        description: toUserMessage(error),
        variant: 'error',
      })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canWrite ? (
        <IconActionButton icon={Pencil} label="Editar" variant="tertiary" onClick={openEdit} />
      ) : null}
      {canWrite ? (
        user.isActive ? (
          isSelf ? null : (
            <IconActionButton
              icon={UserX}
              label="Desactivar"
              variant="danger"
              onClick={() => setConfirmingDeactivate(true)}
            />
          )
        ) : (
          <IconActionButton
            icon={UserCheck}
            label="Reactivar"
            variant="secondary"
            onClick={() => void handleReactivate()}
            isLoading={working}
          />
        )
      ) : null}
      {canWrite ? (
        <IconActionButton
          icon={KeyRound}
          label="Restablecer contraseña"
          variant="tertiary"
          onClick={() => setConfirmingReset(true)}
        />
      ) : null}
      {canDelete && !isAdminTarget && !isSelf ? (
        <IconActionButton
          icon={Trash2}
          label="Eliminar"
          variant="danger"
          onClick={() => setConfirmingDelete(true)}
        />
      ) : null}

      <Dialog
        open={editing}
        onClose={() => setEditing(false)}
        title={`Editar ${user.name}`}
        description="Actualiza el nombre y los roles de la cuenta."
        footer={
          <>
            <Button variant="secondary" type="button" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
            <Button type="submit" form={editFormId} isLoading={working} loadingLabel="Guardando">
              Guardar cambios
            </Button>
          </>
        }
      >
        <form
          id={editFormId}
          onSubmit={(event) => void handleEdit(event)}
          noValidate
          className="flex flex-col gap-4"
        >
          {formError === null ? null : <Alert variant="error" title={formError} />}
          <TextField
            name="name"
            label="Nombre"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={errors.name}
          />
          <CheckboxGroup legend="Roles" error={errors.roleIds}>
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
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmingDeactivate}
        title="Desactivar usuario"
        description="Se revocarán sus sesiones y no podrá ingresar al panel hasta reactivarlo."
        confirmLabel="Desactivar"
        isLoading={working}
        onConfirm={() => void handleDeactivate()}
        onCancel={() => setConfirmingDeactivate(false)}
      />

      <ConfirmDialog
        open={confirmingReset}
        title="Restablecer contraseña"
        description="Se enviarán instrucciones de restablecimiento al correo del usuario."
        confirmLabel="Enviar instrucciones"
        isLoading={working}
        onConfirm={() => void handleResetPassword()}
        onCancel={() => setConfirmingReset(false)}
      />

      <ConfirmDialog
        open={confirmingDelete}
        title="Eliminar usuario"
        description="El usuario perderá el acceso al panel y se ocultará del listado. Su historial de auditoría se conservará."
        confirmLabel="Eliminar"
        isLoading={working}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  )
}
