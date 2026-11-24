import type { Metadata } from 'next'
import Link from 'next/link'
import { PQRSD_STATUSES, PQRSD_TYPES, pqrsdReportResponseSchema } from '@cpgmae/contracts/pqrsd'
import {
  Alert,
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
import { buildPqrsdExportHref } from '@/features/admin/pqrsd/export'
import { PQRSD_STATUS_LABELS, PQRSD_TYPE_LABELS } from '@/features/admin/pqrsd/options'
import { summarizeTransparency } from '@/features/admin/reports/compliance'
import { LinkCheckerPanel } from '@/features/admin/reports/link-checker-panel'
import { readAdminOrNull } from '@/lib/api/admin'
import {
  getContracts,
  getDatasets,
  getDocuments,
  getNewsList,
  getNorms,
  getPages,
  getPlans,
  getProjects,
  getReports,
  getTransparency,
} from '@/lib/api/content'
import { requireAdminSession } from '@/lib/auth/guards'
import { formatDate, formatDateTime } from '@/lib/dates'

export const metadata: Metadata = {
  title: 'Reportes de cumplimiento — Panel administrativo CPGMAE',
}

type ContentRow = {
  label: string
  total: number
  latest: string | null
  href: string
}

export default async function ComplianceReportsPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'reports:read')) {
    return <Alert variant="error" title="No tienes permisos para ver los reportes." />
  }

  const [
    pages,
    news,
    documents,
    norms,
    contracts,
    plans,
    reports,
    projects,
    datasets,
    transparency,
    pqrsdResponse,
  ] = await Promise.all([
    getPages({ pageSize: 1 }),
    getNewsList({ pageSize: 1 }),
    getDocuments({ pageSize: 1 }),
    getNorms({ pageSize: 1 }),
    getContracts({ pageSize: 1 }),
    getPlans({ pageSize: 1 }),
    getReports({ pageSize: 1 }),
    getProjects({ pageSize: 1 }),
    getDatasets({ pageSize: 1 }),
    getTransparency().catch(() => []),
    hasPermission(session, 'pqrsd:read')
      ? readAdminOrNull('/admin/pqrsd/reports', pqrsdReportResponseSchema)
      : Promise.resolve(null),
  ])

  const contentRows: ContentRow[] = [
    {
      label: 'Páginas',
      total: pages.meta.total,
      latest: pages.data[0]?.updatedAt ?? null,
      href: '/gestion/contenido/paginas',
    },
    {
      label: 'Noticias',
      total: news.meta.total,
      latest: news.data[0]?.updatedAt ?? null,
      href: '/gestion/contenido/noticias',
    },
    {
      label: 'Documentos',
      total: documents.meta.total,
      latest: documents.data[0]?.updatedAt ?? null,
      href: '/gestion/contenido/documentos',
    },
    {
      label: 'Normas',
      total: norms.meta.total,
      latest: norms.data[0]?.updatedAt ?? null,
      href: '/gestion/normatividad/normas',
    },
    {
      label: 'Contratos',
      total: contracts.meta.total,
      latest: contracts.data[0]?.updatedAt ?? null,
      href: '/gestion/normatividad/contratos',
    },
    {
      label: 'Planes',
      total: plans.meta.total,
      latest: plans.data[0]?.updatedAt ?? null,
      href: '/gestion/planeacion/planes',
    },
    {
      label: 'Informes',
      total: reports.meta.total,
      latest: reports.data[0]?.updatedAt ?? null,
      href: '/gestion/planeacion/informes',
    },
    {
      label: 'Proyectos',
      total: projects.meta.total,
      latest: projects.data[0]?.updatedAt ?? null,
      href: '/gestion/planeacion/proyectos',
    },
    {
      label: 'Datasets',
      total: datasets.meta.total,
      latest: datasets.data[0]?.updatedAt ?? null,
      href: '/gestion/planeacion/datasets',
    },
  ]

  const publishedTotal = contentRows.reduce((sum, row) => sum + row.total, 0)
  const pqrsd = pqrsdResponse?.data ?? null
  const coverage = summarizeTransparency(transparency)
  const sectionsToReview = transparency.filter(
    (section) =>
      (!section.notApplicable && section.itemCount === 0) ||
      (section.notApplicable &&
        (section.justification === null || section.justification.trim().length === 0)),
  )
  const canExportPqrsd = hasPermission(session, 'pqrsd:export')

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Reportes de cumplimiento"
        description="Supervisa contenido publicado, PQRSD, enlaces internos y la cobertura de Transparencia."
        actions={
          <>
            <Link
              href="/gestion/pqrsd"
              className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
            >
              Abrir bandeja PQRSD
            </Link>
            {canExportPqrsd ? (
              <a
                href={buildPqrsdExportHref({})}
                className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-surface focus-visible:focus-ring"
              >
                Exportar PQRSD CSV
              </a>
            ) : null}
          </>
        }
      />

      <section aria-labelledby="resumen-cumplimiento" className="flex flex-col gap-4">
        <h2 id="resumen-cumplimiento" className="font-heading text-h2 font-bold text-foreground">
          Resumen
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <li className="flex flex-col gap-2 rounded-md border border-border bg-background p-4">
            <span className="font-body text-body font-semibold text-muted">
              Contenido publicado
            </span>
            <span className="font-heading text-display font-black text-foreground">
              {publishedTotal}
            </span>
            <span className="font-body text-body text-muted">
              {contentRows.length} tipos de contenido
            </span>
          </li>
          <li className="flex flex-col gap-2 rounded-md border border-border bg-background p-4">
            <span className="font-body text-body font-semibold text-muted">PQRSD</span>
            <span className="font-heading text-display font-black text-foreground">
              {pqrsd === null ? '—' : pqrsd.totals.total}
            </span>
            {pqrsd === null ? (
              <span className="font-body text-body text-muted">Sin acceso al reporte</span>
            ) : (
              <Badge variant={pqrsd.totals.overdue > 0 ? 'warning' : 'success'}>
                {pqrsd.totals.overdue} vencidas
              </Badge>
            )}
          </li>
          <li className="flex flex-col gap-2 rounded-md border border-border bg-background p-4">
            <span className="font-body text-body font-semibold text-muted">
              Cobertura de Transparencia
            </span>
            <span className="font-heading text-display font-black text-foreground">
              {coverage.percent}%
            </span>
            <span className="font-body text-body text-muted">
              {coverage.covered} de {coverage.total} secciones cubiertas
            </span>
          </li>
          <li className="flex flex-col gap-2 rounded-md border border-border bg-background p-4">
            <span className="font-body text-body font-semibold text-muted">Enlaces internos</span>
            <span className="font-heading text-h2 font-bold text-foreground">Bajo demanda</span>
            <span className="font-body text-body text-muted">
              Ejecuta la verificación para conocer el estado.
            </span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="contenido-publicado" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="contenido-publicado" className="font-heading text-h2 font-bold text-foreground">
            Contenido publicado
          </h2>
          <p className="font-body text-body text-muted">
            Totales visibles en el portal y última actualización registrada por tipo.
          </p>
        </div>
        <Table caption="Conteo de contenido publicado por tipo">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Publicados</TableHeaderCell>
              <TableHeaderCell>Última actualización</TableHeaderCell>
              <TableHeaderCell>Gestionar</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {contentRows.map((row) => (
              <TableRow key={row.label}>
                <TableCell>{row.label}</TableCell>
                <TableCell className="font-semibold">{row.total}</TableCell>
                <TableCell>{row.latest === null ? 'Sin registros' : formatDateTime(row.latest)}</TableCell>
                <TableCell>
                  <Link
                    href={row.href}
                    className="inline-flex min-h-11 items-center rounded-md px-2 py-1 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
                  >
                    Ver módulo
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section aria-labelledby="reporte-pqrsd" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="reporte-pqrsd" className="font-heading text-h2 font-bold text-foreground">
            PQRSD
          </h2>
          <p className="font-body text-body text-muted">
            Reporte agregado del periodo actual, vencimientos y tiempo medio de respuesta.
          </p>
        </div>
        {pqrsd === null ? (
          <Alert variant="info" title="Reporte PQRSD no disponible">
            Necesitas permiso para consultar PQRSD y ver sus indicadores agregados.
          </Alert>
        ) : (
          <>
            {pqrsd.totals.overdue > 0 ? (
              <Alert variant="warning" title={`${pqrsd.totals.overdue} PQRSD vencidas`}>
                Revisa la bandeja para responder o cerrar las solicitudes fuera de plazo.
              </Alert>
            ) : (
              <Alert variant="success" title="Sin PQRSD vencidas en el periodo">
                Todas las solicitudes del periodo están dentro del plazo o ya fueron atendidas.
              </Alert>
            )}
            <dl className="grid gap-3 rounded-md border border-border bg-background p-4 sm:grid-cols-3">
              <div>
                <dt className="font-body text-body font-semibold text-muted">Periodo</dt>
                <dd className="font-body text-body text-foreground">
                  {formatDate(pqrsd.from)} — {formatDate(pqrsd.to)}
                </dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">Total</dt>
                <dd className="font-body text-body text-foreground">{pqrsd.totals.total}</dd>
              </div>
              <div>
                <dt className="font-body text-body font-semibold text-muted">
                  Promedio de respuesta
                </dt>
                <dd className="font-body text-body text-foreground">
                  {pqrsd.averageBusinessDays === null
                    ? 'Sin respuestas'
                    : `${pqrsd.averageBusinessDays.toLocaleString('es-CO')} días hábiles`}
                </dd>
              </div>
            </dl>
            <div className="grid gap-6 lg:grid-cols-2">
              <Table caption="PQRSD por tipo">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Tipo</TableHeaderCell>
                    <TableHeaderCell>Total</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {PQRSD_TYPES.map((type) => (
                    <TableRow key={type}>
                      <TableCell>{PQRSD_TYPE_LABELS[type]}</TableCell>
                      <TableCell>{pqrsd.totals.byType[type] ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Table caption="PQRSD por estado">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>Total</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {PQRSD_STATUSES.map((status) => (
                    <TableRow key={status}>
                      <TableCell>{PQRSD_STATUS_LABELS[status]}</TableCell>
                      <TableCell>{pqrsd.totals.byStatus[status] ?? 0}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="font-body text-body text-muted">
              Generado el {formatDateTime(pqrsd.generatedAt)}.
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="cobertura-transparencia" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2
            id="cobertura-transparencia"
            className="font-heading text-h2 font-bold text-foreground"
          >
            Cobertura de Transparencia
          </h2>
          <p className="font-body text-body text-muted">
            Secciones con ítems publicados, sin ítems y marcadas como no aplica.
          </p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          <li className="rounded-md border border-border bg-background p-4">
            <p className="font-body text-body font-semibold text-muted">Con ítems o no aplica</p>
            <p className="font-heading text-h2 font-bold text-foreground">{coverage.covered}</p>
          </li>
          <li className="rounded-md border border-border bg-background p-4">
            <p className="font-body text-body font-semibold text-muted">Sin ítems</p>
            <p className="font-heading text-h2 font-bold text-foreground">{coverage.empty}</p>
          </li>
          <li className="rounded-md border border-border bg-background p-4">
            <p className="font-body text-body font-semibold text-muted">No aplica</p>
            <p className="font-heading text-h2 font-bold text-foreground">
              {coverage.notApplicable}
            </p>
          </li>
        </ul>
        {sectionsToReview.length === 0 ? (
          <Alert variant="success" title="Transparencia con cobertura completa">
            Todas las secciones tienen ítems o una justificación de no aplica.
          </Alert>
        ) : (
          <Alert variant="warning" title={`${sectionsToReview.length} secciones por revisar`}>
            <ul className="flex flex-col gap-1">
              {sectionsToReview.map((section) => (
                <li key={section.id}>
                  <Link
                    href={`/gestion/transparencia#seccion-${section.code}`}
                    className="font-semibold underline underline-offset-4 focus-visible:focus-ring"
                  >
                    {section.name}
                  </Link>{' '}
                  {section.notApplicable ? '(falta justificación)' : '(sin ítems)'}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        <Link
          href="/gestion/transparencia"
          className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
        >
          Gestionar Transparencia
        </Link>
      </section>

      <section aria-labelledby="enlaces-rotos" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="enlaces-rotos" className="font-heading text-h2 font-bold text-foreground">
            Enlaces rotos
          </h2>
          <p className="font-body text-body text-muted">
            Comprueba el sitemap y los enlaces internos del portal publicado.
          </p>
        </div>
        <LinkCheckerPanel />
      </section>
    </div>
  )
}
