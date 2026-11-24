import type { AuthMeData } from '@cpgmae/contracts/auth'
import type { ReactNode } from 'react'
import { filterAdminNav } from './admin-nav'
import { AdminHeader } from './admin-header'
import { AdminSidebar } from './admin-sidebar'
import { SkipLink } from './skip-link'

export function AdminShell({ session, children }: { session: AuthMeData; children: ReactNode }) {
  const groups = filterAdminNav(session)

  return (
    <div className="min-h-screen bg-surface">
      <SkipLink />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4">
        <AdminHeader session={session} />
        <div className="flex flex-col gap-6 lg:flex-row">
          <AdminSidebar groups={groups} />
          <main id="contenido-principal" tabIndex={-1} className="min-w-0 flex-1 pb-12">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
