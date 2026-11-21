export const COLOMBIA_TIME_ZONE = 'America/Bogota'

export type CivilDate = {
  year: number
  month: number
  day: number
}

const DAY_MS = 24 * 60 * 60 * 1_000

export function bogotaCivilDate(date: Date): CivilDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: COLOMBIA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type === 'year' || part.type === 'month' || part.type === 'day')
      .map((part) => [part.type, Number(part.value)]),
  )

  return {
    year: values.year ?? 0,
    month: values.month ?? 1,
    day: values.day ?? 1,
  }
}

export function civilDateKey(date: CivilDate): string {
  return `${String(date.year).padStart(4, '0')}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`
}

export function civilToUtcDate(date: CivilDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day))
}

export function utcDateToCivil(date: Date): CivilDate {
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  }
}

export function addCivilDays(date: CivilDate, days: number): CivilDate {
  return utcDateToCivil(new Date(civilToUtcDate(date).getTime() + days * DAY_MS))
}

export function bogotaEndOfDayUtc(date: CivilDate): Date {
  return new Date(Date.UTC(date.year, date.month - 1, date.day, 23 + 5, 59, 59, 999))
}

export function easterSunday(year: number): CivilDate {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return { year, month, day }
}

function nextMonday(date: CivilDate): CivilDate {
  const weekday = civilToUtcDate(date).getUTCDay()
  const offset = (8 - weekday) % 7
  return addCivilDays(date, offset)
}

export function colombiaHolidayKeys(year: number): Set<string> {
  const fixed = [
    { month: 1, day: 1 },
    { month: 5, day: 1 },
    { month: 7, day: 20 },
    { month: 8, day: 7 },
    { month: 12, day: 8 },
    { month: 12, day: 25 },
  ]
  const emiliani = [
    { month: 1, day: 6 },
    { month: 3, day: 19 },
    { month: 6, day: 29 },
    { month: 8, day: 15 },
    { month: 10, day: 12 },
    { month: 11, day: 1 },
    { month: 11, day: 11 },
  ]

  const keys = new Set<string>()
  for (const holiday of fixed) {
    keys.add(civilDateKey({ year, ...holiday }))
  }
  for (const holiday of emiliani) {
    keys.add(civilDateKey(nextMonday({ year, ...holiday })))
  }

  const easter = easterSunday(year)
  for (const offset of [-3, -2, 43, 64, 71]) {
    keys.add(civilDateKey(addCivilDays(easter, offset)))
  }

  return keys
}

export function isColombianHoliday(date: CivilDate): boolean {
  return colombiaHolidayKeys(date.year).has(civilDateKey(date))
}

export function isBusinessDay(date: CivilDate): boolean {
  const weekday = civilToUtcDate(date).getUTCDay()
  return weekday !== 0 && weekday !== 6 && !isColombianHoliday(date)
}

export function addBusinessDays(start: Date, days: number): Date {
  if (!Number.isInteger(days) || days < 0) {
    throw new Error('Los días hábiles deben ser un entero no negativo.')
  }

  let cursor = bogotaCivilDate(start)
  let remaining = days

  while (remaining > 0) {
    cursor = addCivilDays(cursor, 1)
    if (isBusinessDay(cursor)) remaining -= 1
  }

  return bogotaEndOfDayUtc(cursor)
}

export function businessDaysBetween(start: Date, end: Date): number {
  if (end.getTime() <= start.getTime()) return 0

  let cursor = bogotaCivilDate(start)
  const last = bogotaCivilDate(end)
  let count = 0

  while (civilDateKey(cursor) < civilDateKey(last)) {
    cursor = addCivilDays(cursor, 1)
    if (isBusinessDay(cursor)) count += 1
  }

  return count
}
