import type { Metadata } from 'next'
import Link from 'next/link'
import type { Project } from '@cpgmae/contracts/mission'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { YearGroupSection } from '@/components/content/year-group'
import { EmptyState } from '@/components/ui/empty-state'
import { getAllProjects } from '@/lib/api/content'
import { PROJECT_STATUS_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'
import { groupByYear } from '@/lib/grouping'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Proyectos',
  path: '/planes-y-proyectos/proyectos',
})

export default async function ProjectsPage() {
  const projects = (await getAllProjects().catch(() => [])) as Project[]
  const groups = groupByYear(projects, (project) => project.year)

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Planes y Proyectos', href: '/planes-y-proyectos' },
          { label: 'Proyectos' },
        ]}
      />
      <PageHeader title="Nuestros proyectos" />
      {projects.length === 0 ? (
        <EmptyState title="No hay proyectos publicados" />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <YearGroupSection key={group.year} year={group.year}>
              <ul className="flex flex-col gap-3">
                {group.items.map((project) => (
                  <li
                    key={project.id}
                    className="rounded-md border border-border bg-background p-4"
                  >
                    <p className="font-body text-body text-muted">
                      {labelFor(PROJECT_STATUS_LABELS, project.status)} ·{' '}
                      {formatCurrency(project.budget)}
                    </p>
                    <h3 className="font-heading text-h3 font-bold text-foreground">
                      <Link href={project.url} className="hover:underline focus-visible:focus-ring">
                        {project.name}
                      </Link>
                    </h3>
                    <p className="font-body text-body text-muted">
                      {formatDate(project.startDate)} a {formatDate(project.endDate)}
                    </p>
                  </li>
                ))}
              </ul>
            </YearGroupSection>
          ))}
        </div>
      )}
    </div>
  )
}
