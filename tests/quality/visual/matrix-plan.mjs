import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import {
  matrixViewports,
  supplementalScreenSuites,
} from '../../../work/browser-tests/material-screen-cases.mjs'

export const gameplayScreens = JSON.parse(
  /const mobileScreens = (\[[^\]]*\])/
    .exec(
      readFileSync(
        fileURLToPath(new URL('../compare-screen-matrix.mjs', import.meta.url)),
        'utf8',
      ),
    )[1]
    .replace(/'/g, '"')
    .replace(/,\s*\]/, ']'),
)

export const matrixSuites = [
  'gameplay',
  ...Object.keys(supplementalScreenSuites),
]
export const engines = ['chromium', 'webkit']
export const languages = ['fr', 'en']
export const hostedLibraryStates = [false, true]
const mobileViewports = [
  [320, 568],
  [360, 640],
  [430, 932],
  [568, 280],
  [716, 279],
  [844, 390],
  [820, 1180],
  [1180, 820],
]
const desktopViewports = [
  [1024, 768],
  [1366, 768],
]
export const hostedLibraryViewports = [
  ...mobileViewports.map(([width, height]) => ({
    width,
    height,
    mobile: true,
  })),
  ...desktopViewports.map(([width, height]) => ({
    width,
    height,
    mobile: false,
  })),
]

export function isMatrixSuite(suite) {
  return suite === 'gameplay' || Object.hasOwn(supplementalScreenSuites, suite)
}

export function suiteScreens(suite) {
  return (
    supplementalScreenSuites[suite]?.map(([screen]) => screen) ??
    gameplayScreens
  )
}

export function screenInventory() {
  return Object.fromEntries(
    matrixSuites.map((suite) => [
      suite,
      suite === 'gameplay'
        ? [...suiteScreens(suite), 'hosted-home']
        : suiteScreens(suite),
    ]),
  )
}

export function suiteFormats(suite) {
  const screens = suiteScreens(suite)
  const formats = {
    phone: { widths: matrixViewports.phone.map(({ width }) => width), screens },
    tablet: {
      widths: matrixViewports.tablet.map(({ width }) => width),
      screens,
    },
  }
  if (suite === 'gameplay') {
    formats.desktop = {
      widths: matrixViewports.desktop.map(({ width }) => width),
      screens: ['hosted-home'],
    }
  }
  return formats
}

export function preflightFormats(formats, selection) {
  if (selection === undefined) return formats

  const screens = [...new Set(selection.split(','))]
  const available = new Set(formats.phone.screens)
  if (screens.some((screen) => !available.has(screen))) {
    throw new Error(`Invalid preflight selection: ${selection}`)
  }

  const phone = { screens, widths: [320, 716] }

  return { phone }
}

export function screenGroups(screens, { withDiscardedSetup = false } = {}) {
  const recoveryScreens = screens.filter((screen) =>
    screen.startsWith('hosted-recovery-'),
  )
  const isolatedScreens = screens.filter(
    (screen) => screen === 'town-army-split',
  )
  const standardScreens = screens.filter(
    (screen) =>
      !recoveryScreens.includes(screen) &&
      !isolatedScreens.includes(screen) &&
      (withDiscardedSetup || screen !== 'setup'),
  )
  return [
    { screens: standardScreens, suffix: '' },
    ...(screens.includes('setup')
      ? [{ screens: ['setup'], suffix: '-setup' }]
      : []),
    ...isolatedScreens.map((screen) => ({
      screens: [screen],
      suffix: `-${screen}`,
    })),
    { screens: recoveryScreens, suffix: `-${recoveryScreens[0]}` },
  ].filter((group) => group.screens.length)
}

export function imageFile(engine, screen, language, width) {
  return `matrix-after-${engine}-${screen}-${language}-${width}.png`
}

export function parseShard(text) {
  if (!text) return { index: 1, count: 1 }
  const [, index, count] = /^([1-9]\d*)\/([1-9]\d*)$/.exec(text) ?? []
  if (!index || Number(index) > Number(count))
    throw new Error(`Invalid screen matrix shard: ${text}`)
  return { index: Number(index), count: Number(count) }
}

