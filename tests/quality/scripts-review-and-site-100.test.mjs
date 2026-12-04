import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs = []
const originalArgv = process.argv
const originalCwd = process.cwd()
const envKeys = ['UI_REVIEW_BEFORE', 'UI_REVIEW_AFTER', 'HEROES_KIT_OUTPUT']
const savedEnv = Object.fromEntries(
  envKeys.map((key) => [key, process.env[key]]),
)

function makeTempDir(prefix) {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), prefix))
  temporaryDirs.push(dir)
  return dir
}

function writeTreeFile(root, rel, content) {
  const file = path.join(root, rel)
  nodeFs.mkdirSync(path.dirname(file), { recursive: true })
  nodeFs.writeFileSync(
    file,
    typeof content === 'string' || Buffer.isBuffer(content)
      ? content
      : JSON.stringify(content),
  )
}

function makeReviewManifest(overrides = {}, sampleCount = 48, shrink = false) {
  const samples = Array.from({ length: sampleCount }, (unused, idx) => {
    void unused
    return {
      design: 'current',
      screen: idx === 0 ? 'tavern' : `screen-${idx}`,
      label: `Screen ${idx}`,
      width: 360,
      height: 640,
      file: `s${idx}.png`,
      tavernHeroes: idx === 0 ? ['Orrin'] : undefined,
      visualGeometry: [
        {
          subject: idx === 1 ? 'hero' : null,
          width: shrink ? 80 : 100,
          height: 100,
        },
      ],
    }
  })
  return {
    nativeSeed: 42,
    engineArchiveSha256: 'abc123',
    samples,
    ...overrides,
  }
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = undefined
  process.chdir(originalCwd)
  for (const key of envKeys) {
    if (savedEnv[key] === undefined) delete process.env[key]
    else process.env[key] = savedEnv[key]
  }
  vi.resetModules()
  vi.doUnmock('node:fs')
  vi.restoreAllMocks()
  while (temporaryDirs.length) {
    nodeFs.rmSync(temporaryDirs.pop(), { recursive: true, force: true })
  }
})

it('covers import-era-resource-generation explicit args and default arg fallbacks', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-resgen-')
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

it('covers build-ui-review validation checks and default env paths', async () => {
  const tmp = makeTempDir('goonk-ui-rev-err-')
  const beforeDir = path.join(tmp, 'before')
  const afterDir = path.join(tmp, 'after')
  process.chdir(repoRoot)

  delete process.env.UI_REVIEW_BEFORE
  delete process.env.UI_REVIEW_AFTER
  delete process.env.HEROES_KIT_OUTPUT
  vi.resetModules()
  const realReadFileSync = nodeFs.readFileSync.bind(nodeFs)
  vi.spyOn(nodeFs, 'readFileSync').mockImplementation((target, encoding) => {
    if (String(target).includes('heroes-reference-final')) {
      throw new Error('default-env-hit')
    }
    return realReadFileSync(target, encoding)
  })
  await expect(import('../../scripts/build-ui-review.mjs')).rejects.toThrow(
    /default-env-hit/,
  )
  vi.restoreAllMocks()

  process.env.UI_REVIEW_BEFORE = beforeDir
  process.env.UI_REVIEW_AFTER = afterDir
  process.env.HEROES_KIT_OUTPUT = path.join(tmp, 'out')

  const runReview = async (oldData, nextData) => {
    writeTreeFile(beforeDir, 'manifest.json', oldData)
    writeTreeFile(afterDir, 'manifest.json', nextData)
    vi.resetModules()
    await import('../../scripts/build-ui-review.mjs')
  }

  await expect(
    runReview(
      makeReviewManifest({ nativeSeed: 1 }, 1),
      makeReviewManifest({ nativeSeed: 2 }, 1),
    ),
  ).rejects.toThrow(/native seed/)
  await expect(
    runReview(
      makeReviewManifest({ engineArchiveSha256: 'a' }, 1),
      makeReviewManifest({ engineArchiveSha256: 'b' }, 1),
    ),
  ).rejects.toThrow(/engine archive/)
  await expect(
    runReview(makeReviewManifest({}, 0), makeReviewManifest({}, 1)),
  ).rejects.toThrow(/Missing reference/)
  const badTavern = makeReviewManifest({}, 1)
  badTavern.samples[0].tavernHeroes = ['Other']
  await expect(runReview(makeReviewManifest({}, 1), badTavern)).rejects.toThrow(
    /Tavern offers/,
  )
  const missingSurface = makeReviewManifest({}, 1)
  missingSurface.samples[0].visualGeometry = []
  await expect(
    runReview(makeReviewManifest({}, 1), missingSurface),
  ).rejects.toThrow(/Missing character surface/)
  for (let idx = 0; idx < 2; idx++) {
    writeTreeFile(beforeDir, `s${idx}.png`, 'b')
    writeTreeFile(afterDir, `s${idx}.png`, 'a')
  }
  const missingSubject = makeReviewManifest({}, 2)
  missingSubject.samples[1].visualGeometry = [
    { subject: 'other', width: 100, height: 100 },
  ]
  await expect(
    runReview(makeReviewManifest({}, 2), missingSubject),
  ).rejects.toThrow(/Missing creature/)
  await expect(
    runReview(makeReviewManifest({}, 2), makeReviewManifest({}, 2)),
  ).rejects.toThrow(/Expected 12 native/)
})

it('covers build-ui-review 48-sample bundle and subject-size regression exit code', async () => {
  const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  const tmp = makeTempDir('goonk-ui-rev-ok-')
  const beforeDir = path.join(tmp, 'before')
  const afterDir = path.join(tmp, 'after')
  for (let idx = 0; idx < 48; idx++) {
    writeTreeFile(beforeDir, `s${idx}.png`, 'b')
    writeTreeFile(afterDir, `s${idx}.png`, 'a')
  }
  process.chdir(repoRoot)
  process.env.UI_REVIEW_BEFORE = beforeDir
  process.env.UI_REVIEW_AFTER = afterDir
  process.env.HEROES_KIT_OUTPUT = path.join(tmp, 'out')

  const runReview = async (shrink) => {
    process.exitCode = undefined
    writeTreeFile(beforeDir, 'manifest.json', makeReviewManifest({}, 48, false))
    writeTreeFile(afterDir, 'manifest.json', makeReviewManifest({}, 48, shrink))
    vi.resetModules()
    await import('../../scripts/build-ui-review.mjs')
  }

  await runReview(false)
  expect(process.exitCode).toBeUndefined()
  await runReview(true)
  expect(process.exitCode).toBe(1)
  expect(logSpy).toHaveBeenCalledWith(
    '48 comparisons; 48 subject-size regressions',
  )
})
