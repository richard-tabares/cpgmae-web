export type TokenValue = string | number

export type TokenLeaf = {
  path: string
  cssVar: string
  type: string
  value: TokenValue
  description?: string
}

export type TokensDocument = {
  meta: { version: string; date: string }
  color: unknown
  typography: unknown
  spacing: unknown
  radius: unknown
  shadow: unknown
  focus: unknown
  motion: unknown
  breakpoint: unknown
}
