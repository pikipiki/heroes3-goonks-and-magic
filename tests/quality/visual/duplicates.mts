import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PNG } from 'pngjs'
import {
  screenCases,
  stateFor,
  supplementalScreenSuites,
} from '../../../work/browser-tests/material-screen-cases.mjs'
import {
  engines,
  imageFile,
  languages,
  matrixSuites,
  suiteFormats,
  suiteScreens,
} from './matrix-plan.mjs'

import type {
  DuplicatePixels,
  DuplicateDefinitions,
  DiscardedCapture,
  WorkflowSteps,
  DuplicateReport,
} from './duplicates.types.mts'

function pixelHash(file: string): string {
  const png = PNG.sync.read(readFileSync(file))

  return createHash('sha256')
    .update(`${png.width}x${png.height}`)
    .update(png.data)
    .digest('hex')
    .slice(0, 16)
}

export function pixelDuplicates(baselineDir: string): DuplicatePixels {
  const groups = new Map<string, string[]>()
  const incomplete = []
  for (const suite of matrixSuites) {
    for (const { screens, widths } of Object.values(suiteFormats(suite))) {
      for (const screen of screens) {
        const files = engines.flatMap((engine) =>
          languages.flatMap((language) =>
            widths.map((width) =>
              join(
                baselineDir,
                suite,
                imageFile(engine, screen, language, width),
              ),
            ),
          ),
        )
        if (!files.every((file) => existsSync(file))) {
          incomplete.push(`${suite}/${screen}`)
          continue
        }

        const signature = files.map(pixelHash).join(',')
        groups.set(signature, [
          ...(groups.get(signature) ?? []),
          `${suite}/${screen}`,
        ])
      }
    }
  }

  return {
    duplicates: [...groups.values()].filter((group) => group.length > 1),
    incomplete,
  }
}

export function definitionDuplicates(): DuplicateDefinitions {
  const suites = { gameplay: screenCases, ...supplementalScreenSuites }
  const byId = new Map<string, string[]>()
  const byDefinition = new Map<string, string[]>()
  for (const [suite, cases] of Object.entries(suites)) {
    const listed = new Set(
      suite === 'gameplay'
        ? suiteScreens('gameplay')
        : cases.map(([screen]) => screen),
    )
    for (const entry of cases) {
      if (!listed.has(entry[0])) continue

      byId.set(entry[0], [...(byId.get(entry[0]) ?? []), suite])
      const key = JSON.stringify([stateFor(entry), entry.slice(2)])
      byDefinition.set(key, [
        ...(byDefinition.get(key) ?? []),
        `${suite}/${entry[0]}`,
      ])
    }
  }

  return {
    sameId: [...byId]
      .filter(([, owners]) => owners.length > 1)
      .map(([screen, owners]) => ({ screen, suites: owners })),
    sameDefinition: [...byDefinition.values()].filter(
      (group) => group.length > 1,
    ),
  }
}

export function discardedCaptures(): DiscardedCapture[] {
  return matrixSuites
    .filter((suite) => suiteScreens(suite).includes('setup'))
    .map((suite) => {
      const widths = Object.values(suiteFormats(suite))
        .filter(({ screens }) => screens.includes('setup'))
        .reduce((total, { widths: list }) => total + list.length, 0)

      return {
        suite,
        screen: 'setup',
        captures: widths * languages.length * engines.length,
        reason:
          'capturé dans le groupe standard puis écrasé par la capture isolée (Playwright épinglé)',
      }
    })
}

export function repeatedWorkflowSteps(workflow: string): WorkflowSteps {
  const suites = [
    ...workflow.matchAll(
      /compare-screen-matrix\.mjs\s+"[^"]+"\s+"[^"]+"(?:[ \t]+([a-z0-9-]+))?/g,
    ),
  ].map((match) => match[1] ?? 'gameplay')
  const counts = new Map<string, number>()
  for (const suite of suites) counts.set(suite, (counts.get(suite) ?? 0) + 1)

  return {
    compared: [...new Set(suites)],
    repeated: [...counts]
      .filter(([, total]) => total > 1)
      .map(([suite, total]) => ({ suite, total })),
    missing: matrixSuites.filter((suite) => !suites.includes(suite)),
  }
}

export function renderDuplicates(report: DuplicateReport): string {
  const lines = ['# Doublons des tests visuels', '']
  lines.push('## Vrais doublons (pixels identiques partout)', '')
  if (!report.pixels)
    lines.push(
      '- Pas de références complètes en cache : lancez d’abord la version complète.',
    )
  else if (!report.pixels.duplicates.length) lines.push('- Aucun.')

  for (const group of report.pixels?.duplicates ?? [])
    lines.push(`- ${group.join(' = ')}`)

  if (report.pixels?.incomplete.length)
    lines.push(
      `- ${report.pixels.incomplete.length} écran(s) non vérifiés faute de références complètes.`,
    )

  lines.push('', '## Captures jetées', '')
  for (const item of report.discarded)
    lines.push(
      `- ${item.suite}/${item.screen} : ${item.captures} captures, ${item.reason}`,
    )

  lines.push('', '## Suites comparées plusieurs fois dans pages.yml', '')
  lines.push(
    report.workflow.repeated.length
      ? report.workflow.repeated
          .map(({ suite, total }) => `- ${suite} : ${total} fois`)
          .join('\n')
      : '- Aucune.',
  )
  if (report.workflow.missing.length)
    lines.push(
      '',
      `Suites jamais comparées par pages.yml : ${report.workflow.missing.join(', ')}`,
    )

  lines.push('', '## Même identifiant dans plusieurs suites', '')
  lines.push(
    report.definitions.sameId.length
      ? report.definitions.sameId
          .map(({ screen, suites }) => `- ${screen} : ${suites.join(', ')}`)
          .join('\n')
      : '- Aucun.',
  )
  lines.push(
    '',
    '## Même état et mêmes actions (candidats, assertions propres à vérifier)',
    '',
  )
  for (const group of report.definitions.sameDefinition)
    lines.push(`- ${group.join(', ')}`)

  return lines.join('\n') + '\n'
}
