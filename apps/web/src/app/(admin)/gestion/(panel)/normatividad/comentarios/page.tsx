import type { Metadata } from 'next'
import {
  NORM_COMMENT_STATUSES,
  normCommentListResponseSchema,
  normListResponseSchema,
  type Norm,
  type NormComment,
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
import { NormCommentRowActions } from '@/features/admin/norms/norm-comment-row-actions'
import { NormProjectForm } from '@/features/admin/norms/norm-project-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Proyectos normativos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/normatividad/comentarios'

type NormCommentStatus = (typeof NORM_COMMENT_STATUSES)[number]

const STATUS_LABELS: Record<NormCommentStatus, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' })

function statusVariant(status: NormCommentStatus) {
  if (status === 'aprobado') return 'success' as const
  if (status === 'rechazado') return 'error' as const
  return 'warning' as const
}

function normLabel(norm: Norm | undefined): string {
  if (norm === undefined) return '—'
  return `${norm.number} de ${norm.year} · ${norm.epigraph}`
}

function CommentSummary({ comment }: { comment: NormComment }) {
  if (comment.commentType === 'proyecto_normativo') {
    return (
      <div className="flex flex-col">
        <span className="font-semibold">{comment.title ?? 'Proyecto normativo'}</span>
        <span className="line-clamp-2 text-muted">{comment.body}</span>
      </div>
    )
  }
  return (
    <div className="flex flex-col">
      <span className="line-clamp-2">{comment.body}</span>
      {comment.title === null ? null : (
        <span className="line-clamp-1 text-muted">{comment.title}</span>
      )}
    </div>
  )
}

export default async function NormCommentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'norms:read')) {
    return <Alert variant="error" title="No tienes permisos para ver proyectos normativos." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const status = readParam(params.status)
  const normId = readParam(params.normId)
  const canWrite = hasPermission(session, 'norms:write')

  const [commentsResponse, normsResponse] = await Promise.all([
    readAdmin('/admin/norms/comments', normCommentListResponseSchema, {
      page,
      pageSize: 20,
      status,
      normId,
    }),
    readAdmin('/admin/norms', normListResponseSchema, { page: 1, pageSize: 100 }),
  ])
  const items = commentsResponse?.data ?? []
  const meta = commentsResponse?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }
  const norms = normsResponse?.data ?? []
  const normsById = new Map(norms.map((norm) => [norm.id, norm]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Proyectos normativos"
        description="Publica proyectos para comentarios ciudadanos y modera los comentarios pendientes."
      />

      {canWrite ? (
        <section aria-labelledby="nuevo-proyecto" className="flex flex-col gap-3">
          <h2 id="nuevo-proyecto" className="font-heading text-h3 font-bold text-foreground">
            Nuevo proyecto normativo
          </h2>
          <NormProjectForm norms={norms} />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para crear proyectos ni moderar comentarios.
        </Alert>
      )}

      <ListFilters
        action={BASE_PATH}
        resetHref={BASE_PATH}
        fields={[
          {
            kind: 'select',
            name: 'status',
            label: 'Estado',
            defaultValue: status ?? '',
            options: [
              { value: '', label: 'Todos' },
              ...NORM_COMMENT_STATUSES.map((value) => ({
                value,
                label: STATUS_LABELS[value],
              })),
            ],
          },
          {
            kind: 'select',
            name: 'normId',
            label: 'Norma',
            defaultValue: normId ?? '',
            options: [
              { value: '', label: 'Todas' },
              ...norms.map((norm) => ({ value: norm.id, label: normLabel(norm) })),
            ],
          },
        ]}
      />

      <p className="font-body text-body text-muted">
        {meta.total} {meta.total === 1 ? 'registro' : 'registros'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay proyectos ni comentarios"
          description="Publica un proyecto normativo o espera comentarios ciudadanos."
        />
      ) : (
        <Table caption="Proyectos y comentarios normativos">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Contenido</TableHeaderCell>
              <TableHeaderCell>Norma</TableHeaderCell>
              <TableHeaderCell>Autor</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Fecha</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <CommentSummary comment={item} />
                </TableCell>
                <TableCell>{normLabel(item.normId === null ? undefined : normsById.get(item.normId))}</TableCell>
                <TableCell>
                  {item.commentType === 'proyecto_normativo'
                    ? '—'
                    : (item.authorName ?? 'Ciudadanía')}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant={statusVariant(item.status)}>
                      {STATUS_LABELS[item.status]}
                    </Badge>
                    {item.commentType === 'proyecto_normativo' ? (
                      <Badge variant="info">Proyecto</Badge>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>{dateFormatter.format(new Date(item.createdAt))}</TableCell>
                <TableCell>
                  <NormCommentRowActions comment={item} canWrite={canWrite} />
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
