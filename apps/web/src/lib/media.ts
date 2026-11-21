export function mediaUrl(id: string): string {
  return `/api/v1/media/${id}`
}

export function thumbnailUrl(id: string, size: 320 | 768 | 1280): string {
  return `/api/v1/media/${id}/thumbnail/${size}`
}

export function isExternalUrl(value: string): boolean {
  return /^https?:\/\//i.test(value)
}
