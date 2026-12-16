import type { Metadata } from 'next'
import { eventListResponseSchema, type Event } from '@cpgmae/contracts/content'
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
import { EventForm } from '@/features/admin/events/event-form'
import { EventRowActions } from '@/features/admin/events/event-row-actions'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { buildListHref, parsePage, readBool, readParam, type SearchParams } from '@/lib/admin/url'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Eventos — Panel administrativo CPGMAE',
}

const BASE_PATH = '/gestion/contenido/eventos'

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function EventBadge({ event }: { event: Event }) {
  if (event.deletedAt !== null) return <Badge variant="error">Retirado</Badge>
  if (event.status === 'upcoming') return <Badge variant="info">Próximo</Badge>
  if (event.status === 'ongoing') return <Badge variant="success">En curso</Badge>
  return <Badge variant="neutral">Pasado</Badge>
}

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'events:read')) {
    return <Alert variant="error" title="No tienes permisos para ver eventos." />
  }

  const params = await searchParams
  const page = parsePage(params.page)
  const q = readParam(params.q)
  const period = readParam(params.period)
  const includeDeleted = readBool(params.includeDeleted)
  const canWrite = hasPermission(session, 'events:write')
  const canPurge = hasPermission(session, 'system:all')

  const response = await readAdmin('/admin/events', eventListResponseSchema, {
    page,
    pageSize: 20,
    q,
    period,
    includeDeleted: includeDeleted || undefined,
  })
  const items = response?.data ?? []
  const meta = response?.meta ?? { page: 1, pageSize: 20, total: 0, totalPages: 0 }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Eventos" description="Administra la agenda de eventos del portal." />

      {canWrite ? (
        <section aria-labelledby="nuevo-evento" className="flex flex-col gap-3">
          <h2 id="nuevo-evento" className="font-heading text-h3 font-bold text-foreground">
            Nuevo evento
          </h2>
          <EventForm />
        </section>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar eventos.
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
            placeholder: 'Título del evento',
            defaultValue: q,
          },
          {
            kind: 'select',
            name: 'period',
            label: 'Periodo',
            defaultValue: period ?? '',
            options: [
              { value: '', label: 'Todos' },
              { value: 'upcoming', label: 'Próximos' },
              { value: 'past', label: 'Pasados' },
            ],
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
        {meta.total} {meta.total === 1 ? 'evento' : 'eventos'}
      </p>

      {items.length === 0 ? (
        <EmptyState
          title="No hay eventos"
          description="Crea el primer evento para la agenda del portal."
        />
      ) : (
        <Table caption="Listado de eventos">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Evento</TableHeaderCell>
              <TableHeaderCell>Inicio</TableHeaderCell>
              <TableHeaderCell>Fin</TableHeaderCell>
              <TableHeaderCell>Lugar</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell>Acciones</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <span className="font-semibold">{item.title}</span>
                  <span className="block text-muted">{item.slug}</span>
                </TableCell>
                <TableCell>{dateFormatter.format(new Date(item.startAt))}</TableCell>
                <TableCell>
                  {item.endAt === null ? '—' : dateFormatter.format(new Date(item.endAt))}
                </TableCell>
                <TableCell>{item.location ?? '—'}</TableCell>
                <TableCell>
                  <EventBadge event={item} />
                </TableCell>
                <TableCell>
                  <EventRowActions event={item} canWrite={canWrite} canPurge={canPurge} />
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
