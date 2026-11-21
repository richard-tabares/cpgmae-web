import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Planes y Proyectos',
  path: '/planes-y-proyectos',
})

const links = [
  { label: 'Planes de acción', href: '/planes-y-proyectos/planes' },
  { label: 'Presupuesto', href: '/presupuesto' },
  { label: 'Informes de gestión', href: '/planes-y-proyectos/informes' },
  { label: 'Nuestros proyectos', href: '/planes-y-proyectos/proyectos' },
  { label: 'Datos abiertos', href: '/datos-abiertos' },
]

export default function PlanningLandingPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Planes y Proyectos' }]} />
      <PageHeader title="Planes y Proyectos" description="Planeación, presupuesto, informes y proyectos de la entidad." />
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
