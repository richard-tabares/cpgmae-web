import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { ChangePasswordForm } from '@/features/admin/auth/change-password-form'
import { requireSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Cambiar contraseña — Panel administrativo CPGMAE',
}

export const dynamic = 'force-dynamic'

export default async function ChangePasswordPage() {
  const session = await requireSession()
  if (!session.mustChangePassword) {
    redirect('/gestion')
  }

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8 2xl:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
            Seguridad
          </p>
          <h1 className="font-heading text-h1 font-black text-foreground">Cambia tu contraseña</h1>
        </div>
        <ThemeToggle />
      </header>
      <ChangePasswordForm />
    </div>
  )
}
