import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { coveredModules } from './covered-modules.mjs'

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['tests/quality/*.test.mjs'],
          exclude: [
            'tests/quality/loading-runtime.test.mjs',
            'tests/quality/*.dom.test.mjs',
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          include: [
            'tests/quality/loading-runtime.test.mjs',
            'tests/quality/*.dom.test.mjs',
          ],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: coveredModules,
      reportsDirectory: 'tests/quality/coverage',
      reporter: ['text', 'json-summary', 'lcov'],
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 100,
        perFile: true,
      },
    },
  },
})
