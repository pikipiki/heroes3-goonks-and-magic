import { z } from 'zod'
import { required } from '../../../src/browser/required-value.mts'
import { stylesheetImpact } from './css-impact.mts'
import { classifyTooling, externalInputs } from './tooling-graph.mts'

import type {
  CaptureDependencies,
  ImpactOptions,
  MapMetadata,
  MutableImpact,
  OpenDependencyMap,
  ParsedImageName,
  PendingScreen,
  ScreenDependencies,
  StoredDependencyMap,
  VisualImpact,
} from './dependency-map.types.mts'
import type { ScreenSuites } from './tooling-graph.mts'

const IMAGE_FIELDS = z.tuple([
  z.string(),
  z.enum(['chromium', 'webkit']),
  z.string(),
  z.enum(['fr', 'en']),
  z.string(),
])

export const visualPath =
  /^(web\/|generated\/web\/|src\/|work\/browser-tests\/|tests\/quality\/|scripts\/build-ui|package(-lock)?\.json$|pnpm-(lock|workspace)\.yaml$|\.github\/workflows\/pages\.yml$)/

const sourceOutputs = [
  'web/engine/schema-runtime.mjs',
  'web/ui/mui-runtime.mjs',
  'web/ui/radar-runtime.mjs',
  'web/ui/tokens.css',
]

const imageName = /^matrix-after-(chromium|webkit)-(.+)-(fr|en)-(\d+)\.png$/

export function parseImageName(file: string): ParsedImageName | null {
  const match = imageName.exec(file)
  if (!match) return null

  const [, engine, screen, language, width] = IMAGE_FIELDS.parse(match)

  return { engine, screen, language, width: Number(width) }
}

export function buildDependencyMap(
  records: Iterable<CaptureDependencies>,
  inventory: ScreenSuites,
  metadata: MapMetadata = {},
): StoredDependencyMap {
  const dictionary: Record<'files' | 'tokens', string[]> = {
    files: [],
    tokens: [],
  }
  const indexes = {
    files: new Map<string, number>(),
    tokens: new Map<string, number>(),
  }

  const intern: (kind: keyof typeof dictionary, value: string) => number = (
    kind,
    value,
  ) => {
    if (!indexes[kind].has(value)) {
      indexes[kind].set(value, dictionary[kind].length)
      dictionary[kind].push(value)
    }

    return required(indexes[kind].get(value), 'dictionary index')
  }

  const screens: Record<string, PendingScreen> = {}
  for (const { suite, image, files, tokens } of records) {
    const parsed = parseImageName(image)
    if (!parsed || !inventory[suite]?.includes(parsed.screen)) continue

    const key = `${suite}/${parsed.screen}`
    const entry = (screens[key] ??= {
      files: new Set<number>(),
      tokens: new Set<number>(),
      variants: 0,
    })
    for (const file of files) entry.files.add(intern('files', file))

    for (const token of tokens) entry.tokens.add(intern('tokens', token))

    entry.variants += 1
  }

  return {
    version: 1,
    ...metadata,
    inventory,
    dictionary,
    screens: Object.fromEntries(
      Object.entries(screens).map(([key, entry]) => [
        key,
        {
          files: [...entry.files].sort((left, right) => left - right),
          tokens: [...entry.tokens].sort((left, right) => left - right),
          variants: entry.variants,
        },
      ]),
    ),
  }
}

export function openDependencyMap(map: StoredDependencyMap): OpenDependencyMap {
  const screens = new Map<string, ScreenDependencies>()
  for (const [key, entry] of Object.entries(map.screens)) {
    screens.set(key, {
      files: new Set(
        entry.files.map((index) =>
          required(map.dictionary.files[index], 'file'),
        ),
      ),
      tokens: new Set(
        entry.tokens.map((index) =>
          required(map.dictionary.tokens[index], 'token').toLowerCase(),
        ),
      ),
      variants: entry.variants,
    })
  }

  return { ...map, screens }
}

export function analyzeImpact(options: ImpactOptions): VisualImpact {
  const { map, changes, inventory, tooling } = options
  const result: MutableImpact = {
    full: false,
    fullReasons: [],
    screens: new Map<string, string[]>(),
    ignored: [],
    neutral: [],
  }
  const allKeys = Object.entries(inventory).flatMap(([suite, screens]) =>
    screens.map((screen) => `${suite}/${screen}`),
  )

  const mark: (key: string, reason: string) => void = (key, reason) => {
    const reasons = result.screens.get(key) ?? []
    if (reasons.length < 6) reasons.push(reason)

    result.screens.set(key, reasons)
  }

  const fullRun: (reason: string) => void = (reason) => {
    result.full = true
    result.fullReasons.push(reason)
  }

  const dependentsOf: (servedPath: string) => [string, ScreenDependencies][] = (
    servedPath,
  ) => [...map.screens].filter(([, entry]) => entry.files.has(servedPath))

  for (const key of allKeys) {
    if (!map.screens.has(key)) mark(key, 'écran absent de la carte')
  }

  for (const change of changes) {
    const { path: storedPath } = change
    const relocated = storedPath.startsWith('generated/web/')
    const path = relocated ? storedPath.slice('generated/'.length) : storedPath
    const external = externalInputs.some(([prefix]) => path.startsWith(prefix))
    if (!visualPath.test(path) && !external) {
      result.ignored.push(path)
      continue
    }

    if (path.startsWith('src/')) {
      for (const output of sourceOutputs) {
        for (const [key] of dependentsOf(output)) {
          mark(key, `${path} → ${output}`)
        }
      }

      continue
    }

    if (!path.startsWith('web/')) {
      const impact = classifyTooling(path, tooling)
      if (impact === 'full') fullRun(`outil de capture : ${path}`)
      else if (impact === 'neutral') result.neutral.push(path)
      else {
        for (const suite of impact) {
          for (const screen of inventory[suite] ?? []) {
            mark(`${suite}/${screen}`, `cas de la suite modifiés : ${path}`)
          }
        }
      }

      continue
    }

    const dependents = dependentsOf(path)
    if (change.before === null && !relocated) {
      result.neutral.push(path)
      continue
    }

    if (path.endsWith('.css') && change.after !== null) {
      const impact = stylesheetImpact(change.before, change.after, dependents)
      if (impact) {
        for (const [key, rules] of impact.impacted) {
          mark(key, `${path} : ${rules.join(' | ')}`)
        }

        continue
      }
    }

    for (const [key] of dependents) mark(key, `fichier chargé : ${path}`)
  }

  if (result.full) {
    for (const key of allKeys) mark(key, 'version complète')
  }

  return result
}
