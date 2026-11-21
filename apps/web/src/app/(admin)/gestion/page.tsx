import { requireAdminSession } from '@/lib/auth/guards'

export default async function AdminHomePage() {
  const session = await requireAdminSession()
  return (
    <main className="mx-auto flex max-w-measure flex-col gap-4 p-6">
      <h1 className="font-heading text-h1 font-black">Panel administrativo</h1>
      <p className="font-body text-body">Sesión activa: {session.user.name}</p>
      <p className="font-body text-body text-muted">
        El panel se implementa en la Fase 5. Esta ruta valida la sesión y el estado de MFA.
      </p>
    </main>
  )
}
