import type { Metadata } from 'next'
import type { TransparencySection } from '@cpgmae/contracts/mission'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getTransparency } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Transparencia y acceso a la información pública',
  path: '/transparencia',
})

export default async function TransparencyPage() {
  let sections: TransparencySection[] = []
  try {
    sections = await getTransparency()
  } catch {
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Transparencia' }]} />
        <PageHeader title="Transparencia y acceso a la información pública" />
        <EmptyState
          title="No fue posible cargar la información"
          description="Reintenta en unos minutos."
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Transparencia' }]} />
      <PageHeader
        title="Transparencia y acceso a la información pública"
        description="Información obligatoria de la entidad organizada en las diez secciones de la Resolución 1519 de 2020."
      />
      <ul className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <li key={section.id}>
            <article className="flex h-full flex-col gap-3 rounded-lg border border-border bg-background p-5">
              <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
                {section.position}
              </p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link
                  href={`/transparencia/${section.code}`}
                  className="hover:underline focus-visible:focus-ring"
                >
                  {section.name}
                </Link>
              </h2>
              {section.description === null ? null : (
                <p className="font-body text-body text-muted">{section.description}</p>
              )}
              <p className="font-body text-body text-muted">{section.itemCount} ítems publicados</p>
              {section.recentItems.length === 0 ? null : (
                <ul className="flex flex-col gap-1">
                  {section.recentItems.map((item) => (
                    <li key={item.id} className="font-body text-body">
                      <Link href={item.contentUrl} className="text-link hover:underline">
                        {item.contentTitle}
                      </Link>
                      {item.contentPublishedAt === null ? null : (
                        <span className="text-muted"> — {formatDate(item.contentPublishedAt)}</span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href={`/transparencia/${section.code}`}
                className="mt-auto inline-flex min-h-11 items-center font-body text-body font-semibold text-link hover:underline"
              >
                Ver sección
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </div>
  )
}
