import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const temporaryDirs = []
const originalArgv = process.argv
const originalCwd = process.cwd()

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))

  temporaryDirs.push(dir)

  return dir
}

function writeTree(root, rel, content) {
  const file = path.join(root, rel)

  nodeFs.mkdirSync(path.dirname(file), { recursive: true })
  nodeFs.writeFileSync(
    file,
    typeof content === 'string' ? content : JSON.stringify(content),
  )
}

afterEach(() => {
  process.argv = originalArgv
  process.chdir(originalCwd)
  vi.resetModules()
  vi.doUnmock('../../scripts/era-bridge/erm-options.mjs')
  vi.doUnmock('../../scripts/era-bridge/objects/production-resolvers.mjs')
  vi.doUnmock('../../scripts/era-bridge/artifacts/artifacts.mjs')
  vi.doUnmock('../../scripts/era-bridge/artifacts/original-retaliation157.mjs')
  vi.restoreAllMocks()

  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers report-priority-coverage guards, option compilation, and actor obligations', async () => {
  const tmp = makeTempDir('goonk-prio-')
  const srcDir = path.join(tmp, 'tum-src')
  const reviewFile = path.join(tmp, 'review.json')
  const towns = [
    'castle',
    'rampart',
    'tower',
    'inferno',
    'necropolis',
    'dungeon',
    'stronghold',
    'fortress',
    'conflux',
  ]

  for (const name of towns) {
    writeTree(tmp, `mod/tum-era/content/config/${name}.json`, {
      [`core:${name}`]: {
        town: { creatures: [['core:pikeman', 'customUnit']] },
      },
    })
  }

  writeTree(tmp, 'outputs/wog-priorities-0.4.145/.keep', '')
  writeTree(srcDir, 'Data/s/Third Upgrade Mod.erm', 'erm-source')
  writeTree(srcDir, 'Data/Creatures/300.cfg', 'UpgradesTo=301\n')
  writeTree(srcDir, 'Data/Creatures/302.cfg', 'Level=7\n')
  writeTree(tmp, 'review.json', {
    records: [
      { eraId: 300, obligations: [{ code: 'custom-300' }] },
      { eraId: 301, obligations: [{ code: 'custom-301' }] },
    ],
  })
  process.chdir(tmp)

  const runReport = async (args, blockCount = 4) => {
    vi.resetModules()

    const blocks = Array.from({ length: blockCount }, (unused, idx) => {
      void unused

      return idx === 0
        ? 'WOG_OPT_8TH_MONSTERS !!FU&y99=0:E; !!UN:T0/7/0/300; !!UN:T1/7/0/302;'
        : `block-${idx}`
    })
    let callNum = 0

    vi.doMock('../../scripts/era-bridge/erm-options.mjs', () => ({
      originalRosterOptionBlocks: () => blocks,
      compileRosterOptionBlock: (_blk, ctx) => {
        ctx.resolveTown(0)
        callNum += 1

        if (callNum === 1) throw new Error('blocked-option')

        return { executed: true }
      },
    }))
    vi.doMock(
      '../../scripts/era-bridge/objects/production-resolvers.mjs',
      () => ({
        createProductionObjectResolvers: () => ({
          resolveCreature: (unitId) =>
            unitId === 300 ? 'tum-era:u300' : undefined,
        }),
        readJsonc: (file) => JSON.parse(nodeFs.readFileSync(file, 'utf8')),
      }),
    )
    process.argv = [originalArgv[0], 'report.mjs', ...args]
    await import('../../scripts/era-bridge/report-priority-coverage.mjs')
  }

  await expect(runReport([])).rejects.toThrow(/review report required/)
  await expect(runReport([srcDir, reviewFile], 2)).rejects.toThrow(
    /block shape/,
  )

  await runReport([srcDir, reviewFile], 4)

  const out = JSON.parse(
    nodeFs.readFileSync(
      path.join(tmp, 'outputs/wog-priorities-0.4.145/remaining-source.json'),
      'utf8',
    ),
  )

  expect(out.priorities[5].sourceActors).toHaveLength(2)

  writeTree(tmp, 'review.json', { records: [] })
  await runReport([srcDir, reviewFile], 4)
})

