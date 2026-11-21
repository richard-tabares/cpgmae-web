import Link from 'next/link'
import { EmptyState } from '@/components/ui/empty-state'

export default function ServiceErrorPage() {
  return (
    <div className="mx-auto max-w-measure">
      <EmptyState
        title="No fue posible resolver esta dirección"
        description="El servicio de redirecciones no está disponible en este momento. Inténtalo de nuevo."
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
