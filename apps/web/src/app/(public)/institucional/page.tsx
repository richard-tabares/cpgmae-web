import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Institucional',
  path: '/institucional',
})

const links = [
  { label: 'Quiénes Somos', href: '/institucional/quienes-somos' },
  { label: 'Misión y Visión', href: '/institucional/mision-vision' },
  { label: 'Objetivos específicos', href: '/institucional/objetivos' },
  { label: 'MIPG', href: '/institucional/mipg' },
  { label: 'Galería', href: '/galeria' },
  { label: 'Directorio institucional', href: '/institucional/directorio' },
]

export default function InstitutionalPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Institucional' }]} />
      <PageHeader
        title="Institucional"
        description="Conoce la identidad, la misión, la visión y la gestión de la Corporación."
      />
      <ul className="grid gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="block rounded-md border border-border bg-background p-4 font-body text-body font-semibold text-foreground hover:border-action focus-visible:focus-ring"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
