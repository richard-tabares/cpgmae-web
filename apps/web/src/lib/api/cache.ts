type NextFetchInit = RequestInit & {
  next?: {
    revalidate?: number
    tags?: string[]
  }
}

export type CachingFetchOptions = {
  tags: string[]
  revalidate: number
}

export function createCachingFetch({ tags, revalidate }: CachingFetchOptions): typeof fetch {
  return (input, init) => {
    const nextInit: NextFetchInit = {
      ...init,
      next: { revalidate, tags },
    }
    return fetch(input, nextInit)
  }
}
