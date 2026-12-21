import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { planResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { PlanForm } from '@/features/admin/plans/plan-form'
import { PlanRowActions } from '@/features/admin/plans/plan-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar plan — Panel administrativo CPGMAE',
}

export default async function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'plans:read')) {
    return <Alert variant="error" title="No tienes permisos para ver planes." />
  }

  const { id } = await params
  const plan = await readAdminDetail(`/admin/plans/${id}`, planResponseSchema)
  if (plan === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={plan.name}
        description={`${plan.type} · ${plan.period} · ${plan.year}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <PlanRowActions plan={plan} canWrite={hasPermission(session, 'plans:write')} />
            <Link
              href="/gestion/planeacion/planes"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {plan.deletedAt === null ? (
        <PlanForm plan={plan} />
      ) : (
        <Alert variant="warning" title="Plan retirado">
          Restaura el plan para editar sus datos.
        </Alert>
      )}
    </div>
  )
}
