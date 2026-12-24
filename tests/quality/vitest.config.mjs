import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { coveredModules } from './covered-modules.mjs'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

function publicRuntimeAliases() {
  return {
    name: 'goonk-public-runtime-aliases',
    enforce: 'pre',
    resolveId(source, importer) {
      if (
        source === '../opfs-worker.js' &&
        (importer?.endsWith('/web/storage-page.mjs') ||
          importer?.endsWith('/web/install.mjs') ||
          importer?.endsWith('/web/game-menu.mjs'))
      ) {
        return fileURLToPath(
          new URL(
            '../../work/vcmi-wasm/lib/html5/opfs-worker.js',
            import.meta.url,
          ),
        )
      }
      if (
        source === './web/ui/material-components.mjs' &&
        importer?.endsWith('/web/hosting-bootstrap.mjs')
      ) {
        return fileURLToPath(
          new URL('../../web/ui/material-components.mjs', import.meta.url),
        )
      }
      return null
    },
    transform(code, moduleId) {
      if (
        !moduleId.split('?')[0].endsWith('/work/browser-tests/build-goonk.mjs')
      ) {
        return null
      }
      return code
        .replace(
          "import sharp from 'sharp';",
          "import sharp from '../../tests/quality/vitest-sharp-stub.mjs';",
        )
        .replace(
          "import JSON5 from 'json5';",
          "import JSON5 from '../../tests/quality/vitest-json5-stub.mjs';",
        )
    },
  }
}

export default defineConfig({
  root: repoRoot,
  resolve: {
    alias: {
      'storybook/test': fileURLToPath(import.meta.resolve('storybook/test')),
      react: fileURLToPath(
        new URL('../../node_modules/react', import.meta.url),
      ),
      'react-dom': fileURLToPath(
        new URL('../../node_modules/react-dom', import.meta.url),
      ),
    },
    dedupe: ['react', 'react-dom', '@mui/material', '@emotion/react'],
  },
  plugins: [publicRuntimeAliases()],
  test: {
    testTimeout: 20000,
    setupFiles: ['tests/quality/vitest-unit-transport.mjs'],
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
            'src/**/*.test.{ts,tsx}',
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
