import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Atención y Servicios a la Ciudadanía',
  path: '/atencion-y-servicios',
})

const links = [
  { label: 'Canales de atención', href: '/atencion-y-servicios/canales' },
  { label: 'Radicar PQRSD', href: '/pqrsd' },
  { label: 'Seguimiento PQRSD', href: '/pqrsd/consulta' },
  { label: 'Agenda de citas', href: '/atencion-y-servicios/citas' },
  { label: 'Preguntas frecuentes', href: '/atencion-y-servicios/preguntas-frecuentes' },
  { label: 'Portafolio de servicios', href: '/atencion-y-servicios/portafolio' },
  { label: 'Trámites y servicios', href: '/atencion-y-servicios/tramites' },
]

export default function ServicesLandingPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios a la Ciudadanía' }]} />
      <PageHeader
        title="Atención y Servicios a la Ciudadanía"
        description="Canales, trámites, PQRSD y espacios de participación."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="block rounded-md border border-border bg-background p-4 font-body text-body font-semibold text-foreground hover:border-action focus-visible:focus-ring">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
