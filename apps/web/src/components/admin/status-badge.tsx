import { Badge } from '@/components/ui'

export function StatusBadge({
  status,
  deleted = false,
}: {
  status?: 'published' | 'scheduled'
  deleted?: boolean
}) {
  if (deleted) {
    return <Badge variant="error">Retirada</Badge>
  }
  if (status === 'scheduled') {
    return <Badge variant="warning">Programada</Badge>
  }
  return <Badge variant="success">Publicada</Badge>
}
