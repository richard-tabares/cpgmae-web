import type { Metadata } from 'next'
import { ForgotPasswordForm } from '@/features/admin/auth/forgot-password-form'
import { ResetPasswordForm } from '@/features/admin/auth/reset-password-form'

export const metadata: Metadata = {
  title: 'Restablecer contraseña — CPGMAE',
}

export const dynamic = 'force-dynamic'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const params = await searchParams
  const token = typeof params.token === 'string' ? params.token : ''

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-h2 font-bold text-foreground">Restablecer contraseña</h1>
      {token.length > 0 ? <ResetPasswordForm token={token} /> : <ForgotPasswordForm />}
    </div>
  )
}
