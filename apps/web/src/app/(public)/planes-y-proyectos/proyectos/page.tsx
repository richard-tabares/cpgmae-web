import type { Metadata } from 'next'
import Link from 'next/link'
import type { Project } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getProjects } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Proyectos', path: '/planes-y-proyectos/proyectos' })

export default async function ProjectsPage() {
  const result = await getProjects({ pageSize: 50 }).catch(() => null)
  const projects = (result?.data ?? []) as Project[]

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Planes y Proyectos', href: '/planes-y-proyectos' }, { label: 'Proyectos' }]} />
      <PageHeader title="Nuestros proyectos" />
      {projects.length === 0 ? (
        <EmptyState title="No hay proyectos publicados" />
      ) : (
        <ul className="flex flex-col gap-3">
          {projects.map((project) => (
            <li key={project.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">{project.status} · {formatCurrency(project.budget)}</p>
              <h2 className="font-heading text-h3 font-bold text-foreground">
                <Link href={project.url} className="hover:underline focus-visible:focus-ring">{project.name}</Link>
              </h2>
              <p className="font-body text-body text-muted">{formatDate(project.startDate)} a {formatDate(project.endDate)}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