export function hostedLibraryEngines(shard) {
  const { index, count } = parseShard(shard)
  if (count > engines.length) {
    throw new Error(`Invalid hosted library shard: ${shard}`)
  }

  return engines.filter((engine, position) => position % count === index - 1)
}

export function hostedLibraryCaseName({
  browserName,
  language,
  viewport,
  populated,
}) {
  const size = `${viewport.width}x${viewport.height}`
  const state = populated ? 'saved' : 'empty'

  return [browserName, language, size, state].join('-')
}

export function hostedLibraryCaseNames(shard) {
  const selectedEngines = hostedLibraryEngines(shard)
  const names = []

  for (const browserName of selectedEngines) {
    for (const language of languages) {
      for (const viewport of hostedLibraryViewports) {
        for (const populated of hostedLibraryStates) {
          const scenario = { browserName, language, viewport, populated }
          names.push(hostedLibraryCaseName(scenario))
        }
      }
    }
  }

  return names
}

export function captureUnits(formats, shard = '') {
  const { index, count } = parseShard(shard)
  return Object.entries(formats)
    .flatMap(([format, { screens, widths }]) =>
      widths.flatMap((width) =>
        languages.map((language) => ({ format, screens, width, language })),
      ),
    )
    .filter((unit, position) => position % count === index - 1)
}

export function expectedImages(suite, shard) {
  const units = captureUnits(suiteFormats(suite), shard)
  return engines.flatMap((engine) =>
    units.flatMap(({ screens, width, language }) =>
      screens.map((screen) => imageFile(engine, screen, language, width)),
    ),
  )
}

export function capturedImages(reports) {
  return reports.flatMap(({ samples }) =>
    samples.map(({ engine, case: screen, language, viewport }) =>
      imageFile(engine, screen, language, viewport.width),
    ),
  )
}

function uncaptured(records) {
  return records.flatMap(({ suite, images, captured }) => {
    const proved = new Set(captured)
    return images
      .filter((image) => !proved.has(image))
      .map((image) => `${suite}/${image}`)
  })
}

export function comparisonGaps(records) {
  const compared = new Map()
  for (const { suite, images } of records) {
    for (const image of images) {
      const key = `${suite}/${image}`
      compared.set(key, (compared.get(key) ?? 0) + 1)
    }
  }
  const expected = new Set(
    matrixSuites.flatMap((suite) =>
      expectedImages(suite).map((image) => `${suite}/${image}`),
    ),
  )
  return {
    missing: [...expected].filter((key) => !compared.has(key)),
    repeated: [...compared.keys()].filter((key) => compared.get(key) > 1),
    unexpected: [...compared.keys()].filter((key) => !expected.has(key)),
    uncaptured: uncaptured(records),
  }
}

export function pagesComparisons(workflow) {
  const comparisons = new Map()
  for (const step of workflow.split(/\n {6}- /)) {
    const owner = /matrix\.suite == '([^']+)'/.exec(step)?.[1]
    const commands = step.matchAll(
      /compare-screen-matrix\.mjs "[^"]+" "\$RUNNER_TEMP\/([^"]+)"(?: ([\w-]+))?/g,
    )
    for (const [, folder, suite = 'gameplay'] of commands)
      comparisons.set(suite, { artifact: `visual-baseline-${owner}`, folder })
  }
  return comparisons
}

export function captureEnvironment({
  screens,
  format,
  width,
  language,
  engine = '',
  destination,
  label,
  captureSource,
  dependencyDir,
}) {
  return {
    ...process.env,
    UI_CASES: screens.join(','),
    UI_FORMAT: format,
    UI_STABLE_MENU_CAPTURE: '1',
    UI_CAPTURE_ALL: '1',
    UI_CAPTURE_DIR: destination,
    UI_REPORT_PREFIX: `${destination}/${label}`,
    UI_COMPARE_BASELINE: '0',
    UI_MATRIX_CAPTURE_SOURCE: captureSource,
    UI_ENGINE: engine,
    UI_LANGUAGE: language,
    UI_SIZE: String(width),
    ...(dependencyDir ? { UI_DEPENDENCY_DIR: dependencyDir } : {}),
  }
}
