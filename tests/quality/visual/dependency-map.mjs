import { stylesheetImpact } from './css-impact.mjs'
import { classifyTooling, externalInputs } from './tooling-graph.mjs'

export const visualPath =
  /^(web\/|generated\/web\/|src\/|work\/browser-tests\/|tests\/quality\/|scripts\/build-ui|package(-lock)?\.json$|pnpm-(lock|workspace)\.yaml$|\.github\/workflows\/pages\.yml$)/

const sourceOutputs = [
  'web/engine/schema-runtime.mjs',
  'web/ui/mui-runtime.mjs',
  'web/ui/radar-runtime.mjs',
  'web/ui/tokens.css',
]

const imageName = /^matrix-after-(chromium|webkit)-(.+)-(fr|en)-(\d+)\.png$/

export function parseImageName(file) {
  const match = imageName.exec(file)
  if (!match) return null
  const [, engine, screen, language, width] = match
  return { engine, screen, language, width: Number(width) }
}

export function buildDependencyMap(records, inventory, metadata = {}) {
  const dictionary = { files: [], tokens: [] }
  const indexes = { files: new Map(), tokens: new Map() }
  const intern = (kind, value) => {
    if (!indexes[kind].has(value)) {
      indexes[kind].set(value, dictionary[kind].length)
      dictionary[kind].push(value)
    }
    return indexes[kind].get(value)
  }
  const screens = {}
  for (const { suite, image, files, tokens } of records) {
    const parsed = parseImageName(image)
    if (!parsed || !inventory[suite]?.includes(parsed.screen)) continue
    const key = `${suite}/${parsed.screen}`
    const entry = (screens[key] ??= {
      files: new Set(),
      tokens: new Set(),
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

export function openDependencyMap(map) {
  const screens = new Map()
  for (const [key, entry] of Object.entries(map.screens)) {
    screens.set(key, {
      files: new Set(entry.files.map((index) => map.dictionary.files[index])),
      tokens: new Set(
        entry.tokens.map((index) => map.dictionary.tokens[index].toLowerCase()),
      ),
      variants: entry.variants,
    })
  }
  return { ...map, screens }
}

export function analyzeImpact({ map, changes, inventory, tooling }) {
  const result = {
    full: false,
    fullReasons: [],
    screens: new Map(),
    ignored: [],
    neutral: [],
  }
  const allKeys = Object.entries(inventory).flatMap(([suite, screens]) =>
    screens.map((screen) => `${suite}/${screen}`),
  )
  const mark = (key, reason) => {
    const reasons = result.screens.get(key) ?? []
    if (reasons.length < 6) reasons.push(reason)
    result.screens.set(key, reasons)
  }
  const fullRun = (reason) => {
    result.full = true
    result.fullReasons.push(reason)
  }
  const dependentsOf = (servedPath) =>
    [...map.screens].filter(([, entry]) => entry.files.has(servedPath))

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
