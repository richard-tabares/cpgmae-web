import Link from 'next/link'
import type { Metadata } from 'next'
import type { Event, News, PublicSettings } from '@cpgmae/contracts/content'
import type { Contract, Dataset, Project } from '@cpgmae/contracts/mission'
import { ContentCard, ContentGrid } from '@/components/content/content-card'
import { MediaImage } from '@/components/content/media-image'
import { JsonLd } from '@/components/seo/json-ld'
import { EmptyState } from '@/components/ui/empty-state'
import { getLayoutData } from '@/features/layout/api'
import { getContracts, getDatasets, getEvents, getNewsList, getProjects } from '@/lib/api/content'
import { formatDate } from '@/lib/dates'
import { QUICK_LINKS } from '@/lib/navigation'
import { buildMetadata } from '@/lib/seo/metadata'
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo/json-ld'

export const metadata: Metadata = buildMetadata({
  title: 'Inicio',
  path: '/',
})

function fulfilled<T>(result: PromiseSettledResult<{ data: T[] }>): T[] {
  return result.status === 'fulfilled' ? result.value.data : []
}

function NewsBlock({ items }: { items: News[] }) {
  return (
    <section aria-labelledby="home-noticias" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="home-noticias" className="font-heading text-h2 font-bold text-foreground">
          Noticias
        </h2>
        <Link
          href="/noticias"
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Ver todas
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState
          title="Aún no hay noticias publicadas"
          description="Consulta más tarde."
          headingLevel={3}
        />
      ) : (
        <ContentGrid>
          {items.map((news) => (
            <ContentCard
              key={news.id}
              title={news.title}
              href={news.url}
              summary={news.excerpt}
              meta={
                <>
                  <time dateTime={news.publishedAt} className="font-body text-body text-muted">
                    {formatDate(news.publishedAt)}
                  </time>
                  {news.categories[0] === undefined ? null : (
                    <span className="font-body text-body text-muted">
                      {news.categories[0].name}
                    </span>
                  )}
                </>
              }
              image={<MediaImage mediaId={news.coverMediaId} alt={news.title} size={768} />}
            />
          ))}
        </ContentGrid>
      )}
    </section>
  )
}

function ProjectsBlock({ projects, contracts }: { projects: Project[]; contracts: Contract[] }) {
  const items = [
    ...projects.map((project) => ({
      id: project.id,
      title: project.name,
      href: project.url,
      summary: project.descriptionText,
      meta: project.status,
    })),
    ...contracts.map((contract) => ({
      id: contract.id,
      title: contract.object,
      href: contract.url,
      summary: `Contrato ${contract.number} con ${contract.contractor}`,
      meta: contract.status,
    })),
  ].slice(0, 3)

  return (
    <section aria-labelledby="home-proyectos" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="home-proyectos" className="font-heading text-h2 font-bold text-foreground">
          Proyectos y convenios
        </h2>
        <Link
          href="/planes-y-proyectos"
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Ver más
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState title="Aún no hay proyectos publicados" headingLevel={3} />
      ) : (
        <ContentGrid>
          {items.map((item) => (
            <ContentCard
              key={item.id}
              title={item.title}
              href={item.href}
              summary={item.summary}
              meta={<span className="font-body text-body text-muted">{item.meta}</span>}
            />
          ))}
        </ContentGrid>
      )}
    </section>
  )
}

function DatasetsBlock({ items }: { items: Dataset[] }) {
  return (
    <section aria-labelledby="home-datos" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="home-datos" className="font-heading text-h2 font-bold text-foreground">
          Datos abiertos
        </h2>
        <Link
          href="/datos-abiertos"
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Ver todos
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState title="Aún no hay datasets publicados" headingLevel={3} />
      ) : (
        <ContentGrid>
          {items.map((dataset) => (
            <ContentCard
              key={dataset.id}
              title={dataset.name}
              href={dataset.url}
              summary={dataset.description}
              meta={
                <span className="font-body text-body text-muted">{dataset.formats.join(', ')}</span>
              }
            />
          ))}
        </ContentGrid>
      )}
    </section>
  )
}

function EventsBlock({ items }: { items: Event[] }) {
  return (
    <section aria-labelledby="home-eventos" className="flex flex-col gap-4">
      <h2 id="home-eventos" className="font-heading text-h2 font-bold text-foreground">
        Calendario de actividades
      </h2>
      {items.length === 0 ? (
        <EmptyState title="No hay actividades próximas" headingLevel={3} />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((event) => (
            <li key={event.id} className="rounded-md border border-border bg-background p-4">
              <p className="font-body text-body text-muted">
                <time dateTime={event.startAt}>{formatDate(event.startAt)}</time>
              </p>
              <Link
                href={event.url}
                className="font-body text-body font-semibold text-link hover:underline"
              >
                {event.title}
              </Link>
              {event.location === null ? null : (
                <p className="font-body text-body text-muted">{event.location}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default async function HomePage() {
  const [layoutResult, newsResult, projectsResult, contractsResult, datasetsResult, eventsResult] =
    await Promise.allSettled([
      getLayoutData(),
      getNewsList({ pageSize: 3 }),
      getProjects({ pageSize: 3 }),
      getContracts({ contractType: 'convenio', pageSize: 3 }),
      getDatasets({ pageSize: 3 }),
      getEvents({ period: 'upcoming', pageSize: 4 }),
    ])

  const settings = layoutResult.status === 'fulfilled' ? layoutResult.value.settings : {}
  const news = fulfilled<News>(newsResult)
  const projects = fulfilled<Project>(projectsResult)
  const contracts = fulfilled<Contract>(contractsResult)
  const datasets = fulfilled<Dataset>(datasetsResult)
  const events = fulfilled<Event>(eventsResult)
  const siteSettings: PublicSettings = settings

  return (
    <div className="flex flex-col gap-12">
      <JsonLd data={organizationJsonLd(siteSettings)} />
      <JsonLd data={websiteJsonLd()} />

      <section className="grid gap-6 rounded-xl border border-border bg-surface p-6 md:grid-cols-[2fr_1fr] md:p-10">
        <div className="flex flex-col gap-4">
          <p className="font-body text-body font-semibold uppercase tracking-wide text-link">
            Corporación Centro Provincial de Gestión Minero Agroempresarial
          </p>
          <h1 className="font-heading text-display font-black text-foreground">
            Información pública al alcance de la ciudadanía
          </h1>
          <p className="max-w-measure font-body text-lead text-muted">
            Consulta la información institucional, los proyectos, la normatividad y los servicios de
            la entidad.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/pqrsd"
              className="inline-flex min-h-11 items-center rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse"
            >
              Radicar PQRSD
            </Link>
            <Link
              href="/transparencia"
              className="inline-flex min-h-11 items-center rounded-md border border-border-control px-4 py-2 font-body text-body font-semibold text-foreground hover:bg-background focus-visible:focus-ring"
            >
              Ir a Transparencia
            </Link>
          </div>
        </div>
        <nav aria-label="Accesos rápidos" className="grid gap-2 sm:grid-cols-2 md:grid-cols-1">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md border border-border bg-background px-4 py-3 font-body text-body font-semibold text-foreground hover:border-action focus-visible:focus-ring"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </section>

      <NewsBlock items={news} />
      <ProjectsBlock projects={projects} contracts={contracts} />
      <DatasetsBlock items={datasets} />
      <EventsBlock items={events} />
    </div>
  )
}
