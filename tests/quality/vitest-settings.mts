import { existsSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { coveredModules } from './covered-modules.mjs'
import type { Plugin } from 'vitest/config'

const WEB_PREFIX = `web${sep}`
const GENERATED_PREFIX = `generated${sep}`
const GENERATED_WEB_PREFIX = GENERATED_PREFIX + WEB_PREFIX
const MODULE_SPECIFIER = /^([^?#]+\.mjs)([?#].*)?$/u

const STORAGE_PAGES = /\/web\/(?:storage-cleanup|install|game-menu)\.mjs$/u
const SITE_BUILDER = /\/work\/browser-tests\/build-goonk\.mjs(?:\?|$)/u

const REACT_TESTING_LIBRARY =
  '@testing-library/react/dist/@testing-library/react.esm.js'
const QUALITY_PACKAGES = {
  '@testing-library/react': REACT_TESTING_LIBRARY,
  '@testing-library/user-event': '@testing-library/user-event',
  'storybook/test': 'storybook/test',
}

function pathOf(name: string): string {
  return fileURLToPath(new URL(`../../${name}`, import.meta.url))
}

function resolvePackages(
  packages: Readonly<Record<string, string>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(packages).map(([name, entry]) => [
      name,
      fileURLToPath(import.meta.resolve(entry)),
    ]),
  )
}

export function findStoredWebModule(
  source: string,
  importer: string,
  repository: string,
): string | null {
  const match = MODULE_SPECIFIER.exec(source)
  const specifier = match?.[1]

  if (!specifier) {
    return null
  }

  const isLocal = isAbsolute(specifier) || specifier.startsWith('./')
  const isRelative = specifier.startsWith('../')

  if (!isLocal && !isRelative) {
    return null
  }

  const imported = resolve(dirname(importer), specifier)
  const repositoryPath = relative(repository, imported)
  let alternate: string

  if (repositoryPath.startsWith(WEB_PREFIX)) {
    alternate = resolve(repository, GENERATED_PREFIX + repositoryPath)
  } else if (repositoryPath.startsWith(GENERATED_WEB_PREFIX)) {
    alternate = resolve(
      repository,
      repositoryPath.slice(GENERATED_PREFIX.length),
    )
  } else {
    return null
  }

  if (existsSync(imported) || !existsSync(alternate)) {
    return null
  }

  return alternate + (match?.[2] ?? '')
}

export function findRuntime(source: string, importer = ''): string | null {
  if (source === '../opfs-worker.js' && STORAGE_PAGES.test(importer)) {
    return pathOf('work/vcmi-wasm/lib/html5/opfs-worker.js')
  }

  if (
    source === './web/ui/material-components.mjs' &&
    importer.endsWith('/web/hosting-bootstrap.mjs')
  ) {
    return pathOf('web/ui/material-components.mjs')
  }

  const repository = pathOf('')

  return findStoredWebModule(source, importer, repository)
}

export function replaceImageTools(
  code: string,
  moduleId: string,
): string | null {
  if (!SITE_BUILDER.test(moduleId)) {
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
}

const publicRuntimeAliases: Plugin = {
  name: 'goonk-public-runtime-aliases',
  enforce: 'pre',
  resolveId: findRuntime,
  transform: replaceImageTools,
}

export default defineConfig({
  root: pathOf(''),
  resolve: {
    alias: {
      ...resolvePackages(QUALITY_PACKAGES),
      react: pathOf('node_modules/react'),
      'react-dom': pathOf('node_modules/react-dom'),
    },
    dedupe: ['react', 'react-dom', '@mui/material', '@emotion/react'],
  },
  plugins: [publicRuntimeAliases],
  test: {
    testTimeout: 20000,
    setupFiles: ['tests/quality/vitest-unit-transport.mjs'],
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['tests/quality/*.test.{mjs,mts}'],
          exclude: [
            'tests/quality/loading-runtime.test.mjs',
            'tests/quality/*.dom.test.{mjs,mts}',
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
            'tests/quality/*.dom.test.{mjs,mts}',
          ],
        },
      },
      {
        extends: true,
        test: {
          name: 'react',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/quality/react-testing-setup.mts'],
          server: { deps: { inline: [REACT_TESTING_LIBRARY] } },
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
