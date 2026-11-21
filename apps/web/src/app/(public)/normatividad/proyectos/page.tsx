import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getNormProjects } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Proyectos normativos',
  path: '/normatividad/proyectos',
})

export default async function NormProjectsPage() {
  const result = await getNormProjects({ pageSize: 50 }).catch(() => null)
  const projects = result?.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: 'Normatividad', href: '/normatividad' },
          { label: 'Proyectos normativos' },
        ]}
      />
      <PageHeader title="Proyectos normativos" description="Proyectos abiertos y cerrados a comentarios ciudadanos." />
      {projects.length === 0 ? (
        <EmptyState title="No hay proyectos normativos publicados" />
      ) : (
        <ul className="flex flex-col gap-4">
          {projects.map((project) => (
            <li key={project.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">
                {project.isOpen ? 'Abierto a comentarios' : 'Periodo cerrado'} · {formatDate(project.commentPeriodStart)} a {formatDate(project.commentPeriodEnd)}
              </p>
              <h2 className="font-heading text-h3 font-bold text-foreground">{project.title ?? 'Proyecto normativo'}</h2>
              <p className="font-body text-body text-muted">{project.body}</p>
              {project.normSlug === null ? null : (
                <Link href={`/normatividad/${project.normSlug}`} className="font-body text-body font-semibold text-link hover:underline">
                  Ver norma y comentarios
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
