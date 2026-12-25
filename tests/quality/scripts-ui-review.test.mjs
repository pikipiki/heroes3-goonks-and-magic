import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const repoRoot = fileURLToPath(new URL('../..', import.meta.url))
const temporaryDirs = []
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
  const screens = [
    'tavern',
    'town',
    'fort',
    'hero',
    'equipment',
    'skills',
    'marketplace',
    'mageGuild1',
    'blacksmith',
    'spellbook',
    'map',
    'settings',
  ]
  const sizes =
    overrides.format === 'tablet'
      ? [
          [820, 1180],
          [1180, 820],
        ]
      : [
          [360, 640],
          [320, 568],
          [640, 360],
          [568, 280],
        ]
  const samples = screens
    .flatMap((screen) =>
      sizes.map(([width, height]) => ({ screen, width, height })),
    )
    .slice(0, sampleCount)
    .map(({ screen, width, height }, idx) => ({
      design: 'current',
      screen,
      label: `Screen ${idx}`,
      width,
      height,
      file: `s${idx}.png`,
      tavernHeroes: screen === 'tavern' ? ['Orrin'] : undefined,
      visualGeometry: [
        {
          subject: idx === 1 ? 'hero' : null,
          width: shrink ? 80 : 100,
          height: 100,
        },
      ],
    }))

  return {
    nativeSeed: 42,
    engineArchiveSha256: 'abc123',
    samples,
    ...overrides,
  }
}

afterEach(() => {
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
  ).rejects.toThrow(/Missing native captures/)

  const badTavern = makeReviewManifest()

  badTavern.samples[0].tavernHeroes = ['Other']

  await expect(runReview(makeReviewManifest(), badTavern)).rejects.toThrow(
    /Tavern offers/,
  )

  const missingSurface = makeReviewManifest()

  missingSurface.samples[0].visualGeometry = []

  await expect(runReview(makeReviewManifest(), missingSurface)).rejects.toThrow(
    /Missing character surface/,
  )

  for (let idx = 0; idx < 2; idx++) {
    writeTreeFile(beforeDir, `s${idx}.png`, 'b')
    writeTreeFile(afterDir, `s${idx}.png`, 'a')
  }

  const missingSubject = makeReviewManifest()

  missingSubject.samples[1].visualGeometry = [
    { subject: 'other', width: 100, height: 100 },
  ]

  await expect(runReview(makeReviewManifest(), missingSubject)).rejects.toThrow(
    /Missing creature/,
  )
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

it('validates tablet review metadata, viewport sizes and unique screen pairs', async () => {
  const tmp = makeTempDir('goonk-ui-tablet-')
  const beforeDir = path.join(tmp, 'before')
  const afterDir = path.join(tmp, 'after')

  process.chdir(repoRoot)
  process.env.UI_REVIEW_BEFORE = beforeDir
  process.env.UI_REVIEW_AFTER = afterDir
  process.env.HEROES_KIT_OUTPUT = path.join(tmp, 'out')

  const tablet = () =>
    makeReviewManifest({ format: 'tablet', browser: 'webkit' })

  const runReview = async (before, after) => {
    writeTreeFile(beforeDir, 'manifest.json', before)
    writeTreeFile(afterDir, 'manifest.json', after)
    vi.resetModules()
    await import('../../scripts/build-ui-review.mjs')
  }

  const current = tablet()

  await expect(runReview(makeReviewManifest(), current)).rejects.toThrow(
    /same format/,
  )
  await expect(
    runReview({ ...tablet(), browser: 'chromium' }, current),
  ).rejects.toThrow(/same format/)
  await expect(
    runReview({ ...tablet(), language: 'en' }, current),
  ).rejects.toThrow(/same supported language/)
  await expect(
    runReview({ ...tablet(), language: 'de' }, { ...tablet(), language: 'de' }),
  ).rejects.toThrow(/same supported language/)

  const unsupported = { ...tablet(), format: 'other' }

  await expect(runReview(unsupported, unsupported)).rejects.toThrow(
    /Unexpected capture format/,
  )

  const duplicated = tablet()

  duplicated.samples.push(duplicated.samples[0])

  await expect(runReview(tablet(), duplicated)).rejects.toThrow(
    /duplicate capture/,
  )

  const invalidViewport = tablet()

  invalidViewport.samples[0].viewport = { width: 820, height: 390 }

  await expect(runReview(tablet(), invalidViewport)).rejects.toThrow(
    /Unexpected viewport/,
  )

  invalidViewport.samples[0].viewport.width = 390

  await expect(runReview(tablet(), invalidViewport)).rejects.toThrow(
    /Unexpected viewport/,
  )

  const unexpected = tablet()

  unexpected.samples[0].screen = 'unknown'

  await expect(runReview(tablet(), unexpected)).rejects.toThrow(
    /Unexpected or duplicate capture/,
  )

  for (const sample of current.samples) {
    sample.viewport = { width: sample.width, height: sample.height }
    writeTreeFile(beforeDir, sample.file, 'before')
    writeTreeFile(afterDir, sample.file, 'after')
  }

  await runReview(tablet(), current)

  const report = JSON.parse(
    nodeFs.readFileSync(
      path.join(process.env.HEROES_KIT_OUTPUT, 'ui-regression/manifest.json'),
      'utf8',
    ),
  )

  expect(report).toMatchObject({
    format: 'tablet',
    browser: 'webkit',
    language: 'fr',
    sizes: ['820x1180', '1180x820'],
  })
  expect(report.samples).toHaveLength(24)
})
