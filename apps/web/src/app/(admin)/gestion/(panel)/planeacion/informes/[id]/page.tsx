import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { reportResponseSchema } from '@cpgmae/contracts/mission'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { ReportForm } from '@/features/admin/reports/report-form'
import { ReportRowActions } from '@/features/admin/reports/report-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar informe — Panel administrativo CPGMAE',
}

export default async function EditReportPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'reports:read')) {
    return <Alert variant="error" title="No tienes permisos para ver informes." />
  }

  const { id } = await params
  const report = await readAdminDetail(`/admin/reports/${id}`, reportResponseSchema)
  if (report === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={report.title}
        description={`${report.period === null ? report.type : `${report.type} · ${report.period}`} · ${report.year}`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <ReportRowActions report={report} canWrite={hasPermission(session, 'reports:write')} />
            <Link
              href="/gestion/planeacion/informes"
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              Volver al listado
            </Link>
          </div>
        }
      />

      {report.deletedAt === null ? (
        <ReportForm report={report} />
      ) : (
        <Alert variant="warning" title="Informe retirado">
          Restaura el informe para editar sus datos.
        </Alert>
      )}
    </div>
  )
}
