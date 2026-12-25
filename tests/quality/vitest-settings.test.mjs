import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { coveredModules } from './covered-modules.mjs'
import publicConfig from './vitest.config.mjs'
import config from './vitest-settings.mjs'

const [aliases] = config.plugins
const worker = '../opfs-worker.js'
const material = './web/ui/material-components.mjs'
const builder = '/fixture/work/browser-tests/build-goonk.mjs'

it('is the configuration that Vitest reads', () => {
  expect(publicConfig).toBe(config)
})

it('asks for complete coverage of every listed module', () => {
  const { coverage, projects } = config.test

  expect(coverage.include).toEqual(coveredModules)
  expect(coverage.thresholds).toEqual({
    lines: 100,
    statements: 100,
    functions: 100,
    branches: 100,
    perFile: true,
  })
  expect(projects.map(({ test }) => test.name)).toEqual([
    'node',
    'dom',
    'react',
  ])
})

it('cleans the page after each React test', () => {
  const [, , screens] = config.test.projects

  expect(screens.test.environment).toBe('jsdom')
  expect(screens.test.include).toEqual(['src/**/*.test.{ts,tsx}'])
  expect(screens.test.setupFiles).toEqual([
    'tests/quality/react-testing-setup.mjs',
  ])
})

it.each(['storage-page.mjs', 'install.mjs', 'game-menu.mjs'])(
  'finds the storage worker used by %s',
  (name) => {
    expect(aliases.resolveId(worker, `/fixture/web/${name}`)).toBe(
      resolve(config.root, 'work/vcmi-wasm/lib/html5/opfs-worker.js'),
    )
  },
)

it('finds the components used before the page is ready', () => {
  expect(
    aliases.resolveId(material, '/fixture/web/hosting-bootstrap.mjs'),
  ).toBe(resolve(config.root, 'web/ui/material-components.mjs'))
})

it.each([
  [worker, undefined],
  [worker, '/fixture/web/other.mjs'],
  [material, undefined],
  [material, '/fixture/web/other.mjs'],
  ['./other.mjs', '/fixture/web/install.mjs'],
])('leaves %s imported by %s to the usual resolution', (source, importer) => {
  expect(aliases.resolveId(source, importer)).toBeNull()
})

it('replaces the image tools of the site builder only', () => {
  const code = "import sharp from 'sharp';\nimport JSON5 from 'json5';\n"
  const replaced =
    "import sharp from '../../tests/quality/vitest-sharp-stub.mjs';\nimport JSON5 from '../../tests/quality/vitest-json5-stub.mjs';\n"

  expect(aliases.transform(code, `${builder}?source`)).toBe(replaced)
  expect(aliases.transform(code, '/fixture/other.mjs')).toBeNull()
})
