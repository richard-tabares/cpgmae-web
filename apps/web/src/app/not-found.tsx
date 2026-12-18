import Link from 'next/link'
import { PublicShellFromApi } from '@/components/layout/public-shell'
import { EmptyState } from '@/components/ui/empty-state'

export default function RootNotFound() {
  return (
    <PublicShellFromApi>
      <div className="w-full">
        <EmptyState
          title="Página no encontrada"
          description="La dirección solicitada no existe o el contenido ya no está disponible."
          action={
            <Link href="/" className="font-body text-body font-semibold text-link hover:underline">
              Ir al inicio
            </Link>
          }
        />
      </div>
    </PublicShellFromApi>
  )
}
