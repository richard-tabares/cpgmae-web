import type { ErrorCode } from '@cpgmae/contracts/common'

export const CLIENT_ERROR_CODES = [
  'NETWORK_ERROR',
  'TIMEOUT',
  'ABORTED',
  'CONFIGURATION_ERROR',
  'CONTRACT_ERROR',
] as const

export type ClientErrorCode = (typeof CLIENT_ERROR_CODES)[number]
export type ApiClientErrorCode = ErrorCode | ClientErrorCode

export type ApiClientErrorOptions = {
  cause?: unknown
  details?: unknown
  requestId?: string | null
  status?: number
}

export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode
  readonly details: unknown
  readonly requestId: string | null
  readonly status: number | undefined
  readonly traceable: boolean

  constructor(code: ApiClientErrorCode, message: string, options: ApiClientErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'ApiClientError'
    this.code = code
    this.details = options.details
    this.requestId = options.requestId ?? null
    this.status = options.status
    this.traceable = this.requestId !== null
  }
}

export class HttpApiError extends ApiClientError {
  constructor(code: ErrorCode, message: string, options: ApiClientErrorOptions = {}) {
    super(code, message, options)
    this.name = 'HttpApiError'
  }
}

export class ContractApiError extends ApiClientError {
  constructor(
    message = 'La respuesta del servicio no cumple el contrato.',
    options: ApiClientErrorOptions = {},
  ) {
    super('CONTRACT_ERROR', message, options)
    this.name = 'ContractApiError'
  }
}

export class NetworkApiError extends ApiClientError {
  constructor(
    message = 'No fue posible conectar con el servicio.',
    options: ApiClientErrorOptions = {},
  ) {
    super('NETWORK_ERROR', message, options)
    this.name = 'NetworkApiError'
  }
}

export class TimeoutApiError extends ApiClientError {
  constructor(
    message = 'El servicio tardó demasiado en responder.',
    options: ApiClientErrorOptions = {},
  ) {
    super('TIMEOUT', message, options)
    this.name = 'TimeoutApiError'
  }
}

export class AbortApiError extends ApiClientError {
  constructor(message = 'La solicitud fue cancelada.', options: ApiClientErrorOptions = {}) {
    super('ABORTED', message, options)
    this.name = 'AbortApiError'
  }
}

export class ConfigurationApiError extends ApiClientError {
  constructor(
    message = 'La configuración del cliente API no es válida.',
    options: ApiClientErrorOptions = {},
  ) {
    super('CONFIGURATION_ERROR', message, options)
    this.name = 'ConfigurationApiError'
  }
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError'
}
