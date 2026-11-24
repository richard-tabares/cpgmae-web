import type { Metadata } from 'next'
import { settingListResponseSchema } from '@cpgmae/contracts/content'
import { Alert } from '@/components/ui'
import { PageHeader } from '@/components/content/page-header'
import { SettingsForm } from '@/features/admin/settings/settings-form'
import { hasPermission } from '@/features/admin/permissions'
import { readAdmin } from '@/lib/api/admin'
import { requireAdminSession } from '@/lib/auth/guards'

export const metadata: Metadata = {
  title: 'Ajustes — Panel administrativo CPGMAE',
}

export default async function SettingsPage() {
  const session = await requireAdminSession()
  if (!hasPermission(session, 'settings:read')) {
    return <Alert variant="error" title="No tienes permisos para ver la configuración." />
  }

  const response = await readAdmin('/admin/settings', settingListResponseSchema)
  const settings = response?.data ?? []
  const canWrite = hasPermission(session, 'settings:write')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Ajustes"
        description="Configura los datos institucionales, contacto y comportamiento del portal."
      />
      {canWrite ? (
        <SettingsForm settings={settings} />
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar la configuración.
        </Alert>
      )}
    </div>
  )
}
