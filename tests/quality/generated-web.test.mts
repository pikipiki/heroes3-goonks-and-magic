import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { copyPublicWeb } from '../../scripts/copy-public-tree.mjs'

const temporaryDirectories: string[] = []

function makeTempDir(): string {
  const directory = nodeFs.mkdtempSync(
    path.join(nodeOs.tmpdir(), 'goonk-generated-web-'),
  )

  temporaryDirectories.push(directory)

  return directory
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    nodeFs.rmSync(directory, { recursive: true, force: true })
  }
})

it('assembles hand-written and generated modules at their existing public paths', () => {
  const root = makeTempDir()
  const webSources = path.join(root, 'web', 'ui')
  const generated = path.join(root, 'generated', 'web', 'ui')
  const published = path.join(root, 'dist', 'web')
  const source = "import './controls.mjs'\n"

  nodeFs.mkdirSync(webSources, { recursive: true })
  nodeFs.mkdirSync(generated, { recursive: true })
  nodeFs.writeFileSync(path.join(webSources, 'controls.mjs'), 'export {}\n')
  nodeFs.writeFileSync(path.join(generated, 'screen.mjs'), source)
  copyPublicWeb(root, published)

  expect(
    nodeFs.readFileSync(path.join(published, 'ui/screen.mjs'), 'utf8'),
  ).toBe(source)
  expect(
    nodeFs.readFileSync(path.join(published, 'ui/controls.mjs'), 'utf8'),
  ).toBe('export {}\n')
  expect(nodeFs.existsSync(path.join(root, 'web/ui/screen.mjs'))).toBe(false)
})

it('rejects a generated module that collides with a hand-written path', () => {
  const root = makeTempDir()
  const webSources = path.join(root, 'web')
  const generated = path.join(root, 'generated', 'web')
  const published = path.join(root, 'dist', 'web')

  nodeFs.mkdirSync(webSources)
  nodeFs.mkdirSync(generated, { recursive: true })
  nodeFs.writeFileSync(path.join(webSources, 'screen.mjs'), 'original')
  nodeFs.writeFileSync(path.join(generated, 'screen.mjs'), 'duplicate')

  expect(() => copyPublicWeb(root, published)).toThrow()
  expect(nodeFs.readFileSync(path.join(published, 'screen.mjs'), 'utf8')).toBe(
    'original',
  )
})

it('assembles the previous tree when the generated directory is absent', () => {
  const root = makeTempDir()
  const webSources = path.join(root, 'web')
  const published = path.join(root, 'dist', 'web')

  nodeFs.mkdirSync(webSources)
  nodeFs.writeFileSync(path.join(webSources, 'screen.mjs'), 'export {}\n')
  copyPublicWeb(root, published)

  expect(nodeFs.readFileSync(path.join(published, 'screen.mjs'), 'utf8')).toBe(
    'export {}\n',
  )
})

it('rejects generated links before copying their target', () => {
  const root = makeTempDir()
  const webSources = path.join(root, 'web')
  const generated = path.join(root, 'generated', 'web')
  const published = path.join(root, 'dist', 'web')
  const modulePath = path.join(webSources, 'screen.mjs')

  nodeFs.mkdirSync(webSources)
  nodeFs.mkdirSync(generated, { recursive: true })
  nodeFs.writeFileSync(modulePath, 'export {}\n')
  nodeFs.symlinkSync(modulePath, path.join(generated, 'linked.mjs'))

  expect(() => copyPublicWeb(root, published)).toThrow(
    'Unsupported generated web entry',
  )
  expect(nodeFs.existsSync(path.join(published, 'linked.mjs'))).toBe(false)
})
