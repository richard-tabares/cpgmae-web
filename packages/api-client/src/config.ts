import { ConfigurationApiError } from './errors.js'

export const DEFAULT_BASE_URL = '/api/v1'
export const DEFAULT_TIMEOUT_MS = 10_000

export function isBrowserRuntime(): boolean {
  return typeof (globalThis as { window?: unknown }).window !== 'undefined'
}

function isAbsoluteUrl(value: string): boolean {
  try {
    new URL(value)
    return true
  } catch {
    return false
  }
}

export function resolveBaseUrl(baseUrl?: string): string {
  if (baseUrl !== undefined) {
    const normalized = baseUrl.trim().replace(/\/+$/, '')
    if (normalized.length === 0) {
      throw new ConfigurationApiError('La URL base del cliente API está vacía.')
    }
    if (!isBrowserRuntime() && !isAbsoluteUrl(normalized)) {
      throw new ConfigurationApiError('La URL base del servidor debe ser absoluta.')
    }
    return normalized
  }

  if (isBrowserRuntime()) {
    return DEFAULT_BASE_URL
  }

  throw new ConfigurationApiError('Falta la URL base del cliente API en el servidor.')
}

export function resolveTimeout(timeoutMs?: number): number {
  if (timeoutMs === undefined) {
    return DEFAULT_TIMEOUT_MS
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new ConfigurationApiError('El tiempo límite del cliente API no es válido.')
  }
  return timeoutMs
}
