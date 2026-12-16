import type { TokenLeaf, TokenTheme, TokenValue, TokensDocument } from './types'

type TokenRecord = Record<string, unknown>

const DARK_PREFIX = 'color.dark.'

const REQUIRED_CATEGORIES = [
  'color',
  'typography',
  'spacing',
  'radius',
  'shadow',
  'focus',
  'motion',
  'breakpoint',
] as const

const CATEGORY_RANK: Record<string, number> = {
  color: 1,
  typography: 2,
  spacing: 3,
  radius: 4,
  shadow: 5,
  breakpoint: 6,
  motion: 7,
  focus: 8,
}

const THEME_RANK: Record<TokenTheme, number> = {
  light: 0,
  dark: 1,
}

const SEMANTIC_COLOR_VARS: Record<string, string> = {
  'color.semantic.text.primary': '--color-foreground',
  'color.semantic.text.secondary': '--color-muted',
  'color.semantic.text.inverse': '--color-inverse',
  'color.semantic.text.link': '--color-link',
  'color.semantic.text.link-hover': '--color-link-hover',
  'color.semantic.background': '--color-background',
  'color.semantic.surface': '--color-surface',
  'color.semantic.border.subtle': '--color-border',
  'color.semantic.border.control': '--color-border-control',
  'color.semantic.overlay': '--color-overlay',
  'color.semantic.action.primary': '--color-action',
  'color.semantic.action.primary-hover': '--color-action-hover',
  'color.semantic.action.primary-active': '--color-action-active',
  'color.semantic.action.danger': '--color-danger',
  'color.semantic.action.danger-hover': '--color-danger-hover',
  'color.semantic.action.danger-active': '--color-danger-active',
  'color.semantic.focus': '--color-focus',
  'color.semantic.focus-inverse': '--color-focus-inverse',
  'color.semantic.feedback.success.fg': '--color-success',
  'color.semantic.feedback.success.bg': '--color-success-bg',
  'color.semantic.feedback.warning.fg': '--color-warning',
  'color.semantic.feedback.warning.bg': '--color-warning-bg',
  'color.semantic.feedback.error.fg': '--color-error',
  'color.semantic.feedback.error.bg': '--color-error-bg',
  'color.semantic.feedback.info.fg': '--color-info',
  'color.semantic.feedback.info.bg': '--color-info-bg',
}

const TYPOGRAPHY_VARS: Record<string, string> = {
  'typography.family.body': '--font-body-family',
  'typography.family.heading': '--font-heading-family',
  'typography.weight.regular': '--font-weight-normal',
  'typography.weight.semibold': '--font-weight-semibold',
  'typography.weight.bold': '--font-weight-bold',
  'typography.weight.black': '--font-weight-black',
  'typography.size.body': '--text-body',
  'typography.size.lead': '--text-lead',
  'typography.size.h4': '--text-h4',
  'typography.size.h3': '--text-h3',
  'typography.size.h2': '--text-h2',
  'typography.size.h1': '--text-h1',
  'typography.size.display': '--text-display',
  'typography.lineHeight.body': '--leading-body',
  'typography.lineHeight.heading': '--leading-heading',
  'typography.lineHeight.display': '--leading-display',
  'typography.tracking.normal': '--tracking-normal',
  'typography.tracking.heading': '--tracking-heading',
  'typography.measure.body': '--container-measure',
}

const TEXT_SIZE_LINE_HEIGHT: Record<string, string> = {
  body: 'body',
  lead: 'body',
  h4: 'heading',
  h3: 'heading',
  h2: 'heading',
  h1: 'heading',
  display: 'display',
}

const TEXT_SIZE_TRACKING: Record<string, string> = {
  body: 'normal',
  lead: 'normal',
  h4: 'heading',
  h3: 'heading',
  h2: 'heading',
  h1: 'heading',
  display: 'heading',
}

const FOCUS_VARS: Record<string, string> = {
  'focus.width': '--focus-width',
  'focus.offset': '--focus-offset',
  'focus.style': '--focus-style',
  'focus.color': '--focus-color',
  'focus.color-inverse': '--focus-color-inverse',
}

const GENERATED_HEADER = `/*
 * AUTO-GENERADO. No editar a mano.
 * Fuente: .specs/fase-0/T0.3-identidad/tokens.json
 */`

function isRecord(value: unknown): value is TokenRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireRecord(value: unknown, label: string): TokenRecord {
  if (!isRecord(value)) {
    throw new Error(`El token "${label}" debe ser un objeto`)
  }
  return value
}

