export type YearGroup<T> = { year: number; items: T[] }

export function groupByYear<T>(items: readonly T[], getYear: (item: T) => number): YearGroup<T>[] {
  const groups = new Map<number, T[]>()
  for (const item of items) {
    const year = getYear(item)
    const current = groups.get(year)
    if (current === undefined) groups.set(year, [item])
    else current.push(item)
  }
  return [...groups.entries()]
    .sort(([yearA], [yearB]) => yearB - yearA)
    .map(([year, groupItems]) => ({ year, items: groupItems }))
}
