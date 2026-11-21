export const PQRSD_CSV_BOM = '\uFEFF'

export const PQRSD_CSV_HEADERS = [
  'radicado',
  'tipo',
  'estado',
  'asunto',
  'recibido',
  'vence',
  'respondido',
  'cerrado',
  'responsable',
  'canal',
  'dias_habiles',
] as const

export type PqrsdCsvRow = {
  radicado: string
  type: string
  status: string
  subject: string
  receivedAt: Date
  dueAt: Date
  respondedAt: Date | null
  closedAt: Date | null
  assignee: string | null
  channel: string | null
  businessDays: number
}

export function renderPqrsdCsv(rows: PqrsdCsvRow[]): string {
  const lines = [
    PQRSD_CSV_HEADERS.join(','),
    ...rows.map((row) =>
      [
        row.radicado,
        row.type,
        row.status,
        row.subject,
        row.receivedAt.toISOString(),
        row.dueAt.toISOString(),
        row.respondedAt?.toISOString() ?? '',
        row.closedAt?.toISOString() ?? '',
        row.assignee ?? '',
        row.channel ?? '',
        String(row.businessDays),
      ]
        .map(escapeCsvCell)
        .join(','),
    ),
  ]

  return `${PQRSD_CSV_BOM}${lines.join('\r\n')}\r\n`
}

function escapeCsvCell(value: string): string {
  if (!/[",\r\n]/.test(value)) return value
  return `"${value.replaceAll('"', '""')}"`
}
