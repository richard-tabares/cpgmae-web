import type { Metadata } from 'next'
import Link from 'next/link'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { hasAnyPermission } from '@/features/admin/permissions'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Participación — Panel administrativo CPGMAE',
}

const MANAGE_LINKS = [
  {
    href: '/gestion/contenido/paginas?section=participa',
    title: 'Páginas de participación',
    description: 'Edita las páginas de mecanismos, rendición de cuentas, informes y consultas.',
  },
  {
    href: '/gestion/contenido/eventos',
    title: 'Eventos y agenda',
    description: 'Publica encuentros, foros y espacios de participación ciudadana.',
  },
  {
    href: '/gestion/contenido/faqs',
    title: 'Preguntas frecuentes',
    description: 'Resuelve dudas recurrentes sobre trámites, servicios y participación.',
  },
  {
    href: '/gestion/contenido/documentos',
    title: 'Documentos',
    description: 'Publica actas, informes y soportes de los procesos participativos.',
  },
  {
    href: '/gestion/contenido/noticias',
    title: 'Noticias',
    description: 'Comunica convocatorias y resultados de participación.',
  },
] as const

const PUBLIC_LINKS = [
  { href: '/participa', label: 'Landing de Participa' },
  { href: '/participa/mecanismos', label: 'Mecanismos de participación' },
  { href: '/participa/rendicion-de-cuentas', label: 'Rendición de cuentas' },
  { href: '/participa/consultas-foros', label: 'Consultas y foros' },
  { href: '/participa/informes', label: 'Informes de participación' },
] as const

export default async function ParticipationPage() {
  const session = await requireAdminSession()
  if (
    !hasAnyPermission(session, [
      'pages:read',
      'events:read',
      'faqs:read',
      'documents:read',
      'news:read',
    ])
  ) {
    return <Alert variant="error" title="No tienes permisos para gestionar participación." />
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Participación"
        description="Los mecanismos de participación se operan con páginas, eventos, preguntas frecuentes, documentos y noticias existentes. No se crean estructuras nuevas."
      />

      <section aria-labelledby="gestionar-participacion" className="flex flex-col gap-4">
        <h2 id="gestionar-participacion" className="font-heading text-h2 font-bold text-foreground">
          Contenido que puedes gestionar
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {MANAGE_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex h-full flex-col gap-2 rounded-md border border-border bg-background p-4 shadow-sm hover:bg-surface focus-visible:focus-ring"
              >
                <span className="font-heading text-h3 font-bold text-foreground">
                  {item.title}
                </span>
                <span className="font-body text-body text-muted">{item.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="revisar-participacion" className="flex flex-col gap-4">
        <h2 id="revisar-participacion" className="font-heading text-h2 font-bold text-foreground">
          Revisar en el portal
        </h2>
        <ul className="flex flex-wrap gap-3">
          {PUBLIC_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-md border border-border-control bg-background px-4 py-2 font-body text-body font-semibold text-link hover:bg-surface focus-visible:focus-ring"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
