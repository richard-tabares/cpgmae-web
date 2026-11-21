import {
  pqrsdPublicResponseSchema,
  pqrsdReceiptResponseSchema,
  type PqrsdPublicRequest,
  type PqrsdReceipt,
} from '@cpgmae/contracts/pqrsd'
import { createBrowserApi } from '@/lib/api/client'
import { csrfHeaders, getCsrfToken } from '@/lib/api/csrf'

export type PqrsdPayload = {
  type: string
  isAnonymous: boolean
  requesterName?: string
  requesterDocumentType?: string
  requesterDocumentNumber?: string
  requesterEmail?: string
  requesterPhone?: string
  requesterAddress?: string
  subject: string
  body: string
  consent: boolean
}

export async function submitPqrsd(
  payload: PqrsdPayload,
  attachments: File[],
): Promise<PqrsdReceipt> {
  const api = createBrowserApi()
  const formData = new FormData()
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue
    formData.set(key, String(value))
  }
  for (const file of attachments) {
    formData.append('attachments', file)
  }

  async function send(): Promise<PqrsdReceipt> {
    const token = await getCsrfToken()
    const response = await api.postForm('/pqrsd', formData, pqrsdReceiptResponseSchema, {
      headers: csrfHeaders(token),
    })
    if (response === null) throw new Error('No se recibió el acuse de la PQRSD.')
    return response.data
  }

  try {
    return await send()
  } catch (error) {
    if (error instanceof Error && /csrf/i.test(error.message)) {
      return send()
    }
    throw error
  }
}

export async function lookupPqrsd(radicado: string, code: string): Promise<PqrsdPublicRequest> {
  const api = createBrowserApi()
  const response = await api.get(
    `/pqrsd/${encodeURIComponent(radicado)}`,
    pqrsdPublicResponseSchema,
    { query: { code } },
  )
  if (response === null) throw new Error('No se encontró la solicitud.')
  return response.data
}

export function pqrsdAttachmentUrl(radicado: string, attachmentId: string, code: string): string {
  const query = new URLSearchParams({ code })
  return `/api/v1/pqrsd/${encodeURIComponent(radicado)}/attachments/${encodeURIComponent(attachmentId)}?${query.toString()}`
}
