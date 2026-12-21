'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { readSearchFormValues } from './search-query'
import { SearchLauncher } from './search-launcher'

export function HeaderSearch() {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const urlValues = readSearchFormValues(searchParams)
  return <SearchLauncher key={pathname} urlValues={urlValues} />
}
