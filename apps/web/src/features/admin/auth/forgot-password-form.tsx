'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { z } from 'zod'
import { Alert, Button, TextField } from '@/components/ui'
import { getAuthErrorMessage, requestPasswordReset } from '@/lib/auth/client'

const emailSchema = z.email('Escribe un correo válido.')

export function ForgotPasswordForm() {
  const [error, setError] = useState<string | undefined>()
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(undefined)
    const form = new FormData(event.currentTarget)
    const parsed = emailSchema.safeParse(form.get('email'))
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message)
      return
    }

    try {
      setLoading(true)
      const redirectTo = `${window.location.origin}/restablecer-contrasena`
      await requestPasswordReset(parsed.data, redirectTo)
      setSent(true)
    } catch (requestError) {
      setError(getAuthErrorMessage(requestError))
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="success" title="Revisa tu correo">
          Si la cuenta existe, recibirás un enlace para restablecer la contraseña. El enlace expira
          en una hora.
        </Alert>
        <Link
          href="/ingresar"
          className="font-body text-body text-link underline underline-offset-4 focus-visible:focus-ring"
        >
          Volver al ingreso
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <p className="font-body text-body text-muted">
        Escribe el correo de tu cuenta y te enviaremos un enlace de restablecimiento.
      </p>
      <TextField
        name="email"
        type="email"
        label="Correo electrónico"
        autoComplete="email"
        required
        error={error}
      />
      <Button type="submit" isLoading={loading} loadingLabel="Enviando">
        Enviar enlace
      </Button>
      <Link
        href="/ingresar"
        className="font-body text-body text-link underline underline-offset-4 focus-visible:focus-ring"
      >
        Volver al ingreso
      </Link>
    </form>
  )
}
