import type { Metadata } from 'next'
import Link from 'next/link'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { PageForm } from '@/features/admin/pages/page-form'
import { hasPermission } from '@/features/admin/permissions'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Nueva página — Panel administrativo CPGMAE',
}

export default async function NewPagePage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'pages:write')) {
    return <Alert variant="error" title="No tienes permisos para crear páginas." />
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Nueva página"
        description="Completa el contenido y guarda para publicar o programar."
        actions={
          <Link
            href="/gestion/contenido/paginas"
            className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
          >
            Volver al listado
          </Link>
        }
      />
      <PageForm />
    </div>
  )
}
