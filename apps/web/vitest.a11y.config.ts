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
    name: 'web-a11y',
    environment: 'jsdom',
    include: ['src/**/*.a11y.test.tsx'],
    exclude: [...configDefaults.exclude],
    setupFiles: ['./vitest.setup.ts'],
    allowOnly: false,
  },
})
