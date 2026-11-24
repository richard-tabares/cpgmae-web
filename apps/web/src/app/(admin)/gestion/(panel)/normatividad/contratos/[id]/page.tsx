import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { contractResponseSchema, type ContractType } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { ContractDocumentsManager } from '@/features/admin/contracts/contract-documents-manager'
import { ContractForm } from '@/features/admin/contracts/contract-form'
import { ContractRowActions } from '@/features/admin/contracts/contract-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar contrato — Panel administrativo CPGMAE',
}

const TYPE_LABELS: Record<ContractType, string> = {
  contrato: 'Contrato',
  convenio: 'Convenio',
}

export default async function EditContractPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'contracts:read')) {
    return <Alert variant="error" title="No tienes permisos para ver contratos." />
  }

  const { id } = await params
  const contract = await readAdminDetail(`/admin/contracts/${id}`, contractResponseSchema)
  if (contract === null) notFound()

  const canWrite = hasPermission(session, 'contracts:write') && contract.deletedAt === null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${TYPE_LABELS[contract.contractType]} ${contract.number}`}
        description={contract.object}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <ContractRowActions
              contract={contract}
              canWrite={hasPermission(session, 'contracts:write')}
            />
            <Link
              href="/gestion/normatividad/contratos"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {contract.deletedAt === null ? (
        <ContractForm contract={contract} />
      ) : (
        <Alert variant="warning" title="Contrato retirado">
          Restaura el contrato para editar sus datos y documentos.
        </Alert>
      )}

      <ContractDocumentsManager contract={contract} canWrite={canWrite} />
    </div>
  )
}
