import js from '@eslint/js'
import vitest from '@vitest/eslint-plugin'
import nextConfig from 'eslint-config-next'
import prettierConfig from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const ignores = [
  '**/node_modules/**',
  '**/.next/**',
  '**/dist/**',
  '**/coverage/**',
  '**/playwright-report/**',
  '**/test-results/**',
  '**/.turbo/**',
  '**/next-env.d.ts',
  'web-legacy/**',
]

const jsGlobals = {
  ...globals.node,
  ...globals.browser,
}

export function createEslintConfig({ tsconfigRootDir, next = false }) {
  if (!tsconfigRootDir) {
    throw new Error('tsconfigRootDir es obligatorio')
  }

  return tseslint.config(
    { ignores },
    {
      ...js.configs.recommended,
      files: ['**/*.{js,mjs,cjs}'],
      languageOptions: {
        globals: jsGlobals,
      },
    },
    ...(next ? nextConfig : []),
    {
      files: ['**/*.{ts,tsx}'],
      extends: [...tseslint.configs.recommendedTypeChecked],
      languageOptions: {
        parserOptions: {
          projectService: true,
          tsconfigRootDir,
        },
        globals: jsGlobals,
      },
      rules: {
        '@typescript-eslint/no-explicit-any': 'error',
        '@typescript-eslint/no-floating-promises': 'error',
        '@typescript-eslint/consistent-type-imports': 'error',
      },
    },
    {
      files: ['**/*.test.{ts,tsx}'],
      plugins: {
        vitest,
      },
      rules: {
        'vitest/no-focused-tests': ['error', { fixable: false }],
        'vitest/no-disabled-tests': 'error',
      },
    },
    prettierConfig,
  )
}
