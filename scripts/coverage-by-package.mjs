import { readFile } from 'node:fs/promises'

const metrics = ['lines', 'functions', 'branches', 'statements']
const summaryPath = new URL('../coverage/coverage-summary.json', import.meta.url)

let summary

try {
  summary = JSON.parse(await readFile(summaryPath, 'utf8'))
} catch {
  console.error('No se encontró coverage/coverage-summary.json. Ejecuta primero la cobertura.')
  process.exit(1)
}

const packages = new Map()

for (const [file, data] of Object.entries(summary)) {
  if (file === 'total') continue

  const match = file.match(/(?:^|\/)(apps|packages)\/([^/]+)\//)
  if (!match) continue

  const key = `${match[1]}/${match[2]}`
  const current =
    packages.get(key) ??
    Object.fromEntries(metrics.map((metric) => [metric, { covered: 0, total: 0 }]))

  for (const metric of metrics) {
    current[metric].covered += data[metric].covered
    current[metric].total += data[metric].total
  }

  packages.set(key, current)
}

if (packages.size === 0) {
  console.error('El reporte de cobertura no contiene archivos de apps/ ni packages/.')
  process.exit(1)
}

function percentage(metric) {
  if (metric.total === 0) return '100.00 %'
  return `${((metric.covered / metric.total) * 100).toFixed(2)} %`
}

const rows = [...packages.entries()]
  .sort(([left], [right]) => left.localeCompare(right))
  .map(([name, data]) => ({
    paquete: name,
    líneas: percentage(data.lines),
    funciones: percentage(data.functions),
    ramas: percentage(data.branches),
    sentencias: percentage(data.statements),
  }))

console.log('Cobertura por paquete')
console.table(rows)