function requireString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`El token "${label}" debe ser una cadena no vacía`)
  }
  return value
}

export function parseTokens(input: unknown): TokensDocument {
  const root = requireRecord(input, 'raíz')
  const meta = requireRecord(root.meta, 'meta')
  requireString(meta.version, 'meta.version')
  requireString(meta.date, 'meta.date')

  for (const category of REQUIRED_CATEGORIES) {
    const value = requireRecord(root[category], category)
    if (Object.keys(value).length === 0) {
      throw new Error(`La categoría "${category}" no puede estar vacía`)
    }
  }

  const motion = requireRecord(root.motion, 'motion')
  requireRecord(motion.duration, 'motion.duration')
  requireRecord(motion.easing, 'motion.easing')

  const color = requireRecord(root.color, 'color')
  if (meta.darkTheme === true) {
    const dark = requireRecord(color.dark, 'color.dark')
    requireRecord(dark.neutral, 'color.dark.neutral')
    requireRecord(dark.semantic, 'color.dark.semantic')
  }

  return root as unknown as TokensDocument
}

function getNode(root: TokenRecord, path: string): unknown {
  let current: unknown = root
  for (const segment of path.split('.')) {
    if (!isRecord(current) || !(segment in current)) {
      throw new Error(`No existe el token "${path}"`)
    }
    current = current[segment]
  }
  return current
}

export function resolveTokenValue(
  path: string,
  root: TokenRecord,
  stack: readonly string[] = [],
): TokenValue {
  if (stack.includes(path)) {
    throw new Error(`Ciclo de tokens detectado: ${[...stack, path].join(' -> ')}`)
  }

  const node = getNode(root, path)
  if (!isRecord(node) || !('$value' in node)) {
    throw new Error(`El token "${path}" no tiene $value`)
  }

  const value = node.$value
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(`El token "${path}" tiene un $value no soportado`)
  }

  if (typeof value !== 'string' || !value.includes('{')) {
    return value
  }

  return value.replace(/\{([^}]+)\}/g, (_match, reference: string) => {
    return String(resolveTokenValue(reference, root, [...stack, path]))
  })
}

export function cssVarForPath(path: string): string {
  const semantic = SEMANTIC_COLOR_VARS[path]
  if (semantic) return semantic

  if (path.startsWith('color.dark.semantic.')) {
    const lightPath = `color.semantic.${path.slice('color.dark.semantic.'.length)}`
    const darkSemantic = SEMANTIC_COLOR_VARS[lightPath]
    if (darkSemantic) return darkSemantic
    throw new Error(`El color semántico "${path}" no tiene variable CSS asignada`)
  }

  if (path.startsWith('color.dark.neutral.')) {
    return `--color-dark-neutral-${path.slice('color.dark.neutral.'.length)}`
  }

  const typography = TYPOGRAPHY_VARS[path]
  if (typography) return typography

  const focus = FOCUS_VARS[path]
  if (focus) return focus

  if (path.startsWith('color.brand.green.')) {
    return `--color-brand-green-${path.slice('color.brand.green.'.length)}`
  }
  if (path.startsWith('color.brand.yellow.')) {
    return `--color-brand-yellow-${path.slice('color.brand.yellow.'.length)}`
  }
  if (path.startsWith('color.brand.teal.')) {
    return `--color-brand-teal-${path.slice('color.brand.teal.'.length)}`
  }
  if (path.startsWith('color.gov.')) {
    return `--color-gov-${path.slice('color.gov.'.length)}`
  }
  if (path.startsWith('color.neutral.')) {
    return `--color-neutral-${path.slice('color.neutral.'.length)}`
  }
  if (path.startsWith('spacing.')) {
    return `--spacing-${path.slice('spacing.'.length)}`
  }
  if (path.startsWith('radius.')) {
    return `--radius-${path.slice('radius.'.length)}`
  }
  if (path.startsWith('shadow.')) {
    return `--shadow-${path.slice('shadow.'.length)}`
  }
  if (path.startsWith('breakpoint.')) {
    return `--breakpoint-${path.slice('breakpoint.'.length)}`
  }
  if (path.startsWith('motion.duration.')) {
    return `--motion-duration-${path.slice('motion.duration.'.length)}`
  }
  if (path.startsWith('motion.easing.')) {
    return `--ease-${path.slice('motion.easing.'.length)}`
  }
  if (path.startsWith('color.semantic.')) {
    throw new Error(`El color semántico "${path}" no tiene variable CSS asignada`)
  }
  if (path.startsWith('typography.')) {
    throw new Error(`El token tipográfico "${path}" no tiene variable CSS asignada`)
  }

  throw new Error(`El token "${path}" no tiene variable CSS asignada`)
}

