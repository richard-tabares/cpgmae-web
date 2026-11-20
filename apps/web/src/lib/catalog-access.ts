export type CatalogEnvironment = {
  NODE_ENV?: string
  DESIGN_SYSTEM_CATALOG?: string
}

export function isCatalogEnabled(environment: CatalogEnvironment): boolean {
  if (environment.NODE_ENV !== 'production') return true
  return environment.DESIGN_SYSTEM_CATALOG === 'enabled'
}
