import type { AuthMeData } from '@cpgmae/contracts/auth'
import Link from 'next/link'
import { Badge, ThemeToggle } from '@/components/ui'
import { LogoutButton } from './logout-button'

export function AdminHeader({ session }: { session: AuthMeData }) {
  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-1">
        <p className="font-heading text-h3 font-bold text-foreground">
          Panel administrativo CPGMAE
        </p>
        <p className="font-body text-body text-muted">
          {session.user.name} · {session.user.email}
        </p>
        <div className="flex flex-wrap gap-2">
          {session.roles.map((role) => (
            <Badge key={role} variant="info">
              {role}
            </Badge>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ThemeToggle />
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-md px-3 py-2 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
        >
          Ver portal
        </Link>
        <LogoutButton />
      </div>
    </header>
  )
}
