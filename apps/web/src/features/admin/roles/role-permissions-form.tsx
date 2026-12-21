'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import type { Permission } from '@cpgmae/contracts/rbac'
import { Alert, Button, Checkbox, CheckboxGroup, useToast } from '@/components/ui'
import { adminMutateVoid } from '@/features/admin/client'
import { toUserMessage } from '@/lib/api/errors'

const RESOURCE_LABELS: Record<string, string> = {
  pages: 'Páginas',
  news: 'Noticias',
  media: 'Medios',
  galleries: 'Galerías',
  events: 'Eventos',
  faqs: 'Preguntas frecuentes',
  directories: 'Directorio institucional',
  menus: 'Menús',
  settings: 'Ajustes',
  redirects: 'Redirecciones',
  norms: 'Normas',
  contracts: 'Contratos',
  plans: 'Planes',
  budgets: 'Presupuestos',
  reports: 'Informes y reportes',
  projects: 'Proyectos',
  datasets: 'Datos abiertos',
  users: 'Usuarios',
  roles: 'Roles',
  permissions: 'Permisos',
  audit: 'Auditoría',
  pqrsd: 'PQRSD',
  transparency: 'Transparencia',
  system: 'Sistema',
}

export function RolePermissionsForm({
  roleId,
  permissions,
  selectedIds,
  canWrite,
}: {
  roleId: string
  permissions: Permission[]
  selectedIds: string[]
  canWrite: boolean
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [selected, setSelected] = useState(selectedIds)
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const groups = useMemo(() => {
    const byResource = new Map<string, Permission[]>()
    for (const permission of permissions) {
      const current = byResource.get(permission.resource) ?? []
      current.push(permission)
      byResource.set(permission.resource, current)
    }
    return [...byResource.entries()].sort(([left], [right]) => left.localeCompare(right))
  }, [permissions])

  function toggle(permissionId: string) {
    setSelected((current) =>
      current.includes(permissionId)
        ? current.filter((value) => value !== permissionId)
        : [...current, permissionId],
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    try {
      setLoading(true)
      await adminMutateVoid((api, headers) =>
        api.put(`/admin/roles/${roleId}/permissions`, { permissionIds: selected }, z.unknown(), {
          headers,
        }),
      )
      toast({ title: 'Permisos actualizados', variant: 'success' })
      router.refresh()
    } catch (error) {
      setFormError(toUserMessage(error))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex flex-col gap-4">
      {formError === null ? null : <Alert variant="error" title={formError} />}
      {permissions.length === 0 ? (
        <Alert variant="warning" title="No hay permisos registrados">
          Ejecuta el seed de permisos para asignarlos a los roles.
        </Alert>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {groups.map(([resource, items]) => (
            <CheckboxGroup
              key={resource}
              legend={RESOURCE_LABELS[resource] ?? resource}
              className="rounded-md border border-border bg-background p-4"
            >
              <div className="flex flex-col gap-2">
                {items.map((permission) => (
                  <Checkbox
                    key={permission.id}
                    label={permission.key}
                    description={permission.description ?? undefined}
                    checked={selected.includes(permission.id)}
                    disabled={!canWrite}
                    onChange={() => toggle(permission.id)}
                  />
                ))}
              </div>
            </CheckboxGroup>
          ))}
        </div>
      )}
      {canWrite ? (
        <Button type="submit" isLoading={loading} loadingLabel="Guardando">
          Guardar permisos
        </Button>
      ) : (
        <Alert variant="info" title="Solo lectura">
          No tienes permiso para modificar los permisos del rol.
        </Alert>
      )}
    </form>
  )
}
