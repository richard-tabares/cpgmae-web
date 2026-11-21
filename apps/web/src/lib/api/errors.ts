import { ApiClientError, HttpApiError } from '@cpgmae/api-client'

export function isNotFoundError(error: unknown): boolean {
  return error instanceof HttpApiError && error.status === 404
}

export async function orNotFound<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise
  } catch (error) {
    if (isNotFoundError(error)) return null
    throw error
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof HttpApiError && (error.status === 401 || error.status === 403)
}

export function getRequestId(error: unknown): string | null {
  return error instanceof ApiClientError ? error.requestId : null
}

export function toUserMessage(error: unknown): string {
  if (error instanceof HttpApiError) {
    if (error.status === 429)
      return 'Has realizado demasiadas solicitudes. Espera un momento y reintenta.'
    if (error.status === 403) return 'No tienes permisos para realizar esta acción.'
    if (error.status === 404) return 'No se encontró la información solicitada.'
    return error.message
  }
  if (error instanceof ApiClientError) {
    return 'No fue posible conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.'
  }
  return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}
