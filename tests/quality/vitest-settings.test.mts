import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { expect, it, vi } from 'vitest'
import { coveredModules } from './covered-modules.mts'
import publicConfig from './vitest.config.mts'
import config, {
  findRuntime,
  findStoredWebModule,
  replaceImageTools,
  restoreWebModuleUrl,
  transformRuntime,
} from './vitest-settings.mts'

const ROOT = resolve(import.meta.dirname, '../..')
const WORKER = '../opfs-worker.js'
const MATERIAL = './web/ui/material-components.mjs'
const BUILDER = '/fixture/work/browser-tests/build-goonk.mjs'

it('is the configuration that Vitest reads', () => {
  expect(publicConfig).toBe(config)
})

it('loads assertion tracing when requested for a migration replay', async () => {
  vi.stubEnv('GOONK_MIGRATION_ASSERTIONS', 'assertions.ndjson')
  vi.resetModules()

  try {
    const { default: replayConfig } = await import('./vitest-settings.mts')

    expect(replayConfig.test?.setupFiles).toContain(
      'tests/quality/migration-assertion-replay.mts',
    )
  } finally {
    vi.unstubAllEnvs()
    vi.resetModules()
  }
})

it('asks for complete coverage of every listed module', () => {
  expect(config.test?.coverage).toMatchObject({
    include: coveredModules,
    thresholds: {
      lines: 100,
      statements: 100,
      functions: 100,
      branches: 100,
      perFile: true,
    },
  })
})

it('cleans the page after each React test', () => {
  expect(config.test?.projects).toMatchObject([
    { test: { name: 'node' } },
    { test: { name: 'dom', environment: 'jsdom' } },
    {
      test: {
        name: 'react',
        environment: 'jsdom',
        include: ['src/**/*.test.{ts,tsx}'],
        setupFiles: ['tests/quality/react-testing-setup.mts'],
      },
    },
  ])
})

it.each(['storage-cleanup.mjs', 'install.mjs', 'game-menu.mjs'])(
  'finds the storage worker used by %s',
  (name) => {
    expect(findRuntime(WORKER, `/fixture/web/${name}`)).toBe(
      resolve(ROOT, 'work/vcmi-wasm/lib/html5/opfs-worker.js'),
    )
  },
)

it('finds the components used before the page is ready', () => {
  expect(findRuntime(MATERIAL, '/fixture/web/hosting-bootstrap.mjs')).toBe(
    resolve(ROOT, 'generated/web/ui/material-components.mjs'),
  )
})

it.each([
  [WORKER, undefined],
  [WORKER, '/fixture/web/other.mjs'],
  [MATERIAL, undefined],
  [MATERIAL, '/fixture/web/other.mjs'],
  ['./other.mjs', '/fixture/web/install.mjs'],
])('leaves %s imported by %s to the usual resolution', (source, importer) => {
  expect(findRuntime(source, importer)).toBeNull()
})

it('replaces the image tools of the site builder only', () => {
  const code = "import sharp from 'sharp';\nimport JSON5 from 'json5';\n"
  const replaced =
    "import sharp from '../../tests/quality/vitest-sharp-stub.mts';\nimport JSON5 from '../../tests/quality/vitest-json5-stub.mts';\n"

  expect(replaceImageTools(code, `${BUILDER}?source`)).toBe(replaced)
  expect(transformRuntime(code, `${BUILDER}?source`)).toBe(replaced)
  expect(replaceImageTools(code, '/fixture/other.mjs')).toBeNull()
})

it('resolves relocated test imports at the tracked file and preserves query strings', () => {
  const repository = mkdtempSync(resolve(tmpdir(), 'goonk-runtime-imports-'))
  const generated = resolve(repository, 'generated/web')
  const browser = resolve(repository, 'web')
  const importer = resolve(repository, 'tests/example.test.mts')
  const screen = resolve(generated, 'screen.mjs')
  const controls = resolve(browser, 'controls.mjs')
  const expectedScreen = screen + '?fixture'

  try {
    mkdirSync(generated, { recursive: true })
    mkdirSync(browser)
    writeFileSync(screen, 'export {}\n')
    writeFileSync(controls, 'export {}\n')

    expect(
      findStoredWebModule('../web/screen.mjs?fixture', importer, repository),
    ).toBe(expectedScreen)
    expect(findStoredWebModule(screen, importer, repository)).toBeNull()
    expect(findStoredWebModule('./controls.mjs', screen, repository)).toBe(
      controls,
    )
    expect(findStoredWebModule('./missing.mjs', screen, repository)).toBeNull()
    expect(findStoredWebModule('dependency.mjs', screen, repository)).toBeNull()
  } finally {
    rmSync(repository, { recursive: true, force: true })
  }
})

it('preserves the former URLs of relocated resources without changing strings', () => {
  const stored = resolve(ROOT, 'generated/web/screen.mjs')
  const restored =
    'import.meta.url.replace("/generated/web/screen.mjs", "/web/screen.mjs")'
  const code = [
    "const text = 'import.meta.url'",
    'const name = record.url',
    'function target() { return new.target.url }',
    'export const moduleAddress = import.meta.url',
    'export const again = import.meta.url',
    "const icon = new URL('./h3-theme/icon.svg', import.meta.url)",
    'const dynamic = new URL(address, import.meta.url)',
    "const absolute = new URL('/art/map.svg', import.meta.url)",
  ].join('\n')
  const expected = [
    "const text = 'import.meta.url'",
    'const name = record.url',
    'function target() { return new.target.url }',
    'export const moduleAddress = ' + restored,
    'export const again = ' + restored,
    'const icon = new URL("../../web/h3-theme/icon.svg", import.meta.url)',
    'const dynamic = new URL(address, ' + restored + ')',
    "const absolute = new URL('/art/map.svg', " + restored + ')',
  ].join('\n')

  expect(restoreWebModuleUrl(code, stored + '?fixture')).toBe(expected)
  expect(restoreWebModuleUrl(code, resolve(ROOT, 'web/screen.mjs'))).toBe(code)
  expect(restoreWebModuleUrl(code, '/fixture/screen.js')).toBe(code)
  expect(restoreWebModuleUrl('export {}', stored)).toBe('export {}')
  expect(transformRuntime(code, stored + '?fixture')).toBe(expected)
  expect(transformRuntime('export {}', stored)).toBeNull()
})
