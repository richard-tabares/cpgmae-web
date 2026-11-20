import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast'
import { lato, sourceSans } from './fonts'
import '@/styles/globals.css'

export const metadata: Metadata = {
  title: 'CPGMAE',
  description:
    'Portal institucional de la Corporación Centro Provincial de Gestión Minero Agroempresarial del Alto Nordeste Antioqueño.',
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="es" className={`${sourceSans.variable} ${lato.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}
