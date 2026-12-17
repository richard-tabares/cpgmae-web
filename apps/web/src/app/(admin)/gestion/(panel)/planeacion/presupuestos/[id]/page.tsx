import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { budgetResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { BudgetForm } from '@/features/admin/budgets/budget-form'
import { BudgetRowActions } from '@/features/admin/budgets/budget-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar presupuesto — Panel administrativo CPGMAE',
}

export default async function EditBudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'budgets:read')) {
    return <Alert variant="error" title="No tienes permisos para ver presupuestos." />
  }

  const { id } = await params
  const budget = await readAdminDetail(`/admin/budgets/${id}`, budgetResponseSchema)
  if (budget === null) notFound()
  const canWrite = hasPermission(session, 'budgets:write')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`Presupuesto ${budget.year}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <BudgetRowActions budget={budget} canWrite={canWrite} />
            <Link
              href="/gestion/planeacion/presupuestos"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {budget.deletedAt === null ? (
        <BudgetForm budget={budget} />
      ) : (
        <Alert variant="warning" title="Presupuesto retirado">
          Restaura el presupuesto para editar sus datos.
        </Alert>
      )}
    </div>
  )
}
