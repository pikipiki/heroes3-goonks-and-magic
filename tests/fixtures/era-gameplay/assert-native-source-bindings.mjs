import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { findBrowserModuleFile } from '../../../scripts/browser-module-resolution.mts'
import { assertHistoricalPackageBinding } from '../package-manager-proof/verify.mjs'
import { assertTypedTestBinding } from './assert-typed-test-binding.mts'

const archiveUpgrade = {
  script: 'scripts/prepare-web.mjs',
  historicalBinding:
    '212512d5e277a3657c7dd5a9adf0eb017d83075a79904d2c2bbaf118930ca718',
  previous: 'outputs/vcmi-wasm-goonk-0.4.311-engine.tar.gz',
  current: 'outputs/vcmi-wasm-goonk-0.4.336-map-draw-restart-engine.tar.gz',
  archiveSha256:
    'd13003186383b540f554a44590411b9b3e8b1712f8d17b9b64f4e161bbe26559',
}

const storageArchive = {
  path: 'outputs/vcmi-wasm-goonk-0.4.337-storage-bridges.tar.gz',
  sha256: 'c5f379a60b8d5753f349373ed93f6267ffd4552c13b53f2601bdf29a380e6918',
}
const reliefArchive = {
  path: 'outputs/vcmi-wasm-goonk-0.4.338-map-relief.tar.gz',
  sha256: '07ff5a1d0aaf998514394c34ce72c8614316e550b3e64b3688867bcb3698127c',
}
const wideBattleArchive = {
  path: 'outputs/vcmi-wasm-goonk-0.4.339-wide-battle.tar.gz',
  sha256: 'dbe5c037b4c369c7c250a82ad41f81b9b3ee8eb2ee06725167a6eb39dec0e918',
}
const signedStorageArchive = {
  path: 'outputs/vcmi-wasm-goonk-0.4.340-opfs-signed.tar.gz',
  sha256: 'd0d89fa6564e8523a73b7109b5caee1402820d9ba4915e0c0f5edc2036b10d31',
}
const signedObstaclesArchive = {
  path: 'outputs/vcmi-wasm-goonk-0.4.341-signed-obstacles.tar.gz',
  sha256: 'd9a1cd57b2392c910090b69d699ecac755cb2b3174f2d7d7147a443bd4985216',
}
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024

