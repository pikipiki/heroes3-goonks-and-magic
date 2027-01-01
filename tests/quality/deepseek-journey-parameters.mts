import typescript from 'typescript'

import { annotateParameters } from './deepseek-parameter-insertion.mts'

import type { SourceFile } from 'typescript'

const JOURNEY_TARGET = /^work\/browser-tests\/[a-z\d-]+\.mts$/u
const JOURNEY_MODULES = new Map([
  ['./native-journey.mjs', 'NativeJourney'],
  ['./native-journey.mts', 'NativeJourney'],
  ['./lobby-visual-journey.mts', 'LobbyJourney'],
])

export function journeyParameterDraft(source: string, target: string): string {
  if (!JOURNEY_TARGET.test(target) || !/\bjourney\b/u.test(source)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const modules = new Set<string>()

  for (const statement of tree.statements) {
    if (!typescript.isImportDeclaration(statement)) {
      continue
    }

    const clause = statement.importClause
    const path = statement.moduleSpecifier
    const valueImport = clause && !clause.isTypeOnly
    if (!valueImport || !typescript.isStringLiteral(path)) {
      continue
    }

    if (JOURNEY_MODULES.has(path.text)) {
      modules.add(path.text)
    }
  }

  const [path] = modules
  if (modules.size !== 1 || !path) {
    return source
  }

  const contract = JOURNEY_MODULES.get(path)
  if (!contract || /\b(?:NativeJourney|LobbyJourney)\b/u.test(source)) {
    return source
  }

  const bindings = new Map([['journey', contract]])

  return annotateParameters(source, target, bindings, path)
}

const POSITION = /\((\d+),(\d+)\): (TS\d+:[\s\S]*)$/u
const JOURNEY_TYPES = new Set(JOURNEY_MODULES.values())
const BROWSER_TYPES = new Set(['Page', 'Browser'])

function newErrors(
  tree: SourceFile,
  previous: string[],
  diagnostics: readonly string[],
): number[] {
  const offsets: number[] = []

  for (const diagnostic of diagnostics) {
    const match = POSITION.exec(diagnostic)
    if (!match) {
      continue
    }

    const [, line, column, message] = match
    if (!message) {
      continue
    }

    const found = previous.indexOf(message)
    if (found >= 0) {
      previous.splice(found, 1)
      continue
    }

    const offset = tree.getPositionOfLineAndCharacter(
      Number(line) - 1,
      Number(column) - 1,
    )

    offsets.push(offset)
  }

  return offsets
}

export function retainBrowserParameters(
  stage: string,
  tree: SourceFile | undefined,
  previous: string[],
  diagnostics: readonly string[],
): string | undefined {
  if (!tree) {
    return undefined
  }

  const contracts = stage === 'journey' ? JOURNEY_TYPES : BROWSER_TYPES
  const offsets = newErrors(tree, previous, diagnostics)
  const removed = new Map<number, number>()
  let retained = false

  for (const statement of tree.statements) {
    if (!typescript.isFunctionDeclaration(statement)) {
      continue
    }

    for (const parameter of statement.parameters) {
      if (!parameter.type || !contracts.has(parameter.type.getText(tree))) {
        continue
      }

      const affected = offsets.some(
        (offset) => statement.pos <= offset && offset < statement.end,
      )
      if (affected) {
        removed.set(parameter.name.end, parameter.type.end)
      } else {
        retained = true
      }
    }
  }

  if (!retained || !removed.size) {
    return undefined
  }

  let source = tree.text
  for (const [start, finish] of [...removed].reverse()) {
    source = source.slice(0, start) + source.slice(finish)
  }

  return source
}
