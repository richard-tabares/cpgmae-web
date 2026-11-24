'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Alert, Button, TextField } from '@/components/ui'
import { getAuthErrorMessage, resetPassword } from '@/lib/auth/client'
import { readText } from '@/lib/forms'

type Errors = Partial<Record<'newPassword' | 'confirm' | 'form', string>>

export function ResetPasswordForm({ token }: { token: string }) {
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    const form = new FormData(event.currentTarget)
    const newPassword = readText(form, 'newPassword')
    const confirm = readText(form, 'confirm')
    const next: Errors = {}

    if (newPassword.length < 12 || newPassword.length > 128) {
      next.newPassword = 'La contraseña debe tener entre 12 y 128 caracteres.'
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
      await resetPassword(newPassword, token)
      setDone(true)
    } catch (error) {
      setErrors({ form: getAuthErrorMessage(error) })
    } finally {
      setLoading(false)
    }
  }

  if (token.length === 0) {
    return (
      <Alert variant="error" title="Enlace inválido">
        El enlace de restablecimiento no es válido o expiró. Solicita uno nuevo.
      </Alert>
    )
  }

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="success" title="Contraseña actualizada">
          Ya puedes ingresar con tu nueva contraseña.
        </Alert>
        <Link
          href="/ingresar"
          className="font-body text-body text-link underline underline-offset-4 focus-visible:focus-ring"
        >
          Ir al ingreso
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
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
        label="Confirmar contraseña"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />
      {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
      <Button type="submit" isLoading={loading} loadingLabel="Guardando">
        Restablecer contraseña
      </Button>
    </form>
  )
}
