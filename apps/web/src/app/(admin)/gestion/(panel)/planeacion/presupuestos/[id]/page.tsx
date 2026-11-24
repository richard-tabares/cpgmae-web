import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { budgetResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { BudgetForm } from '@/features/admin/budgets/budget-form'
import { BudgetItemsManager } from '@/features/admin/budgets/budget-items-manager'
import { BudgetRowActions } from '@/features/admin/budgets/budget-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatCurrency } from '@/lib/format'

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
        description={`Aprobado: ${formatCurrency(budget.approvedTotal)} · Ejecutado: ${formatCurrency(budget.executedTotal)}`}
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
        <>
          <BudgetForm budget={budget} />
          <section aria-labelledby="rubros-presupuesto" className="flex flex-col gap-3">
            <h2 id="rubros-presupuesto" className="font-heading text-h3 font-bold text-foreground">
              Rubros
            </h2>
            <BudgetItemsManager budget={budget} canWrite={canWrite} />
          </section>
        </>
      ) : (
        <Alert variant="warning" title="Presupuesto retirado">
          Restaura el presupuesto para editar sus datos y rubros.
        </Alert>
      )}
    </div>
  )
}
