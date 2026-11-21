'use client'

import Link from 'next/link'
import { ErrorState } from '@/components/ui/error-state'

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-measure">
      <ErrorState
        title="No fue posible cargar esta página"
        description="Ocurrió un error al consultar la información. Inténtalo de nuevo."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reset} className="min-h-11 rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse hover:bg-action-hover focus-visible:focus-ring-inverse">
              Reintentar
            </button>
            <Link href="/" className="inline-flex min-h-11 items-center font-body text-body font-semibold text-link hover:underline">Ir al inicio</Link>
          </div>
        }
      />
    </div>
  )
}
