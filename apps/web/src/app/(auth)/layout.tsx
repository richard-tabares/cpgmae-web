import type { ReactNode } from 'react'
import Link from 'next/link'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { PortalTheme } from '@/lib/theme/theme-provider'
import { getPortalTheme } from '@/lib/theme/theme.server'

export default async function AuthLayout({ children }: { children: ReactNode }) {
  const theme = await getPortalTheme('admin')

  return (
    <PortalTheme portal="admin" initialTheme={theme}>
      <div className="min-h-screen bg-surface">
        <main
          id="contenido-principal"
          className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center gap-6 px-4 py-10"
        >
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-2">
              <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
                CPGMAE
              </p>
              <p className="font-heading text-h1 font-black text-foreground">
                Panel administrativo
              </p>
            </div>
            <ThemeToggle />
          </header>
          <div className="rounded-lg border border-border bg-background p-6 shadow-sm">
            {children}
          </div>
          <p className="font-body text-body text-muted">
            Acceso restringido. Si no eres parte del equipo administrador, regresa al{' '}
            <Link className="text-link underline underline-offset-4" href="/">
              portal público
            </Link>
            .
          </p>
        </main>
      </div>
    </PortalTheme>
  )
}
