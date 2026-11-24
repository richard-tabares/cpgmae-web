export function moveItem<T extends { id: string }>(
  items: readonly T[],
  id: string,
  direction: 'up' | 'down',
): T[] | null {
  const index = items.findIndex((item) => item.id === id)
  const targetIndex = direction === 'up' ? index - 1 : index + 1
  if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return null

  const reordered = [...items]
  const [moved] = reordered.splice(index, 1)
  if (moved === undefined) return null
  reordered.splice(targetIndex, 0, moved)
  return reordered
}

export function positionsFor(items: readonly { id: string }[]): Array<{
  id: string
  position: number
}> {
  return items.map((item, position) => ({ id: item.id, position }))
}
