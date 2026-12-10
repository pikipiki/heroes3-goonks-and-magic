import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PNG } from 'pngjs'
import {
  matrixViewports,
  supplementalScreenSuites,
} from '../../work/browser-tests/material-screen-cases.mjs'
import { compareStorybookPixels } from './storybook-pixels.mjs'
import { runScreenCapture } from '../../work/browser-tests/screen-capture-process.mjs'
import { isDeclaredVisualChange, visualExitCode } from './visual-changes.mjs'
import { baselineShaFile, screensToCapture } from './visual/ci-impact.mjs'
import { parseImageName } from './visual/dependency-map.mjs'
import { classifyFailures, describeFailure } from './visual/stability.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const runner = join(root, 'work/browser-tests/material-screen-matrix-e2e.mjs')
const mobileScreens = [
  'settings',
  'cheats',
  'storage',
  'storage-blocked',
  'tavern',
  'spellbook-combat',
  'spellbook-adventure',
  'spellbook-readonly',
  'exchange',
  'creature',
  'creature-upgrades',
  'hall',
  'recruit',
  'recruit-single',
  'mage-guild',
  'blacksmith',
  'market',
  'online-browser',
  'online-create',
  'online-preview',
  'online-match',
  'online-invite',
  'online-scenario',
  'hero-worn',
  'hero-backpack',
  'hero-skills',
  'commander',
  'commander-tree',
  'home',
  'connecting',
  'setup',
  'load',
  'campaigns',
  'campaign',
  'login',
  'map',
  'mithril',
  'builder',
  'hero-army',
  'hero-worn-filled',
  'hero-catapult',
  'hero-army-selected',
  'hero-army-split',
  'message',
  'reward',
  'battle-result',
  'battle',
  'thieves-rankings',
  'thieves-profiles',
  'thieves-radar',
  'thieves-radar-limited',
  'weekly-roster-map',
  'weekly-roster-town',
  'town-army-garrison',
  'town-army-visitor',
  'town-army-split',
]
const [referenceRoot, outputRoot, suite = 'gameplay'] = process.argv.slice(2)
if (
  !referenceRoot ||
  !outputRoot ||
  (suite !== 'gameplay' && !Object.hasOwn(supplementalScreenSuites, suite))
) {
  throw new Error(
    `Usage: compare-screen-matrix.mjs <reference checkout> <output> [${['gameplay', ...Object.keys(supplementalScreenSuites)].join('|')}]`,
  )
}
const screens =
  supplementalScreenSuites[suite]?.map(([screen]) => screen) ?? mobileScreens
const formats = {
  phone: { widths: matrixViewports.phone.map(({ width }) => width), screens },
  tablet: { widths: matrixViewports.tablet.map(({ width }) => width), screens },
}
if (suite === 'gameplay')
  formats.desktop = {
    widths: matrixViewports.desktop.map(({ width }) => width),
    screens: ['hosted-home'],
  }
const engines = ['chromium', 'webkit']
const languages = ['fr', 'en']

async function captureScreens(source, destination, captureSource, only) {
  await mkdir(destination, { recursive: false })
  for (const [format, { screens: allScreens, widths }] of Object.entries(
    formats,
  )) {
    const screens = allScreens.filter((screen) => !only || only.has(screen))
    const recoveryScreens = screens.filter((screen) =>
      screen.startsWith('hosted-recovery-'),
    )
    const isolatedScreens = screens.filter(
      (screen) => screen === 'town-army-split',
    )
    const standardScreens = screens.filter(
      (screen) =>
        !recoveryScreens.includes(screen) && !isolatedScreens.includes(screen),
    )
    const groups = [
      standardScreens,
      ...(screens.includes('setup') ? [['setup']] : []),
      ...isolatedScreens.map((screen) => [screen]),
      recoveryScreens,
    ].filter((group) => group.length)
    for (const width of widths) {
      for (const language of languages) {
        for (const screenGroup of groups) {
          const suffix =
            screenGroup === standardScreens ? '' : `-${screenGroup[0]}`
          const label = `${format}-${width}-${language}${suffix}`
          console.log(`Capturing ${label} in ${destination}`)
          runScreenCapture(runner, {
            cwd: source,
            destination,
            label,
            env: {
              ...process.env,
              UI_CASES: screenGroup.join(','),
              UI_FORMAT: format,
              UI_STABLE_MENU_CAPTURE: '1',
              UI_CAPTURE_ALL: '1',
              UI_CAPTURE_DIR: destination,
              UI_REPORT_PREFIX: join(destination, label),
              UI_COMPARE_BASELINE: '0',
              UI_MATRIX_CAPTURE_SOURCE: captureSource,
              UI_ENGINE: '',
              UI_LANGUAGE: language,
              UI_SIZE: String(width),
              ...(captureSource === 'candidate'
                ? { UI_DEPENDENCY_DIR: destination }
                : {}),
            },
          })
        }
      }
    }
  }
}

