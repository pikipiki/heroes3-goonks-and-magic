import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('../..', import.meta.url)),
  test: {
    include: ['tests/quality/*.test.mjs'],
    coverage: {
      provider: 'v8',
      include: ['web/native-dialog.mjs'],
      reportsDirectory: 'tests/quality/coverage',
      reporter: ['text', 'json-summary', 'lcov'],
      thresholds: {lines: 100, statements: 100, functions: 100, branches: 100, perFile: true},
    },
  },
});
