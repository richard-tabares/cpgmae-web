import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

const srcDirectory = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': srcDirectory,
    },
  },
  oxc: {
    jsx: {
      runtime: 'automatic',
      importSource: 'react',
    },
  },
  test: {
    name: 'web',
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    exclude: [...configDefaults.exclude, '**/*.a11y.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
    allowOnly: false,
  },
})
