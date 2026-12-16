// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { generateTokensCss, generateTokensTs, resolveTokenValue } from './generate'

function createFixture() {
  return {
    meta: { version: '1.1.0', date: '2026-11-19', darkTheme: false },
    color: {
      brand: {
        green: {
          '700': { $type: 'color', $value: '#007A2B' },
        },
      },
      gov: {
        blue: { $type: 'color', $value: '#004884' },
      },
      neutral: {
        '900': { $type: 'color', $value: '#111111' },
      },
      semantic: {
        text: {
          primary: { $type: 'color', $value: '{color.neutral.900}' },
        },
        background: { $type: 'color', $value: '#FFFFFF' },
        overlay: { $type: 'color', $value: 'rgba(17, 17, 17, 0.6)' },
        action: {
          danger: { $type: 'color', $value: '#B00020' },
        },
        focus: { $type: 'color', $value: '{color.gov.blue}' },
      },
      dark: {
        neutral: {
          '50': { $type: 'color', $value: '#111714' },
        },
        semantic: {
          text: {
            primary: { $type: 'color', $value: '{color.dark.neutral.50}' },
          },
          background: { $type: 'color', $value: '#0A0E0C' },
          overlay: { $type: 'color', $value: 'rgba(0, 0, 0, 0.7)' },
          focus: { $type: 'color', $value: '#80B4C6' },
        },
      },
    },
    typography: {
      family: {
        body: { $type: 'fontFamily', $value: 'Source Sans 3, sans-serif' },
        heading: { $type: 'fontFamily', $value: 'Lato, sans-serif' },
      },
      weight: {
        regular: { $type: 'fontWeight', $value: 400 },
        semibold: { $type: 'fontWeight', $value: 600 },
        bold: { $type: 'fontWeight', $value: 700 },
        black: { $type: 'fontWeight', $value: 900 },
      },
      size: {
        body: { $type: 'dimension', $value: '16px', $extensions: { rem: '1rem' } },
        lead: { $type: 'dimension', $value: '18px', $extensions: { rem: '1.125rem' } },
        h4: { $type: 'dimension', $value: '20px', $extensions: { rem: '1.25rem' } },
        h3: { $type: 'dimension', $value: '24px', $extensions: { rem: '1.5rem' } },
        h2: { $type: 'dimension', $value: '30px', $extensions: { rem: '1.875rem' } },
        h1: { $type: 'dimension', $value: '36px', $extensions: { rem: '2.25rem' } },
        display: { $type: 'dimension', $value: '48px', $extensions: { rem: '3rem' } },
      },
      lineHeight: {
        body: { $type: 'number', $value: 1.5 },
        heading: { $type: 'number', $value: 1.2 },
        display: { $type: 'number', $value: 1.1 },
      },
      tracking: {
        normal: { $type: 'dimension', $value: '0' },
        heading: { $type: 'dimension', $value: '-0.01em' },
      },
      measure: {
        body: { $type: 'dimension', $value: '65ch' },
      },
    },
    spacing: {
      '0': { $type: 'dimension', $value: '0', $extensions: { rem: '0' } },
      '4': { $type: 'dimension', $value: '16px', $extensions: { rem: '1rem' } },
    },
    radius: {
      md: { $type: 'dimension', $value: '4px', $extensions: { rem: '0.25rem' } },
    },
    shadow: {
      sm: { $type: 'shadow', $value: '0 1px 2px rgba(0, 0, 0, 0.08)' },
    },
    focus: {
      width: { $type: 'dimension', $value: '2px' },
      offset: { $type: 'dimension', $value: '2px' },
      style: { $type: 'string', $value: 'solid' },
      color: { $type: 'color', $value: '{color.semantic.focus}' },
      'color-inverse': { $type: 'color', $value: '#FFFFFF' },
    },
    motion: {
      duration: {
        fast: { $type: 'duration', $value: '150ms' },
        normal: { $type: 'duration', $value: '200ms' },
        slow: { $type: 'duration', $value: '300ms' },
      },
      easing: {
        standard: { $type: 'cubicBezier', $value: 'cubic-bezier(0.2, 0, 0, 1)' },
        entrance: { $type: 'cubicBezier', $value: 'cubic-bezier(0, 0, 0.2, 1)' },
        exit: { $type: 'cubicBezier', $value: 'cubic-bezier(0.4, 0, 1, 1)' },
      },
    },
    breakpoint: {
      md: { $type: 'dimension', $value: '768px' },
    },
  }
}