function usesRemValue(path: string): boolean {
  return (
    path.startsWith('typography.size.') || path.startsWith('spacing.') || path.startsWith('radius.')
  )
}

function preferenceRem(node: TokenRecord): string | undefined {
  const extensions = node.$extensions
  if (!isRecord(extensions)) return undefined
  return typeof extensions.rem === 'string' ? extensions.rem : undefined
}

function themeForPath(path: string): TokenTheme {
  return path.startsWith(DARK_PREFIX) ? 'dark' : 'light'
}

function walkTokens(
  node: unknown,
  path: readonly string[],
  root: TokenRecord,
  leaves: TokenLeaf[],
): void {
  if (isRecord(node) && '$value' in node) {
    const tokenPath = path.join('.')
    const value = usesRemValue(tokenPath)
      ? (preferenceRem(node) ?? resolveTokenValue(tokenPath, root))
      : resolveTokenValue(tokenPath, root)
    const type = typeof node.$type === 'string' ? node.$type : ''
    const description = typeof node.$description === 'string' ? node.$description : undefined
    const leaf: TokenLeaf = {
      path: tokenPath,
      cssVar: cssVarForPath(tokenPath),
      type,
      value,
      theme: themeForPath(tokenPath),
    }
    if (description) leaf.description = description
    leaves.push(leaf)
    return
  }

  if (!isRecord(node)) return

  for (const key of Object.keys(node)) {
    if (key.startsWith('$')) continue
    walkTokens(node[key], [...path, key], root, leaves)
  }
}

export function flattenTokens(root: TokensDocument): TokenLeaf[] {
  const record = root as unknown as TokenRecord
  const leaves: TokenLeaf[] = []

  for (const category of REQUIRED_CATEGORIES) {
    walkTokens(record[category], [category], record, leaves)
  }

  const seen = new Set<string>()
  for (const leaf of leaves) {
    const key = `${leaf.theme}:${leaf.cssVar}`
    if (seen.has(key)) {
      throw new Error(`Variable CSS duplicada en tema ${leaf.theme}: ${leaf.cssVar}`)
    }
    seen.add(key)
  }

  return leaves
}

function categoryRank(path: string): number {
  return CATEGORY_RANK[path.split('.')[0] ?? ''] ?? 99
}

function sortLeaves(leaves: TokenLeaf[]): TokenLeaf[] {
  return [...leaves].sort((left, right) => {
    const rank = categoryRank(left.path) - categoryRank(right.path)
    if (rank !== 0) return rank
    const themeRank = THEME_RANK[left.theme] - THEME_RANK[right.theme]
    if (themeRank !== 0) return themeRank
    return left.path.localeCompare(right.path)
  })
}

function renderValue(value: TokenValue): string {
  return String(value)
}

function isRootVariable(cssVar: string): boolean {
  return cssVar.startsWith('--focus-') || cssVar.startsWith('--motion-duration-')
}

