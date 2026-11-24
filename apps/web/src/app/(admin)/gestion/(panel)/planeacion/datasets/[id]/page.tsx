import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { datasetResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { DatasetForm } from '@/features/admin/datasets/dataset-form'
import { DatasetResourcesManager } from '@/features/admin/datasets/dataset-resources-manager'
import { DatasetRowActions } from '@/features/admin/datasets/dataset-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar dataset — Panel administrativo CPGMAE',
}

export default async function EditDatasetPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'datasets:read')) {
    return <Alert variant="error" title="No tienes permisos para ver datasets." />
  }

  const { id } = await params
  const dataset = await readAdminDetail(`/admin/datasets/${id}`, datasetResponseSchema)
  if (dataset === null) notFound()
  const canWrite = hasPermission(session, 'datasets:write')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={dataset.name}
        description={`${dataset.formats.join(', ')} · ${dataset.license}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <DatasetRowActions dataset={dataset} canWrite={canWrite} />
            <Link
              href="/gestion/planeacion/datasets"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {dataset.deletedAt === null ? (
        <>
          <DatasetForm dataset={dataset} />
          <section aria-labelledby="recursos-dataset" className="flex flex-col gap-3">
            <h2 id="recursos-dataset" className="font-heading text-h3 font-bold text-foreground">
              Recursos
            </h2>
            <DatasetResourcesManager dataset={dataset} canWrite={canWrite} />
          </section>
        </>
      ) : (
        <Alert variant="warning" title="Dataset retirado">
          Restaura el dataset para editar sus datos y recursos.
        </Alert>
      )}
    </div>
  )
}