function expectedImages() {
  return engines.flatMap((engine) =>
    Object.values(formats).flatMap(({ screens, widths }) =>
      screens.flatMap((screen) =>
        languages.flatMap((language) =>
          widths.map(
            (width) =>
              `matrix-after-${engine}-${screen}-${language}-${width}.png`,
          ),
        ),
      ),
    ),
  )
}

async function checkCaptures(directory, images) {
  const actual = (await readdir(directory)).filter((file) =>
    file.endsWith('.png'),
  )
  const missing = images.filter((file) => !actual.includes(file))
  const unexpected = actual.filter((file) => !images.includes(file))
  if (missing.length || unexpected.length) {
    throw new Error(
      `Unexpected matrix screenshots in ${directory}: ${JSON.stringify({ missing, unexpected })}`,
    )
  }
}

async function compareScreens(expected, actual, output) {
  const images = expectedImages()
  await Promise.all([
    checkCaptures(expected, images),
    checkCaptures(actual, images),
  ])
  const results = []
  for (const file of images) {
    const [reference, current] = await Promise.all([
      readFile(join(expected, file)),
      readFile(join(actual, file)),
    ])
    const { changedPixels, diff } = compareStorybookPixels(reference, current)
    if (changedPixels) await writeFile(join(output, file), PNG.sync.write(diff))
    results.push({ file, changedPixels })
  }
  return results
}

const output = resolve(outputRoot)
await mkdir(output, { recursive: true })
const expected = join(output, 'expected')
const actual = join(output, 'actual')
const differences = join(output, 'differences')
const repeat = join(output, 'repeat')
await mkdir(differences)
const referenceCaptured = await prepareReference().then(
  () => true,
  (error) => {
    if (!isDeclaredVisualChange(suite)) throw error
    console.warn(`Reference capture skipped for ${suite}: ${error.message}`)
    return false
  },
)
const baseline = referenceCaptured ? baselineSource() : null
const captured =
  baseline && existsSync(join(expected, '.reused'))
    ? await screensToCapture(root, suite, baseline, console.log)
    : null
await captureScreens(root, actual, 'candidate', captured)
if (captured) await reuseUnchanged(baseline, captured)
if (process.env.GITHUB_SHA) {
  await writeFile(join(actual, baselineShaFile), process.env.GITHUB_SHA + '\n')
}
if (referenceCaptured) await reportComparison()

async function reuseUnchanged(source, captured) {
  for (const file of expectedImages()) {
    if (captured.has(parseImageName(file).screen)) continue
    await copyFile(join(source, file), join(actual, file))
    const deps = `deps-${file.replace(/\.png$/, '.json')}`
    if (existsSync(join(source, deps))) {
      await copyFile(join(source, deps), join(actual, deps))
    }
  }
}

function baselineSource() {
  const baselineRoot = process.env.GOONK_VISUAL_BASELINE
  const runnerTemp = process.env.RUNNER_TEMP
  if (!baselineRoot || !runnerTemp) return null
  return join(baselineRoot, relative(runnerTemp, output), 'actual')
}

async function prepareReference() {
  if (await reuseBaseline()) return
  await captureScreens(resolve(referenceRoot), expected, 'reference')
}

async function reuseBaseline() {
  const source = baselineSource()
  if (!source) return false
  const images = expectedImages()
  const available = new Set(await readdir(source).catch(() => []))
  if (!images.every((file) => available.has(file))) return false
  await mkdir(expected)
  for (const file of images) {
    await copyFile(join(source, file), join(expected, file))
  }
  await writeFile(join(expected, '.reused'), source)
  console.log(`Reference screenshots reused from ${source}`)
  return true
}

async function reportComparison() {
  const results = await compareScreens(expected, actual, differences)
  const failures = results.filter(({ changedPixels }) => changedPixels > 0)
  await writeFile(
    join(output, 'comparison.json'),
    JSON.stringify({ results, failures }, null, 2) + '\n',
  )
  console.log(
    `${results.length} screen comparisons, ${failures.length} differences.`,
  )
  const classified = await classifyFailures(failures, {
    screenOf: (file) => parseImageName(file).screen,
    recapture: (screens) => captureScreens(root, repeat, 'repeat', screens),
    compare: async (file) => {
      const [first, second] = await Promise.all(
        [actual, repeat].map((folder) => readFile(join(folder, file))),
      )
      return compareStorybookPixels(first, second).changedPixels
    },
  })
  for (const failure of classified) console.error(describeFailure(failure))
  process.exitCode = visualExitCode(suite, failures.length)
}
