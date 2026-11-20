export type ContrastRow = {
  id: string
  foreground: string
  foregroundHex: string
  background: string
  backgroundHex: string
  ratio: number
  size: string
  usage: string
  result: string
  substitution: string
}

export function relativeLuminance(hex: string): number {
  const normalized = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Color hexadecimal inválido: ${hex}`)
  }

  const channels = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(normalized.slice(offset, offset + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })

  const [red = 0, green = 0, blue = 0] = channels
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrastRatio(foreground: string, background: string): number {
  const foregroundLuminance = relativeLuminance(foreground)
  const backgroundLuminance = relativeLuminance(background)
  const lighter = Math.max(foregroundLuminance, backgroundLuminance)
  const darker = Math.min(foregroundLuminance, backgroundLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

function parseCsvRows(csv: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index]

    if (inQuotes) {
      if (character === '"' && csv[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        inQuotes = false
      } else {
        field += character
      }
      continue
    }

    if (character === '"') {
      inQuotes = true
    } else if (character === ',') {
      row.push(field)
      field = ''
    } else if (character === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (character !== '\r') {
      field += character
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return rows.filter((current) => current.some((value) => value.trim().length > 0))
}

export function parseContrastCsv(csv: string): ContrastRow[] {
  const [header, ...rows] = parseCsvRows(csv)
  if (!header) {
    throw new Error('El CSV de contraste está vacío')
  }

  return rows.map((row) => ({
    id: row[0] ?? '',
    foreground: row[1] ?? '',
    foregroundHex: row[2] ?? '',
    background: row[3] ?? '',
    backgroundHex: row[4] ?? '',
    ratio: Number(row[5] ?? '0'),
    size: row[6] ?? '',
    usage: row[7] ?? '',
    result: row[8] ?? '',
    substitution: row[9] ?? '',
  }))
}
