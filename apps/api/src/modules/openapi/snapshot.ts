export function sortOpenApiKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortOpenApiKeys)
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => [key, sortOpenApiKeys(child)]),
  )
}

export function serializeOpenApiDocument(document: unknown): string {
  return `${JSON.stringify(sortOpenApiKeys(document), null, 2)}\n`
}
