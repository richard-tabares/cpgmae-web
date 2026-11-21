import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Participa', path: '/participa' })

const links = [
  { label: 'Rendición de cuentas', href: '/participa/rendicion-de-cuentas' },
  { label: 'Mecanismos de participación', href: '/participa/mecanismos' },
  { label: 'Consultas y foros', href: '/participa/consultas-foros' },
  { label: 'Informes de participación', href: '/participa/informes' },
  { label: 'Radicar PQRSD', href: '/pqrsd' },
]

export default function ParticipationLandingPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Participa' }]} />
      <PageHeader title="Participa" description="Espacios de participación ciudadana y rendición de cuentas." />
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
