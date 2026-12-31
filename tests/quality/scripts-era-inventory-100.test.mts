import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { inventoryErm } from '../../scripts/era-bridge/compatibility/erm-inventory.mjs'
import {
  hashBytes,
  seedCompatibilityWorkspace,
} from './scripts-era-inventory-fixtures.mts'

const FRONTEND_REFERENCE = 'web/compatibility-fixture.mjs'
const FRONTEND_SOURCE = 'export const fixture = true\n'

import { required } from '../../src/browser/required-value.mts'
import type { InventoryOptions } from './scripts-era-inventory-fixtures.types.mts'
import type { InventoryReport } from './scripts-era-inventory-100.test.types.mts'

function makeBindings(
  sourceRoot: string,
  overrides: { dwellingParser?: string } = {},
) {
  const ermPath = 'Data/s/good-replacer.erm'
  const parsed = inventoryErm(
    nodeFs.readFileSync(path.join(sourceRoot, ermPath)),
    ermPath,
  )
  const boundEvt = required(parsed.events[1], 'bound event')

  return {
    dwellingParser: 'scripts/era-bridge/objects/objects.mjs',
    events: [
      {
        id: 'bind-1',
        file: boundEvt.source.file,
        line: boundEvt.source.line,
        codeSha256: boundEvt.source.codeSha256,
        scope: 'bound event',
        status: 'partial',
        artifacts: [171],
        implementation: ['scripts/era-bridge/mech.mjs'],
        evidence: ['tests/mech.test.mjs'],
      },
    ],
    mechanisms: [
      {
        id: 'mech-1',
        implementation: ['scripts/era-bridge/mech.mjs', FRONTEND_REFERENCE],
        evidence: ['tests/mech.test.mjs'],
      },
    ],
    backlog: [],
    ...overrides,
  }
}

async function runInventory(
  tempDirs: string[],
  opts: InventoryOptions = {},
  bindingOverrides: { dwellingParser?: string } = {},
): Promise<InventoryReport> {
  vi.resetModules()

  const baseDir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-inv-'))

  tempDirs.push(baseDir)

  const { projectRoot, sourceRoot } = seedCompatibilityWorkspace(baseDir, opts)
  const storedModule = path.join(projectRoot, 'generated', FRONTEND_REFERENCE)

  nodeFs.mkdirSync(path.dirname(storedModule), { recursive: true })
  nodeFs.writeFileSync(storedModule, FRONTEND_SOURCE)

  vi.doMock(
    '../../scripts/era-bridge/objects/production-resolvers.mjs',
    async () => {
      const actual = await vi.importActual<
        typeof import('../../scripts/era-bridge/objects/production-resolvers.mjs')
      >('../../scripts/era-bridge/objects/production-resolvers.mjs')

      return {
        ...actual,
        createProductionObjectResolvers: () => ({
          resolveCreature: (sourceId: number) =>
            sourceId === 252 || sourceId === 0
              ? 'tum-era:divinePhoenix'
              : undefined,
        }),
      }
    },
  )
  vi.doMock('../../scripts/era-bridge/objects/objects.mjs', () => ({
    parseReplacementScript: (_text: string, { source }: { source: string }) => {
      if (source.includes('bad-replacer-code')) {
        const err: NodeJS.ErrnoException = new Error('coded')

        err.code = 'BAD_REPLACER'

        throw err
      }

      if (source.includes('bad-replacer-msg')) {
        throw new Error('plain-failure')
      }

      return {
        id: 'rep-1',
        targetType: 16,
        targetSubtype: 1,
        enabled: true,
        conditions: [],
        rules: [],
      }
    },
    parseDwellingTable: () => [
      { objectType: 17, objectSubtype: 0, creatureIds: [0, 99] },
    ],
  }))

  const { buildCompatibilityInventory } =
    await import('../../scripts/era-bridge/compatibility/inventory.mjs')

  return buildCompatibilityInventory({
    projectRoot,
    sourceRoot,
    bindings: makeBindings(sourceRoot, bindingOverrides),
  })
}

describe('scripts/era-bridge/compatibility/inventory.mjs coverage', () => {
  const tempDirs: string[] = []

  afterEach(() => {
    vi.doUnmock('../../scripts/era-bridge/objects/production-resolvers.mjs')
    vi.doUnmock('../../scripts/era-bridge/objects/objects.mjs')
    vi.restoreAllMocks()
    vi.resetModules()

    while (tempDirs.length > 0) {
      nodeFs.rmSync(required(tempDirs.pop(), 'temporary directory'), {
        recursive: true,
        force: true,
      })
    }
  })

  it('builds complete compatibility inventories across full and minimal trees', async () => {
    const full = await runInventory(tempDirs, {})

    const mechanism = required(full.nativeMechanisms[0], 'native mechanism')

    expect(mechanism.implementation).toContainEqual({
      file: FRONTEND_REFERENCE,
      sha256: hashBytes(FRONTEND_SOURCE),
    })
    expect(full.summary.sourcePlugins).toBe(1)
    expect(full.summary.acceptedOfflineReplacers).toBe(1)
    expect(full.summary.registeredBanks).toBe(1)
    expect(full.summary.registeredDwellings).toBe(1)
    expect(full.uncataloguedArtifactConfigs).toHaveLength(1)

    const actorConfig = full.creatureConfigs.find((cfg) => cfg.sourceId === 252)

    if (actorConfig === undefined) {
      throw new Error('Missing configuration')
    }

    if (actorConfig.historicalWholeActorContract === undefined) {
      throw new Error('Missing proof')
    }

    expect(actorConfig.historicalWholeActorContract.scope).toBe('full')

    const minimal = await runInventory(tempDirs, {
      withPlugins: false,
      omitObjects: true,
      badShield: true,
    })

    expect(minimal.summary.sourcePlugins).toBe(0)
    expect(minimal.summary.objectDefinitions).toBe(0)

    const shield = required(
      minimal.artifacts.find((art) => art.sourceId === 157),
      'shield',
    )

    expect(shield.active).toBe(false)
  })

  it('enforces reference safety, ERM parsing, XP integrity and actor proof guards', async () => {
    await expect(
      runInventory(tempDirs, {}, { dwellingParser: '/abs/path' }),
    ).rejects.toThrow(/Unsafe reference/)
    await expect(
      runInventory(tempDirs, {}, { dwellingParser: '../escape' }),
    ).rejects.toThrow(/Unsafe reference/)
    await expect(
      runInventory(tempDirs, {}, { dwellingParser: 'some-dir' }),
    ).rejects.toThrow(/Missing reference/)
    await expect(runInventory(tempDirs, { badErm: true })).rejects.toThrow(
      /Unparsed ERM/,
    )
    await expect(
      runInventory(tempDirs, { badArchiveHash: true }),
    ).rejects.toThrow(/Changed admitted source archive/)
    await expect(
      runInventory(tempDirs, { badContractsHash: true }),
    ).rejects.toThrow(/Changed XP contracts/)
    await expect(
      runInventory(tempDirs, { badPolicyHash: true }),
    ).rejects.toThrow(/Changed XP activation/)
    await expect(runInventory(tempDirs, { validXpCount: 2 })).rejects.toThrow(
      /Incomplete43-row XP proof mapping/,
    )
    await expect(
      runInventory(tempDirs, { staleActorProof: true }),
    ).rejects.toThrow(/Stale actor CFG proof/)
  })
})
