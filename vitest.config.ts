import { coverageConfigDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
    allowOnly: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: './coverage',
      include: [
        'apps/api/src/**/*.ts',
        'apps/web/src/**/*.{ts,tsx}',
        'packages/*/src/**/*.{ts,tsx}',
      ],
      exclude: [
        ...coverageConfigDefaults.exclude,
        '**/*.test.{ts,tsx}',
        '**/*.a11y.test.{ts,tsx}',
        '**/*.d.ts',
        '**/vitest.setup.ts',
        'apps/api/src/server.ts',
        'apps/api/src/db/schema/**',
        'apps/api/src/db/migrations/**',
        'apps/api/src/db/seed/drizzle-rbac-store.ts',
        'apps/api/src/db/seed/fixtures/**',
        'apps/api/src/db/seed/seed-catalogs.ts',
        'apps/api/src/db/seed/seed-fixtures.ts',
        'apps/api/src/db/test/**',
        'apps/web/src/app/**',
        'apps/web/src/lib/design-tokens/tokens.generated.ts',
        'apps/web/src/lib/design-tokens/types.ts',
      ],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
      reportOnFailure: true,
    },
  },
})