describe('generador de tokens', () => {
  it('resuelve referencias entre tokens', () => {
    const fixture = createFixture()
    expect(resolveTokenValue('color.semantic.text.primary', fixture)).toBe('#111111')
    expect(resolveTokenValue('focus.color', fixture)).toBe('#004884')
  })

  it('genera CSS determinista con utilidades y variables de foco', () => {
    const fixture = createFixture()
    const first = generateTokensCss(fixture)
    const second = generateTokensCss(fixture)

    expect(first).toBe(second)
    expect(first).toContain('@theme {')
    expect(first).toContain('--color-foreground: #111111;')
    expect(first).toContain('--text-body: 1rem;')
    expect(first).toContain('--text-body--line-height: 1.5;')
    expect(first).toContain('--text-body--letter-spacing: 0;')
    expect(first).toContain('--spacing-4: 1rem;')
    expect(first).toContain('--radius-md: 0.25rem;')
    expect(first).toContain('--focus-width: 2px;')
    expect(first).toContain('--motion-duration-fast: 150ms;')
    expect(first).toContain('--ease-standard: cubic-bezier(0.2, 0, 0, 1);')
    expect(first).toContain("[data-theme='dark'] {")
    expect(first).toContain('--color-overlay: rgba(0, 0, 0, 0.7);')
    expect(first).toContain('@media print {')
    expect(first).toContain('--color-overlay: rgba(17, 17, 17, 0.6);')
  })

  it('genera TypeScript con versión y tokens resueltos', () => {
    const output = generateTokensTs(createFixture())

    expect(output).toContain('export const TOKENS_VERSION = "1.1.0"')
    expect(output).toContain('export const TOKENS_DATE = "2026-11-19"')
    expect(output).toContain('path: "color.semantic.text.primary"')
    expect(output).toContain('cssVar: "--color-foreground"')
    expect(output).toContain('theme: "light"')
    expect(output).toContain('path: "color.dark.semantic.text.primary"')
    expect(output).toContain('theme: "dark"')
    expect(output).toContain('export const MOTION_DURATION')
    expect(output).toContain('fast: 0.15')
    expect(output).toContain('export const MOTION_EASING')
    expect(output).toContain('standard: [0.2,0,0,1]')
  })

  it('detecta ciclos de referencias', () => {
    const fixture = createFixture()
    fixture.color.neutral['900'].$value = '{color.semantic.text.primary}'

    expect(() => generateTokensCss(fixture)).toThrow(/Ciclo de tokens/)
  })

  it('detecta referencias inexistentes', () => {
    const fixture = createFixture()
    fixture.color.semantic.background.$value = '{color.missing}'

    expect(() => generateTokensCss(fixture)).toThrow(/No existe el token/)
  })

  it('exige un mapeo explícito para colores semánticos nuevos', () => {
    const fixture = createFixture()
    const action = fixture.color.semantic.action as Record<
      string,
      { $type: string; $value: string }
    >
    action.unknown = { $type: 'color', $value: '#123456' }

    expect(() => generateTokensCss(fixture)).toThrow(/no tiene variable CSS asignada/)
  })

  it('exige un mapeo explícito para colores semánticos oscuros nuevos', () => {
    const fixture = createFixture()
    const darkSemantic = fixture.color.dark.semantic as Record<string, Record<string, unknown>>
    darkSemantic.unknown = { $type: 'color', $value: '#123456' }

    expect(() => generateTokensCss(fixture)).toThrow(/no tiene variable CSS asignada/)
  })

  it('exige la rama oscura cuando la identidad declara tema oscuro', () => {
    const fixture = createFixture()
    fixture.meta.darkTheme = true
    const color = fixture.color as Record<string, unknown>
    delete color.dark

    expect(() => generateTokensCss(fixture)).toThrow(/color.dark/)
  })

  it('genera los tokens reales de la identidad 2.0.0', () => {
    const source = readFileSync(
      new URL('../../../../../.specs/fase-0/T0.3-identidad/tokens.json', import.meta.url),
      'utf8',
    )
    const tokens: unknown = JSON.parse(source)
    const css = generateTokensCss(tokens)
    const ts = generateTokensTs(tokens)

    expect(css).toContain('--color-danger: #B00020;')
    expect(css).toContain('--color-brand-green-700: #007A2B;')
    expect(css).toContain('--text-body: 1rem;')
    expect(css).toContain('--spacing-4: 1rem;')
    expect(css).toContain('--motion-duration-normal: 200ms;')
    expect(css).toContain("[data-theme='dark'] {")
    expect(css).toContain('--color-background: #0A0E0C;')
    expect(css).toContain('--color-foreground: #F7FAF8;')
    expect(css).toContain('--color-focus: #80B4C6;')
    expect(css).toContain('@media print {')
    expect(ts).toContain('TOKENS_VERSION = "2.0.0"')
    expect(ts).toContain('path: "color.dark.semantic.background"')
  })
})
