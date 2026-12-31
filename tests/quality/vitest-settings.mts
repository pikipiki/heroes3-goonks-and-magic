import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import typescript from 'typescript'
import { defineConfig } from 'vitest/config'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { coveredModules } from './covered-modules.mts'
import type { Plugin } from 'vitest/config'

const WEB_PREFIX = `web${sep}`
const GENERATED_PREFIX = `generated${sep}`
const GENERATED_WEB_PREFIX = GENERATED_PREFIX + WEB_PREFIX
const MODULE_SPECIFIER = /^([^?#]+\.mjs)([?#].*)?$/u
const RELATIVE_WEB_ASSET = /^\.{1,2}\/[^?#]+\.[a-z][a-z0-9]*(?:[?#].*)?$/iu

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
    const repository = pathOf('')
    const module = findBrowserModuleFile(
      repository,
      'web/ui/material-components.mjs',
    )

    return module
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
      "import sharp from '../../tests/quality/vitest-sharp-stub.mts';",
    )
    .replace(
      "import JSON5 from 'json5';",
      "import JSON5 from '../../tests/quality/vitest-json5-stub.mts';",
    )
}

function staticAssetArgument(
  node: typescript.Node,
): typescript.StringLiteral | undefined {
  const parent = node.parent

  if (
    !typescript.isNewExpression(parent) ||
    parent.expression.getText() !== 'URL'
  ) {
    return undefined
  }

  const argumentsList = parent.arguments

  assert(argumentsList, 'A URL containing import.meta.url has arguments')

  const [asset, base] = argumentsList
  const isLiteral = asset !== undefined && typescript.isStringLiteral(asset)

  if (!isLiteral || base !== node) {
    return undefined
  }

  return RELATIVE_WEB_ASSET.test(asset.text) ? asset : undefined
}

function relocateAsset(
  filename: string,
  served: string,
  asset: string,
): string {
  const absolute = resolve(dirname(served), asset)
  const lookup = relative(dirname(filename), absolute).split(sep).join('/')

  return lookup
}

export function restoreWebModuleUrl(code: string, moduleId: string): string {
  const match = MODULE_SPECIFIER.exec(moduleId)
  const filename = match?.[1]

  if (!filename || !code.includes('import.meta.url')) {
    return code
  }

  const storedFile = filename
  const repository = pathOf('')
  const repositoryPath = relative(repository, storedFile)

  if (!repositoryPath.startsWith(GENERATED_WEB_PREFIX)) {
    return code
  }

  const storedPath = '/' + repositoryPath.split(sep).join('/')
  const publicPath = storedPath.replace('/generated/web/', '/web/')
  const quotedStored = JSON.stringify(storedPath)
  const quotedPublic = JSON.stringify(publicPath)
  const replacement = `import.meta.url.replace(${quotedStored}, ${quotedPublic})`
  const servedFile = resolve(repository, publicPath.slice(1))
  const source = typescript.createSourceFile(
    storedFile,
    code,
    typescript.ScriptTarget.Latest,
    true,
  )
  const edits = new Map<typescript.Node, string>()

  function collect(node: typescript.Node): void {
    if (
      typescript.isPropertyAccessExpression(node) &&
      node.name.text === 'url'
    ) {
      const owner = node.expression

      if (
        typescript.isMetaProperty(owner) &&
        owner.keywordToken === typescript.SyntaxKind.ImportKeyword
      ) {
        const asset = staticAssetArgument(node)

        if (asset) {
          const lookup = relocateAsset(storedFile, servedFile, asset.text)

          edits.set(asset, JSON.stringify(lookup))
        } else {
          edits.set(node, replacement)
        }
      }
    }

    typescript.forEachChild(node, collect)
  }

  collect(source)
  let transformed = code

  const orderedEdits = [...edits].reverse()

  for (const [expression, text] of orderedEdits) {
    const start = expression.getStart(source)
    const before = transformed.slice(0, start)
    const after = transformed.slice(expression.end)

    transformed = before + text + after
  }

  return transformed
}

export function transformRuntime(
  code: string,
  moduleId: string,
): string | null {
  const imageTools = replaceImageTools(code, moduleId)

  if (imageTools !== null) {
    return imageTools
  }

  const restored = restoreWebModuleUrl(code, moduleId)

  return restored === code ? null : restored
}

const publicRuntimeAliases: Plugin = {
  name: 'goonk-public-runtime-aliases',
  enforce: 'pre',
  resolveId: findRuntime,
  transform: transformRuntime,
}

const ASSERTION_REPLAY_SETUP = process.env['GOONK_MIGRATION_ASSERTIONS']
  ? ['tests/quality/migration-assertion-replay.mts']
  : []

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
    testTimeout: 60000,
    setupFiles: [
      'tests/quality/vitest-unit-transport.mts',
      ...ASSERTION_REPLAY_SETUP,
    ],
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['tests/quality/*.test.{mjs,mts}'],
          exclude: [
            'tests/quality/loading-runtime.test.{mjs,mts}',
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
            'tests/quality/loading-runtime.test.{mjs,mts}',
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
