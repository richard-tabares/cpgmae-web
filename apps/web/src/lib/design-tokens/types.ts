export type TokenValue = string | number

export type TokenTheme = 'light' | 'dark'

export type TokenLeaf = {
  path: string
  cssVar: string
  type: string
  value: TokenValue
  theme: TokenTheme
  description?: string
}

export type TokensDocument = {
  meta: { version: string; date: string; darkTheme?: boolean }
  color: unknown
  typography: unknown
  spacing: unknown
  radius: unknown
  shadow: unknown
  focus: unknown
  motion: unknown
  breakpoint: unknown
}
