import Link from 'next/link'
import { EmptyState } from '@/components/ui/empty-state'

export default function PublicNotFound() {
  return (
    <div className="mx-auto max-w-measure">
      <EmptyState
        title="Página no encontrada"
        description="La dirección solicitada no existe o el contenido ya no está disponible."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/" className="font-body text-body font-semibold text-link hover:underline">Ir al inicio</Link>
            <Link href="/buscar" className="font-body text-body font-semibold text-link hover:underline">Buscar en el portal</Link>
          </div>
        }
      />
    </div>
  )
}
