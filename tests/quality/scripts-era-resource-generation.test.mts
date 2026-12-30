import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const originalArgv = process.argv
const originalCwd = process.cwd()
let temporaryDirectory: string

beforeEach(() => {
  temporaryDirectory = nodeFs.mkdtempSync(
    path.join(nodeOs.tmpdir(), 'goonk-resgen-'),
  )
})

afterEach(() => {
  process.argv = originalArgv
  process.chdir(originalCwd)
  vi.resetModules()
  vi.restoreAllMocks()
  nodeFs.rmSync(temporaryDirectory, { recursive: true, force: true })
})

function writeTreeFile(root: string, rel: string, content: unknown): void {
  const file = path.join(root, rel)

  nodeFs.mkdirSync(path.dirname(file), { recursive: true })
  nodeFs.writeFileSync(
    file,
    typeof content === 'string' || Buffer.isBuffer(content)
      ? content
      : JSON.stringify(content),
  )
}

it('covers import-era-resource-generation explicit args and default arg fallbacks', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = temporaryDirectory
  const srcDir = path.join(tmp, 'src-tum')
  const dstDir = path.join(tmp, 'dst-tum')

  writeTreeFile(
    tmp,
    'src-tum/Data/s/-1000 tum - Archer.erm',
    '!!UN:C4950323/4/9999;!!UN:C4950736/4/9999;!!UN:C7691000/4/9999;\n',
  )
  writeTreeFile(
    tmp,
    'src-tum/Data/Creatures/133.cfg',
    'ResGen_Type=4\nResGen_Amount=1\n',
  )
  writeTreeFile(tmp, 'src-tum/Data/Creatures/151.cfg', 'Name=Diamond\n')
  writeTreeFile(tmp, 'work/vcmi-wasm/config/creatures/neutral.json', {
    crystalDragon: {
      abilities: { crystals: { type: 'SPECIAL_CRYSTAL_GENERATION' } },
    },
  })
  writeTreeFile(
    tmp,
    'mod/wake-of-gods/Mods/level8Units/content/config/creatures/diamondDragon.json',
    {
      diamondDragon: {
        abilities: {
          generateGems: { type: 'GENERATE_RESOURCE', subtype: 'gems' },
        },
      },
    },
  )
  writeTreeFile(tmp, 'dst-tum/content/config/era-bridge-runtime.json', {
    schemaVersion: 1,
    creatures: {},
  })
  writeTreeFile(tmp, 'dst-tum/mod.json', {})
  process.chdir(tmp)

  vi.resetModules()

  if (originalArgv[0] === undefined) {
    throw new Error('Missing Node executable')
  }

  process.argv = [originalArgv[0], 'import.mjs', srcDir, dstDir]
  await import('../../scripts/import-era-resource-generation.mjs')
  vi.resetModules()
  process.argv = [originalArgv[0], 'import.mjs', srcDir, dstDir]
  await import('../../scripts/import-era-resource-generation.mjs')

  expect(logSpy).toHaveBeenCalledTimes(2)

  vi.resetModules()
  process.argv = [originalArgv[0], 'import.mjs']

  await expect(
    import('../../scripts/import-era-resource-generation.mjs'),
  ).rejects.toThrow()
})
