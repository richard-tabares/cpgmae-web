'use client'

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="es">
      <body>
        <main className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col items-center justify-center gap-4 p-6 text-center">
          <h1 className="font-heading text-h1 font-bold">Error del portal</h1>
          <p className="font-body text-body text-muted">
            No fue posible cargar el portal. Inténtalo de nuevo.
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded-md bg-action px-4 py-2 font-body text-body font-semibold text-inverse"
          >
            Reintentar
          </button>
        </main>
      </body>
    </html>
  )
}
