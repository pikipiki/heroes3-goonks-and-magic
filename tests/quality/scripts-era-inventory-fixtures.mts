import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import path from 'node:path'
import {
  buildCrtraits,
  buildLodArchive,
  writeJsonFile,
  writeTextFile,
} from './scripts-tum-fixtures.mts'

import type {
  ExperienceFixture,
  InventoryOptions,
} from './scripts-era-inventory-fixtures.types.mts'

export const hashBytes: (value: string | Buffer) => string = (value) =>
  crypto.createHash('sha256').update(value).digest('hex')

export function buildXpFixture(validCount: number): ExperienceFixture {
  const lines = ['Mon\tB\tMod\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10']
  const policyRows = []
  const contractRows = []
  for (let idx = 0; idx < validCount; idx += 1) {
    const spell = 10 + idx
    lines.push(`252\tA\t#${spell}\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10`)
    policyRows.push({
      sourceLine: idx + 2,
      sourceId: 252,
      code: 'A',
      spell,
      chances: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      executionOwner: 'native',
    })
    contractRows.push({
      key: `252:A:${spell}`,
      passed: true,
      evidenceSha256: 'evhash',
    })
  }
  lines.push('999\tA\t+\t0\t1\t2\t3\t4\t5\t6\t7\t8\t9\t10')
  return { xpText: lines.join('\n'), policyRows, contractRows }
}

function seedInventorySourceTree(
  sourceRoot: string,
  opts: InventoryOptions,
  pacBytes: Buffer,
): string {
  writeJsonFile(path.join(sourceRoot, 'mod.json'), {
    name: 'TUM',
    version: '3.5',
  })
  writeTextFile(
    path.join(sourceRoot, 'Data/MapEdPatch.cfg'),
    '; comment\n\nEditorRule=1\n',
  )
  writeTextFile(path.join(sourceRoot, 'Data/game.ini'), '[Section]\nRule=2\n')
  writeTextFile(path.join(sourceRoot, 'Data/notes.txt'), 'skip')
  if (opts.withPlugins !== false) {
    writeTextFile(path.join(sourceRoot, 'EraPlugins/sub/plug.dll'), 'bin')
    writeTextFile(path.join(sourceRoot, 'EraPlugins/readme.txt'), 'skip')
  }
  writeTextFile(
    path.join(sourceRoot, 'Data/s/good-replacer.erm'),
    'ZVSE2\n!?FU(OnEveryDay);\n!!VRv1:S1;\n!?FU(BoundEvt);\n!!VRv2:S2;\n',
  )
  writeTextFile(
    path.join(sourceRoot, 'Data/s/bad-replacer-code.erm'),
    'ZVSE2\n!?FU(BadCode);\n!!VRv1:S1;\n',
  )
  writeTextFile(
    path.join(sourceRoot, 'Data/s/bad-replacer-msg.erm'),
    'ZVSE2\n!?FU(BadMsg);\n!!VRv1:S1;\n',
  )
  if (opts.badErm) {
    writeTextFile(
      path.join(sourceRoot, 'Data/s/broken.erm'),
      '!?FU(Start);\n!!IF:M^unterminated',
    )
  }
  writeTextFile(path.join(sourceRoot, 'Data/s/readme.txt'), 'skip')
  nodeFs.mkdirSync(path.join(sourceRoot, 'Data/Creatures'), { recursive: true })
  nodeFs.writeFileSync(path.join(sourceRoot, 'Data/AmeCre.pac'), pacBytes)
  const cfg252 = '; hdr\n\nLevel=6\nBareLine\n'
  writeTextFile(path.join(sourceRoot, 'Data/Creatures/252.cfg'), cfg252)
  writeTextFile(path.join(sourceRoot, 'Data/Creatures/999.cfg'), 'Level=1\n')
  writeTextFile(path.join(sourceRoot, 'Data/Creatures/extra.cfg'), 'Note=1\n')
  writeTextFile(path.join(sourceRoot, 'Data/Creatures/ignore.txt'), 'skip')
  writeJsonFile(path.join(sourceRoot, 'Lang/TUM_Artifacts.json'), {
    era: { artifacts: { 171: { name: 'Art 171' }, 172: {} } },
  })
  writeTextFile(
    path.join(sourceRoot, 'Data/artifacts/171.cfg'),
    '; comment\n\nPower=5\n',
  )
  writeTextFile(path.join(sourceRoot, 'Data/artifacts/999.cfg'), 'Extra=1\n')
  writeTextFile(path.join(sourceRoot, 'Data/artifacts/ignore.txt'), 'skip')
  writeJsonFile(path.join(sourceRoot, 'Lang/TUM_CreatureBanks.json'), {
    RMG: { objectGeneration: { 16: { 1: { name: 'Bank 1' }, 2: {} } } },
  })
  return cfg252
}