function seedScopeWorkspace(tmp, srcDir) {
  writeTree(tmp, 'mod/tum-era/mod.json', { artifacts: ['config/arts.json'] })
  writeTree(tmp, 'mod/tum-era/content/config/arts.json', {
    artifact171: { text: { name: 'Active 171' } },
    helperKey: {},
  })
  writeTree(
    tmp,
    'mod/wake-of-gods/Mods/artifacts/content/config/artifacts/crimsonShieldOfRetribution.json',
    {
      crimsonShieldOfRetribution: {
        text: { name: 'Crimson Shield' },
        bonuses: { defence: { type: 'PRIMARY_SKILL', val: 2 } },
      },
    },
  )
  writeTree(tmp, 'work/vcmi-wasm/config/spells/base.json', {
    bolt: { index: 1 },
  })
  writeTree(tmp, 'work/vcmi-wasm/config/spells/ignore.txt', 'skip')
  writeTree(tmp, 'work/vcmi-wasm/config/artifacts.json', {
    centaurAxe: { index: 7 },
  })
  writeTree(srcDir, 'Lang/TUM_Artifacts.json', {
    era: {
      artifacts: {
        171: { name: 'A171' },
        267: { name: 'Cape' },
        268: { name: 'NoCfg' },
        50: { name: 'Ignored' },
      },
    },
  })
  writeTree(srcDir, 'Data/artifacts/157.cfg', 'Defence=2\n')
  writeTree(srcDir, 'Data/artifacts/171.cfg', 'Attack=1\n')
  writeTree(srcDir, 'Data/artifacts/267.cfg', 'Spells=1\n')
  writeTree(srcDir, 'Data/s/a.erm', '!?OB1;\n!!HE:B1;\n!!UN:C1/2/3;\n')
  writeTree(srcDir, 'Data/s/readme.txt', 'skip')
}

it('covers report-complete-source-scope with and without shield registry, 157/267, and defaults', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-scope-')
  const srcDir = path.join(tmp, 'tum-src')
  const outPath = path.join(tmp, 'out/scope.json')

  seedScopeWorkspace(tmp, srcDir)
  process.chdir(tmp)

  const runScope = async (args, withShield = true) => {
    const shieldFile = path.join(
      tmp,
      'mod/tum-era/content/config/era-original-retaliation-shield.json',
    )

    if (withShield) {
      writeTree(
        tmp,
        'mod/tum-era/content/config/era-original-retaliation-shield.json',
        { ok: true },
      )
    } else {
      nodeFs.rmSync(shieldFile, { force: true })
    }

    vi.resetModules()
    vi.doMock(
      '../../scripts/era-bridge/objects/production-resolvers.mjs',
      () => ({
        createProductionObjectResolvers: () => ({
          resolveCreature: () => 'core:pikeman',
        }),
        readJsonc: (file) => JSON.parse(nodeFs.readFileSync(file, 'utf8')),
      }),
    )
    vi.doMock('../../scripts/era-bridge/artifacts/artifacts.mjs', () => ({
      SPECIALS: { 267: ['silence'] },
      compileArtifact: ({ resolveSpell, resolveArtifact }) => {
        resolveSpell(1)
        resolveSpell(999)
        resolveArtifact(7)
        resolveArtifact(171)
        resolveArtifact(999)

        return { adapters: ['a'], diagnostics: [] }
      },
    }))
    vi.doMock(
      '../../scripts/era-bridge/artifacts/original-retaliation157.mjs',
      () => ({
        ORIGINAL_RETALIATION_SHIELD: 'shield-157',
        validateOriginalRetaliationShield: vi.fn(),
      }),
    )
    process.argv = [originalArgv[0], 'scope.mjs', ...args]
    await import('../../scripts/era-bridge/report-complete-source-scope.mjs')
  }

  await runScope([srcDir, outPath], true)

  const first = JSON.parse(nodeFs.readFileSync(outPath, 'utf8'))

  expect(first.summary.activeArtifacts).toBe(2)

  writeTree(
    tmp,
    'mod/wake-of-gods/Mods/artifacts/content/config/artifacts/crimsonShieldOfRetribution.json',
    {
      crimsonShieldOfRetribution: {
        text: { name: 'Crimson Shield' },
        bonuses: { defence: { type: 'PRIMARY_SKILL', val: 9 } },
      },
    },
  )
  await runScope([srcDir, outPath], true)

  await runScope([srcDir, outPath], false)

  const second = JSON.parse(nodeFs.readFileSync(outPath, 'utf8'))

  expect(second.summary.activeArtifacts).toBe(1)

  nodeFs.rmSync(path.join(srcDir, 'Data/artifacts/157.cfg'))
  await runScope([srcDir, outPath], false)

  await expect(runScope([], false)).rejects.toThrow()
  expect(logSpy).toHaveBeenCalled()
})
