import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { MfaEnrollment } from '@/features/admin/auth/mfa-enrollment'
import { requireSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Seguridad — Panel administrativo CPGMAE',
}

export const dynamic = 'force-dynamic'

export default async function SecurityPage() {
  const session = await requireSession()
  if (!session.mfaRequired) {
    redirect(session.mustChangePassword ? '/gestion/cambiar-contrasena' : '/gestion')
  }

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-10 sm:px-6 lg:px-8 2xl:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
            Seguridad
          </p>
          <h1 className="font-heading text-h1 font-black text-foreground">
            Configura tu segundo factor
          </h1>
        </div>
        <ThemeToggle />
      </header>
      <MfaEnrollment email={session.user.email} />
    </div>
  )
}
