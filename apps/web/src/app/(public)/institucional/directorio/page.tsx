import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { InstitutionalDirectory } from '@/features/institutional/institutional-directory'
import { getAllDirectoryEntries } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Directorio institucional',
  path: '/institucional/directorio',
})

export default async function InstitutionalDirectoryPage() {
  const entries = await getAllDirectoryEntries()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Directorio institucional' },
        ]}
      />
      <PageHeader
        title="Directorio institucional"
        description="Datos de contacto de las dependencias de la Corporación."
      />
      {entries === null ? (
        <EmptyState
          title="No fue posible cargar el directorio institucional"
          description="Intenta nuevamente en unos momentos."
          action={
            <Link
              href="/institucional/directorio"
              className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
            >
              Reintentar
            </Link>
          }
        />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Aún no hay registros publicados en el directorio institucional"
          description="Consulta nuevamente más tarde."
        />
      ) : (
        <InstitutionalDirectory entries={entries} />
      )}
    </div>
  )
}
