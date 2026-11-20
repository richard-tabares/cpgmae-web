import playwright from 'eslint-plugin-playwright'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'dist/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '.turbo/**',
      'web-legacy/**',
    ],
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts', 'vitest.config.ts'],
    languageOptions: {
      parser: tseslint.parser,
    },
    plugins: {
      playwright,
    },
    rules: {
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': ['error', { disallowFixme: true }],
    },
  },
)
