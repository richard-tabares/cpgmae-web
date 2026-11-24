import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { PageForm } from '@/features/admin/pages/page-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdminDetail } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Editar página — Panel administrativo CPGMAE',
}

export default async function EditPagePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'pages:write')) {
    return <Alert variant="error" title="No tienes permisos para editar páginas." />
  }

  const { id } = await params
  const page = await readAdminDetail(`/admin/pages/${id}`, pageResponseSchema)
  if (page === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={page.title}
        description="Edita el contenido y guarda los cambios."
        actions={
          <Link
            href="/gestion/contenido/paginas"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />
      <PageForm page={page} />
    </div>
  )
}
