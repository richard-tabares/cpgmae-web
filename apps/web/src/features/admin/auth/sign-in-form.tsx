'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { Alert, Button, TextField } from '@/components/ui'
import {
  fetchAdminSession,
  getAuthErrorMessage,
  signInWithEmail,
  verifyTotp,
} from '@/lib/auth/client'
import { readText } from '@/lib/forms'

const signInSchema = z.object({
  email: z.email('Escribe un correo válido.'),
  password: z.string().min(12, 'La contraseña debe tener al menos 12 caracteres.'),
})

type Errors = Partial<Record<'email' | 'password' | 'code' | 'form', string>>

export function SignInForm() {
  const router = useRouter()
  const [errors, setErrors] = useState<Errors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'verifying'>('idle')
  const [needsCode, setNeedsCode] = useState(false)

  async function goToPanel() {
    const session = await fetchAdminSession()
    if (session === null) {
      router.push('/ingresar')
      return
    }
    if (session.mfaRequired) {
      router.push('/gestion/seguridad')
    } else if (session.mustChangePassword) {
      router.push('/gestion/cambiar-contrasena')
    } else {
      router.push('/gestion')
    }
    router.refresh()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})

    const form = new FormData(event.currentTarget)
    const parsed = signInSchema.safeParse({
      email: form.get('email'),
      password: form.get('password'),
    })

    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === 'email' || key === 'password') next[key] = issue.message
      }
      setErrors(next)
      return
    }

    try {
      setStatus('sending')
      const result = await signInWithEmail(parsed.data.email, parsed.data.password)
      if (result.twoFactorRedirect) {
        setNeedsCode(true)
        setStatus('idle')
        return
      }
      await goToPanel()
    } catch (error) {
      setErrors({ form: getAuthErrorMessage(error) })
      setStatus('idle')
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    const form = new FormData(event.currentTarget)
    const code = readText(form, 'code').trim()
    if (!/^\d{6}$/.test(code)) {
      setErrors({ code: 'Escribe el código de 6 dígitos.' })
      return
    }

    try {
      setStatus('verifying')
      await verifyTotp(code)
      await goToPanel()
    } catch (error) {
      setErrors({ code: getAuthErrorMessage(error) })
      setStatus('idle')
    }
  }

  if (needsCode) {
    return (
      <form
        onSubmit={(event) => void handleVerify(event)}
        noValidate
        className="flex flex-col gap-4"
      >
        <p className="font-body text-body text-muted">
          Ingresa el código de 6 dígitos de tu aplicación autenticadora.
        </p>
        <TextField
          name="code"
          label="Código de verificación"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          error={errors.code}
        />
        {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
        <Button type="submit" isLoading={status === 'verifying'} loadingLabel="Verificando">
          Verificar
        </Button>
        <Button variant="tertiary" onClick={() => setNeedsCode(false)}>
          Volver al ingreso
        </Button>
      </form>
    )
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <TextField
        name="email"
        type="email"
        label="Correo electrónico"
        autoComplete="email"
        required
        error={errors.email}
      />
      <TextField
        name="password"
        type="password"
        label="Contraseña"
        autoComplete="current-password"
        required
        error={errors.password}
      />
      {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
      <Button type="submit" isLoading={status === 'sending'} loadingLabel="Ingresando">
        Ingresar
      </Button>
      <Link
        href="/restablecer-contrasena"
        className="font-body text-body text-link underline underline-offset-4 hover:text-link-hover focus-visible:focus-ring"
      >
        ¿Olvidaste tu contraseña?
      </Link>
    </form>
  )
}
