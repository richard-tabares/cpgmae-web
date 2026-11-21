import type { z } from 'zod'
import { resolveBaseUrl, resolveTimeout } from './config.js'
import { ConfigurationApiError } from './errors.js'
import type { RequestOptions } from './request.js'
import { request } from './request.js'

export type ApiClientOptions = {
  baseUrl?: string
  timeoutMs?: number
  fetch?: typeof fetch
  defaultHeaders?: Record<string, string>
}

type RequestExtras<T> = Omit<RequestOptions<T>, 'method' | 'path' | 'schema'>
type BodyRequestExtras<T> = Omit<
  RequestOptions<T>,
  'method' | 'path' | 'schema' | 'json' | 'formData'
>

export type ApiClient = {
  request: <T>(options: RequestOptions<T>) => Promise<T | null>
  get: <T>(path: string, schema: z.ZodType<T>, options?: RequestExtras<T>) => Promise<T | null>
  post: <T>(
    path: string,
    json: unknown,
    schema: z.ZodType<T>,
    options?: BodyRequestExtras<T>,
  ) => Promise<T | null>
  postForm: <T>(
    path: string,
    formData: FormData,
    schema: z.ZodType<T>,
    options?: BodyRequestExtras<T>,
  ) => Promise<T | null>
  put: <T>(
    path: string,
    json: unknown,
    schema: z.ZodType<T>,
    options?: BodyRequestExtras<T>,
  ) => Promise<T | null>
  patch: <T>(
    path: string,
    json: unknown,
    schema: z.ZodType<T>,
    options?: BodyRequestExtras<T>,
  ) => Promise<T | null>
  delete: <T>(path: string, schema: z.ZodType<T>, options?: RequestExtras<T>) => Promise<T | null>
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = resolveBaseUrl(options.baseUrl)
  const timeoutMs = resolveTimeout(options.timeoutMs)
  const fetchImpl = options.fetch ?? globalThis.fetch

  if (typeof fetchImpl !== 'function') {
    throw new ConfigurationApiError('El runtime no dispone de fetch.')
  }

  const config = {
    baseUrl,
    timeoutMs,
    fetch: fetchImpl,
    defaultHeaders: { ...options.defaultHeaders },
  }

  return {
    request: (requestOptions) => request(config, requestOptions),
    get: (path, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'GET', path, schema }),
    post: (path, json, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'POST', path, schema, json }),
    postForm: (path, formData, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'POST', path, schema, formData }),
    put: (path, json, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'PUT', path, schema, json }),
    patch: (path, json, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'PATCH', path, schema, json }),
    delete: (path, schema, requestOptions) =>
      request(config, { ...requestOptions, method: 'DELETE', path, schema }),
  }
}
