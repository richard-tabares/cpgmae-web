import type { Metadata } from 'next'
import {
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  contractListResponseSchema,
  type Contract,
  type ContractStatus,
  type ContractType,
} from '@cpgmae/contracts/mission'
import {
  Alert,
  Badge,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { ListFilters } from '@/components/admin/list-filters'
import { PageHeader } from '@/components/content/page-header'
import { Pagination } from '@/components/content/pagination'
import { ContractForm } from '@/features/admin/contracts/contract-form'
import { ContractRowActions } from '@/features/admin/contracts/contract-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Contratos y convenios — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/normatividad/contratos'

const TYPE_LABELS: Record<ContractType, string> = {
  contrato: 'Contrato',
  convenio: 'Convenio',
}

const STATUS_LABELS: Record<ContractStatus, string> = {
  celebrado: 'Celebrado',
  en_ejecucion: 'En ejecución',
  terminado: 'Terminado',
  liquidado: 'Liquidado',
  otro: 'Otro',
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })
const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 2,
})

function statusVariant(contract: Contract) {
  if (contract.deletedAt !== null) return 'error' as const
  if (contract.status === 'en_ejecucion') return 'success' as const
  if (contract.status === 'celebrado') return 'info' as const
  if (contract.status === 'otro') return 'warning' as const
  return 'neutral' as const
}

function formatValue(value: string): string {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? currencyFormatter.format(parsed) : value
}

function formatDate(value: string | null): string {
  if (value === null) return '—'
  return dateFormatter.format(new Date(value))
}

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'contracts:read')) {
    return <Alert variant="error" title="No tienes permisos para ver contratos." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const contractType = readParam(params.contractType)
  const status = readParam(params.status)
  const dateFromParam = readParam(params.dateFrom)
  const dateToParam = readParam(params.dateTo)
  const dateFrom =
    dateFromParam !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(dateFromParam)
      ? dateFromParam
      : undefined
  const dateTo =
    dateToParam !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(dateToParam) ? dateToParam : undefined
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'contracts:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/contracts', contractListResponseSchema, {
    page,
    pageSize: 20,
    q,
    contractType,
    status,
    dateFrom,
    dateTo,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Contratos y convenios"
        description="Administra la contratación publicada en el portal."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-contrato" className="flex flex-col gap-3">
          <h2 id="nuevo-contrato" className="font-heading text-h3 font-bold text-foreground">
            Nuevo contrato o convenio
          </h2>
          <ContractForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar contratos.
        </Alert>
      )}

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'search',
            name: 'q',
            label: 'Buscar',
            placeholder: 'Número, objeto o contratista',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'contractType',
            label: 'Tipo',
            defaultValue: contractType ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...CONTRACT_TYPES.map((value) => ({ value, label: TYPE_LABELS[value] })),
            ],
          },
          {
            kind: 'select',
            name: 'status',
            label: 'Estado',
            defaultValue: status ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...CONTRACT_STATUSES.map((value) => ({ value, label: STATUS_LABELS[value] })),
            ],
          },
          {
            kind: 'search',
            name: 'dateFrom',
            label: 'Desde',
            placeholder: 'AAAA-MM-DD',
            defaultValue: dateFromParam,
          },
          {
            kind: 'search',
            name: 'dateTo',
            label: 'Hasta',
            placeholder: 'AAAA-MM-DD',
            defaultValue: dateToParam,
          },
          {
            kind: 'checkbox',
            name: 'includeDeleted',
            label: 'Incluir retirados',
            defaultChecked: includeDeleted,
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'contrato' : 'contratos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay contratos"
          description="Crea el primer contrato o convenio para publicarlo en el portal."
        />
      ) : (
        <Table caption="Listado de contratos y convenios">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Contrato</TableHeaderCell>
              <TableHeaderCell>Contratista</TableHeaderCell>
              <TableHeaderCell>Valor</TableHeaderCell>
              <TableHeaderCell>Fechas</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">
                    {TYPE_LABELS[item.contractType]} {item.number}
                  </span>
                  <span className="line-clamp-2 block text-muted">{item.object}</span>
                </TableCell>
                <TableCell>{item.contractor}</TableCell>
                <TableCell>{formatValue(item.value)}</TableCell>
                <TableCell>
                  {formatDate(item.startDate)} — {formatDate(item.endDate)}
                </TableCell>
                <TableCell>
                  <Badge variant={statusVariant(item)}>
                    {item.deletedAt === null ? STATUS_LABELS[item.status] : 'Retirado'}
                  </Badge>
                </TableCell>
                <TableCell>
                  <ContractRowActions contract={item} canWrite={canWrite} canPurge={canPurge} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={meta.page}
        totalPages={meta.totalPages}
        buildHref={(nextPage) => buildListHref(BASE_PATH, params, nextPage)}
      />
    </div>
  )
}
