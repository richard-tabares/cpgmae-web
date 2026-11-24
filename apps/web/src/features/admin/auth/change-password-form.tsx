'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, Button, TextField } from '@/components/ui'
import { changePassword, getAuthErrorMessage } from '@/lib/auth/client'
import { readText } from '@/lib/forms'

type Errors = Partial<Record<'currentPassword' | 'newPassword' | 'confirm' | 'form', string>>

export function ChangePasswordForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    const form = new FormData(event.currentTarget)
    const currentPassword = readText(form, 'currentPassword')
    const newPassword = readText(form, 'newPassword')
    const confirm = readText(form, 'confirm')
    const next: Errors = {}

    if (currentPassword.length < 12) {
      next.currentPassword = 'Escribe tu contraseña actual.'
    }
    if (newPassword.length < 12 || newPassword.length > 128) {
      next.newPassword = 'La nueva contraseña debe tener entre 12 y 128 caracteres.'
    }
    if (newPassword === currentPassword) {
      next.newPassword = 'La nueva contraseña debe ser diferente a la actual.'
    }
    if (confirm !== newPassword) {
      next.confirm = 'La confirmación no coincide.'
    }
    if (Object.keys(next).length > 0) {
      setErrors(next)
      return
    }

    try {
      setLoading(true)
      await changePassword(currentPassword, newPassword)
      router.push('/gestion')
      router.refresh()
    } catch (error) {
      setErrors({ form: getAuthErrorMessage(error) })
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <Alert variant="info" title="Cambio de contraseña obligatorio">
        Debes cambiar la contraseña temporal antes de usar el panel.
      </Alert>
      <TextField
        name="currentPassword"
        type="password"
        label="Contraseña actual"
        autoComplete="current-password"
        required
        error={errors.currentPassword}
      />
      <TextField
        name="newPassword"
        type="password"
        label="Nueva contraseña"
        description="Entre 12 y 128 caracteres."
        autoComplete="new-password"
        required
        error={errors.newPassword}
      />
      <TextField
        name="confirm"
        type="password"
        label="Confirmar nueva contraseña"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />
      {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        Cambiar contraseña
      </Button>
    </form>
  )
}