export function seedCompatibilityWorkspace(
  baseDir: string,
  opts: InventoryOptions = {},
): { projectRoot: string; sourceRoot: string } {
  const projectRoot = path.join(baseDir, 'project')
  const sourceRoot = path.join(baseDir, 'source')
  const xpData = buildXpFixture(opts.validXpCount ?? 43)
  const pacBytes = buildLodArchive([
    { name: 'Crtraits.txt', bytes: buildCrtraits(2) },
    { name: 'crexpbon.txt', bytes: xpData.xpText },
    { name: 'DwTable.txt', bytes: 'dw' },
  ])
  const cfg252 = seedInventorySourceTree(sourceRoot, opts, pacBytes)
  const evidenceRoot = 'outputs/wog-priorities-0.4.147'
  const policyFile =
    'mod/tum-era/content/config/era-bridge-source-xp-admission-v1.json'
  const policyObj = {
    enabled: true,
    nativeValidated: true,
    archiveSha256: opts.badArchiveHash ? 'wrong' : hashBytes(pacBytes),
    rows: xpData.policyRows,
  }
  const contractsObj = { nativeValidated: true, rows: xpData.contractRows }
  writeJsonFile(path.join(projectRoot, 'package.json'), { version: '0.4.0' })
  writeJsonFile(path.join(projectRoot, policyFile), policyObj)
  writeJsonFile(
    path.join(
      projectRoot,
      `${evidenceRoot}/source-xp-complete166/contracts.json`,
    ),
    contractsObj,
  )
  writeJsonFile(
    path.join(
      projectRoot,
      `${evidenceRoot}/source-xp-complete166/activation.json`,
    ),
    {
      contractsSha256: opts.badContractsHash
        ? 'wrong'
        : hashBytes(JSON.stringify(contractsObj)),
      policySha256: opts.badPolicyHash
        ? 'wrong'
        : hashBytes(nodeFs.readFileSync(path.join(projectRoot, policyFile))),
    },
  )
  writeJsonFile(
    path.join(projectRoot, `${evidenceRoot}/checkpoint166-validation.json`),
    { ok: true },
  )
  writeJsonFile(path.join(projectRoot, `${evidenceRoot}/actor-proof.json`), {
    ok: true,
  })
  writeJsonFile(
    path.join(
      projectRoot,
      `${evidenceRoot}/eighth-reviewed-actor-contracts.json`,
    ),
    {
      actorContracts: {
        252: {
          nativeValidated: true,
          complete: true,
          nativeId: 'tum-era:divinePhoenix',
          sourceCfgSha256: opts.staleActorProof ? 'stale' : hashBytes(cfg252),
          sourceScope: 'full',
          nativeEvidence: ['actor-proof.json'],
        },
      },
    },
  )
  seedProjectModsAndStubs(projectRoot, opts)
  return { projectRoot, sourceRoot }
}

function seedProjectModsAndStubs(
  projectRoot: string,
  opts: InventoryOptions,
): void {
  writeJsonFile(path.join(projectRoot, 'mod/tum-era/mod.json'), {
    artifacts: ['config/artifacts.json'],
    ...(opts.omitObjects ? {} : { objects: ['config/objects.json'] }),
  })
  writeJsonFile(
    path.join(projectRoot, 'mod/tum-era/content/config/artifacts.json'),
    { artifact171: { text: { name: 'Art 171' } }, helper: {} },
  )
  writeJsonFile(
    path.join(projectRoot, 'mod/tum-era/content/config/objects.json'),
    {
      banks: { types: { eraBank1: {}, eraDwelling17_0: { name: 'Dwelling' } } },
      emptyGroup: {},
    },
  )
  writeJsonFile(
    path.join(
      projectRoot,
      'mod/tum-era/content/config/era-original-retaliation-shield.json',
    ),
    {
      schemaVersion: 1,
      artifact: 'wake-of-gods.artifacts:crimsonShieldOfRetribution',
    },
  )
  writeJsonFile(
    path.join(
      projectRoot,
      'mod/wake-of-gods/Mods/artifacts/content/config/artifacts/crimsonShieldOfRetribution.json',
    ),
    {
      crimsonShieldOfRetribution: {
        bonuses: opts.badShield
          ? { defence: { val: 2 }, dmg: { type: 'CREATURE_DAMAGE' } }
          : { defence: { val: 2 } },
      },
    },
  )
  writeJsonFile(path.join(projectRoot, 'mod/wake-of-gods/mod.json'), {
    name: 'WoG',
    version: '1.0',
  })
  writeJsonFile(path.join(projectRoot, 'mod/wake-of-gods/Mods/sub/mod.json'), {
    name: 'Sub',
    keepDisabled: true,
  })
  for (const rel of [
    'scripts/era-bridge/objects/objects.mjs',
    'tests/era-bridge-objects.test.mjs',
    'work/vcmi-wasm/server/era/EraSourceExperienceRuntime.h',
    'scripts/era-bridge/banks.mjs',
    'tests/era-bridge-banks.test.mjs',
    'scripts/era-bridge/mech.mjs',
    'tests/mech.test.mjs',
  ]) {
    writeTextFile(path.join(projectRoot, rel), 'stub')
  }
  nodeFs.mkdirSync(path.join(projectRoot, 'some-dir'), { recursive: true })
}
