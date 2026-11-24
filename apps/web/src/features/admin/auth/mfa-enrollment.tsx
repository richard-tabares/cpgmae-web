'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Alert, Button, TextField } from '@/components/ui'
import {
  enableTwoFactor,
  getAuthErrorMessage,
  verifyTotp,
  type TwoFactorEnrollment,
} from '@/lib/auth/client'
import { readText } from '@/lib/forms'

function extractSecret(uri: string): string | null {
  try {
    const url = new URL(uri)
    return url.searchParams.get('secret')
  } catch {
    return null
  }
}

function downloadBackupCodes(codes: string[]) {
  const content = [
    'CPGMAE — Códigos de respaldo',
    'Guarda estos códigos en un lugar seguro. Cada código se usa una sola vez.',
    '',
    ...codes,
  ].join('\n')
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'cpgmae-codigos-respaldo.txt'
  anchor.click()
  URL.revokeObjectURL(url)
}

export function MfaEnrollment({ email }: { email: string }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [enrollment, setEnrollment] = useState<TwoFactorEnrollment | null>(null)
  const [errors, setErrors] = useState<{ password?: string; code?: string; form?: string }>({})
  const [status, setStatus] = useState<'idle' | 'enabling' | 'verifying'>('idle')

  async function handleEnable(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrors({})
    if (password.length < 12) {
      setErrors({ password: 'La contraseña debe tener al menos 12 caracteres.' })
      return
    }
    try {
      setStatus('enabling')
      const result = await enableTwoFactor(password)
      setEnrollment(result)
      setStatus('idle')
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
      router.push('/gestion')
      router.refresh()
    } catch (error) {
      setErrors({ code: getAuthErrorMessage(error) })
      setStatus('idle')
    }
  }

  if (enrollment === null) {
    return (
      <form
        onSubmit={(event) => void handleEnable(event)}
        noValidate
        className="flex flex-col gap-4"
      >
        <Alert variant="info" title="Activa el segundo factor">
          El panel administrativo exige un segundo factor. Confirma tu contraseña para generar el
          secreto de tu aplicación autenticadora.
        </Alert>
        <TextField
          name="password"
          type="password"
          label="Contraseña actual"
          autoComplete="current-password"
          required
          error={errors.password}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
        <Button type="submit" isLoading={status === 'enabling'} loadingLabel="Generando secreto">
          Generar secreto
        </Button>
      </form>
    )
  }

  const secret = extractSecret(enrollment.totpURI)

  return (
    <div className="flex flex-col gap-5">
      <Alert variant="info" title="Configura tu aplicación autenticadora">
        Agrega esta cuenta ({email}) en Google Authenticator, Authy o una aplicación TOTP compatible
        usando el secreto o el enlace.
      </Alert>
      <div className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
        <p className="font-body text-body font-semibold text-foreground">Secreto TOTP</p>
        <code className="break-all font-mono text-body text-foreground">
          {secret ?? 'No fue posible leer el secreto. Usa el enlace.'}
        </code>
        <p className="font-body text-body font-semibold text-foreground">Enlace de configuración</p>
        <code className="break-all font-mono text-sm text-muted">{enrollment.totpURI}</code>
      </div>
      {enrollment.backupCodes.length === 0 ? null : (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
          <p className="font-body text-body font-semibold text-foreground">Códigos de respaldo</p>
          <ul className="grid grid-cols-2 gap-1 font-mono text-body">
            {enrollment.backupCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <Button variant="secondary" onClick={() => downloadBackupCodes(enrollment.backupCodes)}>
            Descargar códigos
          </Button>
        </div>
      )}
      <form
        onSubmit={(event) => void handleVerify(event)}
        noValidate
        className="flex flex-col gap-4"
      >
        <TextField
          name="code"
          label="Código de 6 dígitos"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          error={errors.code}
        />
        {errors.form === undefined ? null : <Alert variant="error" title={errors.form} />}
        <Button type="submit" isLoading={status === 'verifying'} loadingLabel="Verificando">
          Verificar y activar
        </Button>
      </form>
    </div>
  )
}
