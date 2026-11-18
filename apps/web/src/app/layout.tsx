import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'CPGMAE',
  description:
    'Portal institucional de la Corporación Centro Provincial de Gestión Minero Agroempresarial del Alto Nordeste Antioqueño.',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  )
}
