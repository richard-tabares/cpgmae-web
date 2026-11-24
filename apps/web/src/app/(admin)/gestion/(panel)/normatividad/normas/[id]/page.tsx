import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { normResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { NormForm } from '@/features/admin/norms/norm-form'
import { NormRowActions } from '@/features/admin/norms/norm-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar norma — Panel administrativo CPGMAE',
}

export default async function EditNormPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'norms:read')) {
    return <Alert variant="error" title="No tienes permisos para ver normas." />
  }

  const { id } = await params
  const norm = await readAdminDetail(`/admin/norms/${id}`, normResponseSchema)
  if (norm === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={norm.epigraph}
        description={`${norm.type} ${norm.number} de ${norm.year} · ${norm.issuingEntity}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <NormRowActions norm={norm} canWrite={hasPermission(session, 'norms:write')} />
            <Link
              href="/gestion/normatividad/normas"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {norm.deletedAt === null ? (
        <NormForm norm={norm} />
      ) : (
        <Alert variant="warning" title="Norma retirada">
          Restaura la norma para editar sus datos.
        </Alert>
      )}
    </div>
  )
}
