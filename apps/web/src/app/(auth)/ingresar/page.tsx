import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/features/admin/auth/sign-in-form'
import { getAdminSession } from '@/lib/auth/session'

export const metadata: Metadata = {
  title: 'Ingresar — Panel administrativo CPGMAE',
}

export const dynamic = 'force-dynamic'

export default async function SignInPage() {
  const session = await getAdminSession()
  if (session !== null) {
    if (session.mfaRequired) redirect('/gestion/seguridad')
    if (session.mustChangePassword) redirect('/gestion/cambiar-contrasena')
    redirect('/gestion')
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-heading text-h2 font-bold text-foreground">Ingresar</h1>
      <p className="font-body text-body text-muted">
        Usa tu correo institucional y contraseña. El segundo factor es obligatorio.
      </p>
      <SignInForm />
    </div>
  )
}
