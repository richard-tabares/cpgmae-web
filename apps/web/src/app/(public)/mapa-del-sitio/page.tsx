import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { SITE_MAP_GROUPS } from '@/lib/navigation'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Mapa del sitio', path: '/mapa-del-sitio' })

export default function SiteMapPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Mapa del sitio' }]} />
      <PageHeader title="Mapa del sitio" description="Todas las secciones del portal en un solo lugar." />
      <div className="grid gap-8 md:grid-cols-2">
        {SITE_MAP_GROUPS.map((group) => (
          <section key={group.title} className="flex flex-col gap-2">
            <h2 className="font-heading text-h2 font-bold text-foreground">{group.title}</h2>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <li key={`${group.title}-${item.href}-${item.label}`}>
                  <Link href={item.href} className="font-body text-body text-link hover:underline">{item.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
