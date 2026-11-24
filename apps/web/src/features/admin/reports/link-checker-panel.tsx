'use client'

import { useState } from 'react'
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { formatDateTime } from '@/lib/dates'
import { linkCheckResultSchema, type LinkCheckResult } from './link-checker'

type ErrorBody = { error?: { message?: unknown } }

function statusLabel(status: number): string {
  return status === 0 ? 'Sin respuesta' : String(status)
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as ErrorBody
    const message = body.error?.message
    if (typeof message === 'string' && message.length > 0) return message
  } catch {
    return 'No fue posible verificar los enlaces. Revisa la conexión e inténtalo de nuevo.'
  }
  return 'No fue posible verificar los enlaces. Revisa la conexión e inténtalo de nuevo.'
}

export function LinkCheckerPanel() {
  const [result, setResult] = useState<LinkCheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [working, setWorking] = useState(false)

  async function verify() {
    setWorking(true)
    setError(null)
    setResult(null)
    try {
      const response = await fetch('/gestion/reportes/enlaces', {
        method: 'POST',
        credentials: 'include',
        headers: { accept: 'application/json' },
      })
      if (!response.ok) {
        setError(await readErrorMessage(response))
        return
      }
      const parsed = linkCheckResultSchema.safeParse(await response.json())
      if (!parsed.success) {
        setError('El verificador devolvió una respuesta inesperada. Inténtalo de nuevo.')
        return
      }
      setResult(parsed.data)
    } catch {
      setError('No fue posible conectar con el verificador. Revisa la conexión e inténtalo de nuevo.')
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-measure font-body text-body text-muted">
          Revisa el sitemap y los enlaces internos del portal. La verificación se ejecuta en el
          servidor para evitar problemas de CORS.
        </p>
        <Button onClick={() => void verify()} isLoading={working} loadingLabel="Verificando">
          Verificar enlaces
        </Button>
      </div>

      {error === null ? null : (
        <Alert
          variant="error"
          title="Falló la verificación"
          action={
            <Button variant="secondary" onClick={() => void verify()} isLoading={working}>
              Reintentar
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {result === null ? null : result.brokenLinks.length === 0 ? (
        <Alert variant="success" title="Conformidad: no hay enlaces rotos">
          Se revisaron {result.pagesScanned} páginas del sitemap y {result.linksChecked} enlaces
          internos el {formatDateTime(result.finishedAt)}.
        </Alert>
      ) : (
        <div className="flex flex-col gap-3">
          <Alert variant="warning" title={`${result.brokenLinks.length} enlaces rotos`}>
            Se revisaron {result.pagesScanned} páginas del sitemap y {result.linksChecked} enlaces
            internos el {formatDateTime(result.finishedAt)}.
          </Alert>
          <Table caption="Enlaces rotos detectados">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Origen</TableHeaderCell>
                <TableHeaderCell>Destino</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {result.brokenLinks.map((link) => (
                <TableRow key={`${link.from}-${link.to}-${link.status}`}>
                  <TableCell className="break-all">{link.from}</TableCell>
                  <TableCell className="break-all">{link.to}</TableCell>
                  <TableCell>
                    <span className="font-semibold">{statusLabel(link.status)}</span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