export function generateTokensCss(input: unknown): string {
  const root = parseTokens(input)
  const record = root as unknown as TokenRecord
  const leaves = sortLeaves(flattenTokens(root))
  const lightLeaves = leaves.filter((leaf) => leaf.theme === 'light')
  const darkLeaves = leaves.filter((leaf) => leaf.theme === 'dark')

  const themeLines: string[] = []
  const rootLines: string[] = []

  for (const leaf of lightLeaves) {
    const line = `  ${leaf.cssVar}: ${renderValue(leaf.value)};`
    if (isRootVariable(leaf.cssVar)) {
      rootLines.push(line)
    } else {
      themeLines.push(line)
    }

    if (leaf.path.startsWith('typography.size.')) {
      const sizeName = leaf.path.slice('typography.size.'.length)
      const lineHeightName = TEXT_SIZE_LINE_HEIGHT[sizeName]
      const trackingName = TEXT_SIZE_TRACKING[sizeName]
      if (!lineHeightName || !trackingName) {
        throw new Error(`El tamaño tipográfico "${sizeName}" no tiene interlineado o tracking`)
      }
      const lineHeight = resolveTokenValue(`typography.lineHeight.${lineHeightName}`, record)
      const tracking = resolveTokenValue(`typography.tracking.${trackingName}`, record)
      themeLines.push(`  ${leaf.cssVar}--line-height: ${renderValue(lineHeight)};`)
      themeLines.push(`  ${leaf.cssVar}--letter-spacing: ${renderValue(tracking)};`)
    }
  }

  const darkLines = darkLeaves.map((leaf) => `  ${leaf.cssVar}: ${renderValue(leaf.value)};`)
  const darkVars = new Set(darkLeaves.map((leaf) => leaf.cssVar))
  const printLines = lightLeaves
    .filter((leaf) => darkVars.has(leaf.cssVar))
    .map((leaf) => `    ${leaf.cssVar}: ${renderValue(leaf.value)};`)

  const darkBlock =
    darkLines.length > 0 ? `\n[data-theme='dark'] {\n${darkLines.join('\n')}\n}\n` : ''
  const printBlock =
    printLines.length > 0
      ? `\n@media print {\n  [data-theme='dark'] {\n${printLines.join('\n')}\n  }\n}\n`
      : ''

  return `${GENERATED_HEADER}

@theme {
${themeLines.join('\n')}
}

:root {
${rootLines.join('\n')}
}
${darkBlock}${printBlock}`
}

function parseDurationSeconds(value: TokenValue): number {
  if (typeof value === 'number') return value / 1000

  const match = /^(\d+(?:\.\d+)?)ms$/.exec(value.trim())
  if (!match) {
    throw new Error(`Duración de movimiento inválida: ${value}`)
  }

  return Number(match[1]) / 1000
}

function parseCubicBezier(value: TokenValue): [number, number, number, number] {
  if (typeof value !== 'string') {
    throw new Error(`Curva de movimiento inválida: ${value}`)
  }

  const match = /^cubic-bezier\(([^)]+)\)$/.exec(value.trim())
  if (!match) {
    throw new Error(`Curva de movimiento inválida: ${value}`)
  }

  const parts = (match[1] ?? '').split(',').map((part) => Number(part.trim()))
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    throw new Error(`Curva de movimiento inválida: ${value}`)
  }

  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = parts
  return [x1, y1, x2, y2]
}

export function generateTokensTs(input: unknown): string {
  const root = parseTokens(input)
  const record = root as unknown as TokenRecord
  const leaves = sortLeaves(flattenTokens(root))
  const meta = root.meta

  const lines = leaves.map((leaf) => {
    const description = leaf.description ? `, description: ${JSON.stringify(leaf.description)}` : ''
    return `  { path: ${JSON.stringify(leaf.path)}, cssVar: ${JSON.stringify(leaf.cssVar)}, type: ${JSON.stringify(leaf.type)}, value: ${JSON.stringify(leaf.value)}, theme: ${JSON.stringify(leaf.theme)}${description} },`
  })

  const durationFast = parseDurationSeconds(resolveTokenValue('motion.duration.fast', record))
  const durationNormal = parseDurationSeconds(resolveTokenValue('motion.duration.normal', record))
  const durationSlow = parseDurationSeconds(resolveTokenValue('motion.duration.slow', record))
  const easingStandard = parseCubicBezier(resolveTokenValue('motion.easing.standard', record))
  const easingEntrance = parseCubicBezier(resolveTokenValue('motion.easing.entrance', record))
  const easingExit = parseCubicBezier(resolveTokenValue('motion.easing.exit', record))

  return `${GENERATED_HEADER}

export const TOKENS_VERSION = ${JSON.stringify(meta.version)}
export const TOKENS_DATE = ${JSON.stringify(meta.date)}

export type GeneratedToken = {
  path: string
  cssVar: string
  type: string
  value: string | number
  theme: 'light' | 'dark'
  description?: string
}

export const TOKENS: readonly GeneratedToken[] = [
${lines.join('\n')}
]

export const MOTION_DURATION: Record<'fast' | 'normal' | 'slow', number> = {
  fast: ${durationFast},
  normal: ${durationNormal},
  slow: ${durationSlow},
}

export const MOTION_EASING: Record<
  'standard' | 'entrance' | 'exit',
  [number, number, number, number]
> = {
  standard: ${JSON.stringify(easingStandard)},
  entrance: ${JSON.stringify(easingEntrance)},
  exit: ${JSON.stringify(easingExit)},
}
`
}
