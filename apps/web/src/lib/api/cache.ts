export type CachingFetchOptions = {
  tags?: string[]
  revalidate?: number
}

export function createCachingFetch(options: CachingFetchOptions): typeof fetch {
  void options
  return (input, init) => fetch(input, { ...init, cache: 'no-store' })
}
