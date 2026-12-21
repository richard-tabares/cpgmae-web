import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { projectResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { ProjectForm } from '@/features/admin/projects/project-form'
import { ProjectRowActions } from '@/features/admin/projects/project-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar proyecto — Panel administrativo CPGMAE',
}

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'projects:read')) {
    return <Alert variant="error" title="No tienes permisos para ver proyectos." />
  }

  const { id } = await params
  const project = await readAdminDetail(`/admin/projects/${id}`, projectResponseSchema)
  if (project === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={project.name}
        description={`${project.status} · ${project.year}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <ProjectRowActions
              project={project}
              canWrite={hasPermission(session, 'projects:write')}
            />
            <Link
              href="/gestion/planeacion/proyectos"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {project.deletedAt === null ? (
        <ProjectForm project={project} />
      ) : (
        <Alert variant="warning" title="Proyecto retirado">
          Restaura el proyecto para editar sus datos.
        </Alert>
      )}
    </div>
  )
}