function archiveBytes(file) {
  if (existsSync(file)) {
    return readFileSync(file)
  }

  return execFileSync('git', ['cat-file', 'blob', 'HEAD:' + file], {
    maxBuffer: MAX_ARCHIVE_BYTES,
  })
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const rogueFrontend = JSON.parse(
  readFileSync(
    new URL('./rogue-ambush-frontend-revalidation.json', import.meta.url),
    'utf8',
  ),
)
const sourceTransitions = JSON.parse(
  readFileSync(
    new URL('./wog-source-transitions.json', import.meta.url),
    'utf8',
  ),
)

const mobilePort = JSON.parse(
  readFileSync(
    new URL('./mobile-typescript-revalidation.json', import.meta.url),
    'utf8',
  ),
)
const progressionPort = JSON.parse(
  readFileSync(
    new URL('./mobile-progression-revalidation.json', import.meta.url),
  ),
)
const townBanners = JSON.parse(
  readFileSync(
    'scripts/era-bridge/gameplay/map-town-banners-native-validation.json',
    'utf8',
  ),
)
const SHA256 = /^[a-f0-9]{64}$/u

function assertMobilePortBinding(transition) {
  assert.equal(mobilePort.previousSourceSha256, transition.current)
  assert.deepEqual(mobilePort.rogueAmbush.witness, rogueFrontend.witness)
  assert.match(mobilePort.rogueAmbush.reportSha256, SHA256)
  assert.match(mobilePort.engineSha256, SHA256)
  assert(Object.hasOwn(mobilePort.browserOutputs, 'generated/web/mobile.mjs'))
  const outputName = 'generated/web/mobile-mount-parts.mjs'
  assert.deepEqual(Object.keys(progressionPort.browserOutputs), [outputName])
  assert.equal(progressionPort.engineSha256, mobilePort.engineSha256)
  const mobileReport = readFileSync(
    new URL('./mobile-typescript-revalidation.json', import.meta.url),
  )
  assert.equal(sha256(mobileReport), progressionPort.mobileProofSha256)
  const outputs = {
    ...mobilePort.browserOutputs,
    ...progressionPort.browserOutputs,
  }
  for (const [file, hash] of Object.entries(outputs)) {
    assert.equal(sha256(readFileSync(file)), hash, file)
  }

  assert.match(progressionPort.rogueAmbush, SHA256)
  assert.match(progressionPort.historicalBannersControl, SHA256)
  assert.equal(progressionPort.visualComparisons.length, 6)
  for (const screen of progressionPort.visualComparisons) {
    assert.equal(screen.changedPixels, 0, screen.name)
  }

  const replays = mobilePort.townBanners
  assert.deepEqual(
    Object.keys(progressionPort.townBanners).sort(),
    Object.keys(replays).sort(),
  )
  assert.deepEqual(
    Object.keys(replays).sort(),
    Object.keys(townBanners.reports).sort(),
  )
  for (const [name, run] of Object.entries(replays)) {
    const historical = townBanners.reports[name].scenarios[0]
    const { witness } = run
    assert.match(run.reportSha256, SHA256, name)
    assert.match(progressionPort.townBanners[name], SHA256, name)
    assert.equal(witness.active, historical.active, name)
    assert.equal(witness.day1SaveReload, true, name)
    assert.equal(witness.frozenRuleSurvivesReversedDefaults, true, name)
    assert.equal(witness.recordCount, historical.records.length, name)
    assert.deepEqual(witness.days ?? [], historical.days, name)
    if (historical.pickup) {
      assert.deepEqual(
        witness.pickup,
        {
          input: historical.pickup.input,
          artifactCount: historical.pickup.artifacts.length,
          inactiveGuardDidNotFight: historical.pickup.inactiveGuardDidNotFight,
          guardian: historical.pickup.battle?.guardian ?? null,
        },
        name,
      )
    }
  }

  const control = mobilePort.historicalBannersControl
  const historicalSaveVersion =
    townBanners.historicalControl.scenarios[0].saveVersion
  assert.equal(control.engineSha256, townBanners.historicalControl.engineSha256)
  assert.equal(control.witness.saveVersion, historicalSaveVersion)
  assert.match(control.reportSha256, SHA256)
  assert.equal(replays.legacy.witness.legacyInput, historicalSaveVersion)
}

function assertRogueFrontendBinding(binding, file, bytes) {
  assert(rogueFrontend.passed)
  assert.deepEqual(rogueFrontend.errors, [])
  assert.deepEqual(rogueFrontend.witness, {
    seed: 1,
    warningRaisedFlag: false,
    rewardRaisedFlag: true,
    gold: 500,
    completedClearedFlag: true,
    cooldownVisits: 3,
    sequenceUnchanged: true,
  })
  assert.equal(sha256(bytes), binding.sha256, file)
}

const revalidatedTests = new Map([
  [
    'tests/era-commander-choice-native.test.mjs',
    [
      'ad046efafbf20ac1d96add44da70389bece0c2b8034cc53e185e065f702bf3d3',
      'c635bb4f8b4a970e401b68f3ca661d108d3056408d133dbfee21f6b7dc404496',
    ],
  ],
  [
    'tests/era-commander-experience-native.test.mjs',
    [
      'a93b0f35d61c18a18fd1913b6f93311d713668183e4593613e6d23c86d0275dc',
      'f1542946d0678e56eec4e66601d749e89cab90408f60e30994645e5687030b13',
    ],
  ],
  [
    'tests/era-henchmen-math-binary.test.mjs',
    [
      'eb2f857d9d0bbf3ae0f12650429bbb46cf80d6044053320a7370ec03ac1a0cb6',
      'cd9111d9427fa5858fba339db54ce7f5c80b20356145bf07ded041d6f055ad0d',
    ],
  ],
  [
    'tests/era-rogue-ambush-native.test.mjs',
    [
      'd0e6a137c0a477df3f74102a0954330c718710d42632027eb1a4f0f34e241e77',
      '42745d5b658a9f64db0047a46480d4bcc5d45af69f82f9af99aa7f3b898af0af',
    ],
  ],
  [
    'tests/era-temporary-battle-armies.test.mjs',
    [
      'ad5f36eb5d24b205573d849bcdda0709f262ea5168159b9682220054d00ae098',
      '5e2a9fb4882543d6d4837592b04414777dfc1d8e039df088a4c1fb5c90aff697',
    ],
  ],
  [
    'tests/era-town-banners.test.mjs',
    [
      '5fea853f0fc17f1f76d265075e66e02f364a6d9f9545932ef30fe4eef4f7563f',
      'cc38e1da858e3b5501fd48e415e1d635fbf5cd34d6cf248c760d04ff745c1220',
    ],
  ],
])

function assertCurrentEngineArchives() {
  assert.equal(
    sha256(archiveBytes(archiveUpgrade.current)),
    archiveUpgrade.archiveSha256,
    archiveUpgrade.current,
  )
  assert.equal(
    sha256(archiveBytes(storageArchive.path)),
    storageArchive.sha256,
    storageArchive.path,
  )
  assert.equal(
    sha256(archiveBytes(reliefArchive.path)),
    reliefArchive.sha256,
    reliefArchive.path,
  )
  assert.equal(
    sha256(archiveBytes(wideBattleArchive.path)),
    wideBattleArchive.sha256,
    wideBattleArchive.path,
  )
  assert.equal(
    sha256(archiveBytes(signedStorageArchive.path)),
    signedStorageArchive.sha256,
    signedStorageArchive.path,
  )
  assert.equal(
    sha256(archiveBytes(signedObstaclesArchive.path)),
    signedObstaclesArchive.sha256,
    signedObstaclesArchive.path,
  )
}

export function assertNativeSourceBindings(bindings) {
  for (const [file, hash] of Object.entries(bindings)) {
    if (assertHistoricalPackageBinding(file, hash)) continue
    const transition = sourceTransitions[file]
    const [historicalHash, currentHash] = revalidatedTests.get(file) ?? []
    const expected = historicalHash === hash ? currentHash : hash
    const typedHash = transition?.previous.includes(expected)
      ? transition.current
      : expected
    if (assertTypedTestBinding(file, typedHash)) continue
    const archiveScript = file === archiveUpgrade.script
    const archiveBinding =
      archiveScript && hash === archiveUpgrade.historicalBinding
    const typedArchiveBinding =
      archiveBinding && transition?.archivePriorSource === hash
    const includesHistoricalSource = transition?.previous.includes(hash)
    const matchesLastSource = transition?.current === hash
    const hasReplacementSources = transition?.replacementSources !== undefined
    const matchesOriginalSource = includesHistoricalSource || matchesLastSource
    const matchesPreparePort =
      archiveScript && transition?.sourceBeforeTypePort === hash
    const matchesMigration = matchesOriginalSource || matchesPreparePort
    const matchesReplacement = matchesMigration || typedArchiveBinding
    if (hasReplacementSources && matchesReplacement) {
      for (const [replacementFile, replacementHash] of Object.entries(
        transition.replacementSources,
      )) {
        assert.equal(
          sha256(readFileSync(replacementFile)),
          replacementHash,
          replacementFile,
        )
      }
      if (typedArchiveBinding) assertCurrentEngineArchives()
      continue
    }
    if (file === 'web/mobile.mjs' && matchesOriginalSource) {
      assertMobilePortBinding(transition)
      continue
    }
    const sourceFile = file.startsWith('web/')
      ? findBrowserModuleFile(process.cwd(), file)
      : file
    const bytes = readFileSync(sourceFile)
    const frontendBinding = rogueFrontend.bindings[file]
    if (frontendBinding?.historicalSha256 === hash) {
      assertRogueFrontendBinding(frontendBinding, file, bytes)
      continue
    }
    if (!archiveBinding) {
      assert.equal(sha256(bytes), typedHash, file)
      continue
    }

    const source = bytes.toString('utf8')
    assert.equal(source.split(signedObstaclesArchive.path).length, 2, file)
    const historicalSource = source.replace(
      signedObstaclesArchive.path,
      archiveUpgrade.previous,
    )
    assert.equal(sha256(historicalSource), hash, file)
    assertCurrentEngineArchives()
  }
}
