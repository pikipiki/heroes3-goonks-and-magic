import { required } from '../../../src/browser/required-value.mts'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  screenCases,
  supplementalScreenSuites,
} from '../../../work/browser-tests/material-screen-cases.mjs'
import {
  analyzeImpact,
  buildDependencyMap,
  openDependencyMap,
} from './dependency-map.mts'
import {
  engines,
  languages,
  pagesComparisons,
  screenInventory,
  suiteFormats,
} from './matrix-plan.mjs'
import {
  caseModuleSuites,
  classifyTooling,
  toolingIndex,
} from './tooling-graph.mts'
import { fileChanges } from './workspace.mts'

import { z } from 'zod'
import type { ComparisonSelection } from './ci-impact.types.mts'
import type { OpenDependencyMap } from './dependency-map.types.mts'
import type { ReferenceLog } from './workspace.types.mts'
import type { ToolingIndex } from './tooling-graph.mts'

const DEPENDENCIES = z.looseObject({
  files: z.array(z.string()),
  tokens: z.array(z.string()),
})
export const baselineShaFile = 'baseline-sha.txt'

function hasCommit(root: string, sha: string): boolean {
  return (
    spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: root })
      .status === 0
  )
}

function fetchCommit(root: string, sha: string): boolean {
  if (hasCommit(root, sha)) return true

  spawnSync('git', ['fetch', '--no-tags', '--depth=1', 'origin', sha], {
    cwd: root,
    stdio: 'ignore',
  })

  return hasCommit(root, sha)
}

function baselineMap(suite: string, baselineDir: string): OpenDependencyMap {
  const records = readdirSync(baselineDir)
    .filter((file) => file.startsWith('deps-') && file.endsWith('.json'))
    .map((file) => ({
      suite,
      image: file.slice(5).replace(/\.json$/, '.png'),
      ...DEPENDENCIES.parse(
        JSON.parse(readFileSync(join(baselineDir, file), 'utf8')),
      ),
    }))
  const map = openDependencyMap(buildDependencyMap(records, screenInventory()))
  for (const [key, entry] of map.screens) {
    const screen = key.slice(suite.length + 1)
    const format = Object.values(suiteFormats(suite)).find(({ screens }) =>
      screens.includes(screen),
    )
    const expected =
      required(format, 'capture format').widths.length *
      languages.length *
      engines.length
    if (entry.variants < expected) map.screens.delete(key)
  }

  return map
}

function baselineCommit(
  root: string,
  baselineDir: string,
  log: ReferenceLog,
): string | null {
  const shaFile = join(baselineDir, baselineShaFile)
  if (!existsSync(shaFile)) {
    log('Impact analysis off: the reused screenshots carry no commit.')

    return null
  }

  const baselineSha = readFileSync(shaFile, 'utf8').trim()
  if (!/^[0-9a-f]{40}$/.test(baselineSha) || !fetchCommit(root, baselineSha)) {
    log(`Impact analysis off: commit ${baselineSha} is unavailable.`)

    return null
  }

  return baselineSha
}

async function captureTooling(root: string): Promise<ToolingIndex> {
  const caseSuites = await caseModuleSuites(root, {
    gameplay: screenCases,
    ...supplementalScreenSuites,
  })

  return toolingIndex(root, caseSuites)
}

export async function referenceIsReusable(
  root: string,
  suite: string,
  baselineDir: string,
  log: ReferenceLog,
): Promise<boolean> {
  const baselineSha = baselineCommit(root, baselineDir, log)
  if (!baselineSha) return false

  const tooling = await captureTooling(root)
  const requested = new Set(
    [...baselineMap(suite, baselineDir).screens.values()].flatMap(
      ({ files }) => [...files],
    ),
  )
  const reasons = fileChanges(root, baselineSha, 'HEAD').flatMap(
    ({ path, before }) => {
      if (/^(?:web|src)\//.test(path))
        return before === null && requested.has(path)
          ? [`file missing from the reused screenshots: ${path}`]
          : []

      const impact = classifyTooling(path, tooling)

      return impact === 'full' || impact.includes(suite)
        ? [`capture tool changed: ${path}`]
        : []
    },
  )
  if (reasons.length) log(`Reference captured again: ${reasons.join('; ')}`)

  return !reasons.length
}

export async function outdatedReferences(
  root: string,
  { workflow, artifact, baselineDir }: ComparisonSelection,
  log: ReferenceLog,
): Promise<string[]> {
  const outdated: string[] = []
  for (const [suite, comparison] of pagesComparisons(workflow)) {
    const directory = join(baselineDir, comparison.folder, 'actual')
    if (comparison.artifact !== artifact || !existsSync(directory)) continue

    if (!(await referenceIsReusable(root, suite, directory, log)))
      outdated.push(directory)
  }

  return outdated
}

export async function screensToCapture(
  root: string,
  suite: string,
  baselineDir: string | null | undefined,
  log: ReferenceLog,
): Promise<Set<string> | null> {
  if (process.env.GOONK_VISUAL_IMPACT === '0') return null

  if (!baselineDir) return null

  const baselineSha = baselineCommit(root, baselineDir, log)
  if (!baselineSha) return null

  const map = baselineMap(suite, baselineDir)
  const tooling = await captureTooling(root)
  const inventory = {
    [suite]: required(screenInventory()[suite], 'screen suite'),
  }
  const impact = analyzeImpact({
    map,
    changes: fileChanges(root, baselineSha, 'HEAD'),
    inventory,
    tooling,
  })
  if (impact.full) {
    log(`Every screen is captured: ${impact.fullReasons.join('; ')}`)

    return null
  }

  const screens = new Set(
    [...impact.screens.keys()].map((key) => key.slice(suite.length + 1)),
  )
  for (const [key, reasons] of impact.screens) {
    log(`Captured ${key}: ${reasons.join(' | ')}`)
  }

  log(
    `${screens.size} of ${required(inventory[suite], 'screen inventory').length} screens captured; the others are proved unchanged since ${baselineSha.slice(0, 12)}.`,
  )

  return screens
}
