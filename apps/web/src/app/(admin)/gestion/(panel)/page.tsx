import type { Metadata } from 'next'
import Link from 'next/link'
import { auditListResponseSchema } from '@cpgmae/contracts/audit'
import { documentListResponseSchema } from '@cpgmae/contracts/content'
import { newsListResponseSchema } from '@cpgmae/contracts/content'
import { pageListResponseSchema } from '@cpgmae/contracts/content'
import { pqrsdReportResponseSchema } from '@cpgmae/contracts/pqrsd'
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminOrNull } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Panel administrativo — CPGMAE',
}

type StatCard = {
  label: string
  value: number | null
  href: string
  hint?: string
}

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default async function AdminHomePage() {
  const session = await requireAdminSession()

  const [pages, news, documents, pqrsd, audit] = await Promise.all([
    hasPermission(session, 'pages:read')
      ? readAdminOrNull('/admin/pages', pageListResponseSchema, { pageSize: 1 })
      : Promise.resolve(null),
    hasPermission(session, 'news:read')
      ? readAdminOrNull('/admin/news', newsListResponseSchema, { pageSize: 1 })
      : Promise.resolve(null),
    hasPermission(session, 'documents:read')
      ? readAdminOrNull('/admin/documents', documentListResponseSchema, { pageSize: 1 })
      : Promise.resolve(null),
    hasPermission(session, 'pqrsd:read')
      ? readAdminOrNull('/admin/pqrsd/reports', pqrsdReportResponseSchema)
      : Promise.resolve(null),
    hasPermission(session, 'audit:read')
      ? readAdminOrNull('/admin/audit', auditListResponseSchema, { pageSize: 5 })
      : Promise.resolve(null),
  ])

  const report = pqrsd?.data ?? null
  const cards: StatCard[] = [
    {
      label: 'Páginas',
      value: pages?.meta.total ?? null,
      href: '/gestion/contenido/paginas',
    },
    {
      label: 'Noticias',
      value: news?.meta.total ?? null,
      href: '/gestion/contenido/noticias',
    },
    {
      label: 'Documentos',
      value: documents?.meta.total ?? null,
      href: '/gestion/contenido/documentos',
    },
    {
      label: 'PQRSD abiertas',
      value:
        report === null
          ? null
          : (report.totals.byStatus.radicada ?? 0) +
            (report.totals.byStatus.asignada ?? 0) +
            (report.totals.byStatus.en_tramite ?? 0),
      href: '/gestion/pqrsd',
      hint: report === null ? undefined : `${report.totals.overdue} vencidas`,
    },
  ]

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Panel administrativo"
        description={`Sesión activa de ${session.user.name}. Desde aquí puedes operar el contenido y el cumplimiento del portal.`}
      />

      <section aria-labelledby="resumen-titulo" className="flex flex-col gap-4">
        <h2 id="resumen-titulo" className="font-heading text-h2 font-bold text-foreground">
          Resumen
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <li key={card.label}>
              <Link
                href={card.href}
                className="flex h-full flex-col gap-2 rounded-md border border-border bg-background p-4 shadow-sm transition duration-fast ease-standard hover:bg-surface focus-visible:focus-ring"
              >
                <span className="font-body text-body font-semibold text-muted">{card.label}</span>
                <span className="font-heading text-display font-black text-foreground">
                  {card.value ?? '—'}
                </span>
                {card.hint === undefined ? null : <Badge variant="warning">{card.hint}</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="accesos-titulo" className="flex flex-col gap-4">
        <h2 id="accesos-titulo" className="font-heading text-h2 font-bold text-foreground">
          Accesos rápidos
        </h2>
        <ul className="flex flex-wrap gap-3">
          {hasPermission(session, 'pages:write') ? (
            <li>
              <Link
                href="/gestion/contenido/paginas/nueva"
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
              >
                Nueva página
              </Link>
            </li>
          ) : null}
          {hasPermission(session, 'news:write') ? (
            <li>
              <Link
                href="/gestion/contenido/noticias/nueva"
                className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
              >
                Nueva noticia
              </Link>
            </li>
          ) : null}
          {hasPermission(session, 'pqrsd:read') ? (
            <li>
              <Link
                href="/gestion/pqrsd"
                className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
              >
                Ver bandeja PQRSD
              </Link>
            </li>
          ) : null}
        </ul>
      </section>

      {audit !== null && audit.data.length > 0 ? (
        <section aria-labelledby="auditoria-titulo" className="flex flex-col gap-4">
          <h2 id="auditoria-titulo" className="font-heading text-h2 font-bold text-foreground">
            Actividad reciente
          </h2>
          <Table caption="Últimos eventos de auditoría">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Acción</TableHeaderCell>
                <TableHeaderCell>Entidad</TableHeaderCell>
                <TableHeaderCell>Fecha</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {audit.data.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>{event.action}</TableCell>
                  <TableCell>{event.entityType}</TableCell>
                  <TableCell>{dateFormatter.format(new Date(event.createdAt))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Link
            href="/gestion/auditoria"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Ver toda la auditoría
          </Link>
        </section>
      ) : null}
    </div>
  )
}
