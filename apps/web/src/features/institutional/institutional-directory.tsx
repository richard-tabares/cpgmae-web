import { Building2, Mail, MapPin, Phone } from 'lucide-react'
import type { DirectoryEntry } from '@cpgmae/contracts/content'

function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

export function InstitutionalDirectory({ entries }: { entries: DirectoryEntry[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {entries.map((entry) => (
        <li key={entry.id}>
          <article className="flex h-full flex-col gap-3 rounded-md border border-border bg-background p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <Building2 aria-hidden="true" className="mt-1 size-5 shrink-0 text-link" />
              <div className="flex flex-col gap-1">
                <h2 className="font-heading text-h3 font-bold text-foreground">
                  {entry.dependency}
                </h2>
                <p className="font-body text-body font-semibold text-foreground">{entry.name}</p>
              </div>
            </div>
            <dl className="flex flex-col gap-2 font-body text-body text-muted">
              {entry.address === null ? null : (
                <div className="flex items-start gap-2">
                  <dt className="sr-only">Dirección</dt>
                  <MapPin aria-hidden="true" className="mt-1 size-4 shrink-0" />
                  <dd>{entry.address}</dd>
                </div>
              )}
              <div className="flex items-center gap-2">
                <dt className="sr-only">Teléfono</dt>
                <Phone aria-hidden="true" className="size-4 shrink-0" />
                <dd>
                  <a
                    href={phoneHref(entry.phone)}
                    className="font-semibold text-link hover:underline focus-visible:focus-ring"
                  >
                    {entry.phone}
                  </a>
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <dt className="sr-only">Correo electrónico</dt>
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                <dd>
                  <a
                    href={`mailto:${entry.email}`}
                    className="break-all font-semibold text-link hover:underline focus-visible:focus-ring"
                  >
                    {entry.email}
                  </a>
                </dd>
              </div>
            </dl>
          </article>
        </li>
      ))}
    </ul>
  )
}
