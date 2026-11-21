import type { Metadata } from 'next'
import Link from 'next/link'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({ title: 'Galería', path: '/galeria' })

export default function GalleryLandingPage() {
  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Institucional', href: '/institucional' },
          { label: 'Galería' },
        ]}
      />
      <PageHeader
        title="Galería"
        description="Publicaciones institucionales y memorias fotográficas de la Corporación."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/galeria/publicaciones"
          className="rounded-md border border-border bg-background p-6 hover:border-action focus-visible:focus-ring"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Publicaciones</h2>
          <p className="font-body text-body text-muted">
            Cartillas, presentaciones y plegables de la entidad.
          </p>
        </Link>
        <Link
          href="/galeria/fotografias"
          className="rounded-md border border-border bg-background p-6 hover:border-action focus-visible:focus-ring"
        >
          <h2 className="font-heading text-h3 font-bold text-foreground">Fotografías</h2>
          <p className="font-body text-body text-muted">
            Álbumes de convenios, ferias, foros y talleres.
          </p>
        </Link>
      </div>
    </div>
  )
}
