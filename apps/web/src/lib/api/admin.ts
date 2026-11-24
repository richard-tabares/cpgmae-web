import type { QueryParams } from '@cpgmae/api-client'
import type { z } from 'zod'
import { isNotFoundError } from './errors'
import { createServerApi } from './server'

export async function readAdmin<T>(
  path: string,
  schema: z.ZodType<T>,
  query?: QueryParams,
): Promise<T | null> {
  const api = await createServerApi({ tags: ['admin'], revalidate: 0, withCookies: true })
  return api.get(path, schema, query === undefined ? undefined : { query })
}

export async function readAdminOrNull<T>(
  path: string,
  schema: z.ZodType<T>,
  query?: QueryParams,
): Promise<T | null> {
  try {
    return await readAdmin(path, schema, query)
  } catch {
    return null
  }
}

export async function readAdminDetail<T extends { data: unknown }>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T['data'] | null> {
  try {
    const response = await readAdmin(path, schema)
    return response?.data ?? null
  } catch (error) {
    if (isNotFoundError(error)) return null
    throw error
  }
}
