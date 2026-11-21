import { cookies } from 'next/headers'
import { createApiClient, type ApiClient } from '@cpgmae/api-client'
import { getWebEnv } from '../env'
import { createCachingFetch } from './cache'

export type ServerApiOptions = {
  tags?: string[]
  revalidate?: number
  withCookies?: boolean
}

export async function createServerApi(options: ServerApiOptions = {}): Promise<ApiClient> {
  const env = getWebEnv()
  const cookieStore = options.withCookies === true ? await cookies() : null
  const cookieHeader =
    cookieStore === null
      ? undefined
      : cookieStore
          .getAll()
          .map((cookie) => `${cookie.name}=${cookie.value}`)
          .join('; ')

  return createApiClient({
    baseUrl: env.API_INTERNAL_URL,
    fetch: createCachingFetch({
      tags: ['content', ...(options.tags ?? [])],
      revalidate: options.revalidate ?? 300,
    }),
    defaultHeaders: cookieHeader === undefined || cookieHeader.length === 0 ? {} : { cookie: cookieHeader },
  })
}
