import typescript from 'typescript'

import { trustedNamedImport } from './migration-guard-imports.mts'

import type { Node } from 'typescript'

const BROWSER_TEST = /^work\/browser-tests\/[a-z\d-]+\.mts$/u
const CONTRACTS = new Map([
  ['page', 'Page'],
  ['browser', 'Browser'],
])

export const FOUR_LOTS = /^work\/browser-tests\/wog-four-lots-[a-z-]+\.mts$/u
const SCENARIO_CONTRACTS = new Map([
  ['command', 'FourLotsCommand'],
  ['mapTile', 'FourLotsTile'],
])

export function browserParameterDraft(source: string, target: string): string {
  if (!BROWSER_TEST.test(target) || /\b(?:Page|Browser)\b/u.test(source)) {
    return source
  }

  return annotateParameters(source, target, CONTRACTS, 'playwright-core')
}

const SCREEN_TEST =
  /^work\/browser-tests\/(?:qualify-[a-z\d-]+|[a-z\d-]+-compare)\.mts$/u
const SCREEN_CONTRACTS = new Map([
  ['locale', 'string'],
  ['source', 'string'],
  ['viewport', 'ScreenViewport'],
])

export function screenParameterDraft(source: string, target: string): string {
  if (!SCREEN_TEST.test(target) || /\bScreenViewport\b/u.test(source)) {
    return source
  }

  const bindings = new Map(SCREEN_CONTRACTS)
  if (/\[\s*locale\s*\]/u.test(source)) {
    bindings.delete('locale')
  }

  const draft = annotateParameters(
    source,
    target,
    bindings,
    './qualify-screen-capture.types.mts',
  )
  if (draft === source || !draft.includes('source: string')) {
    return draft
  }

  return guardComparisonRoots(draft, target)
}

const ROOTS = 'const [workspace, reference, output] = process.argv.slice(2)'
const SOURCE_LOOP = 'for (const source of [reference, workspace]) {'
const SOURCE_GUARD =
  "if (source === undefined) { throw new Error('Missing comparison source') }"
const ROOT_GUARD =
  "if (workspace === undefined || reference === undefined) { throw new Error('Missing comparison roots') }"

function guardComparisonRoots(source: string, target: string): string {
  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const roots = tree.statements.find(
    (statement) =>
      typescript.isVariableStatement(statement) &&
      statement.getText() === ROOTS,
  )
  const guarded = source.includes(ROOT_GUARD) || source.includes(SOURCE_GUARD)
  if (!roots || guarded) {
    return source
  }

  const rootsEnd = roots.end
  const positions = new Set<number>()
  const calls = new Set<string>()

  function visit(node: Node): void {
    if (typescript.isAwaitExpression(node) && node.getStart() > rootsEnd) {
      const call = node.getText()
      calls.add(call)
      if (call.startsWith('await sample(page, source,')) {
        const loop = typescript.findAncestor(node, typescript.isForOfStatement)
        if (loop && loop.getText().startsWith(SOURCE_LOOP)) {
          positions.add(loop.statement.getStart() + 1)
        }
      }
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  const offsets = [...positions]
  if (offsets.length) {
    let draft = source
    for (const offset of offsets.reverse()) {
      draft = draft.slice(0, offset) + '\n' + SOURCE_GUARD + draft.slice(offset)
    }

    return draft
  }

  const pairedSamples =
    calls.has('await sample(reference, viewport)') &&
    calls.has('await sample(workspace, viewport)')
  const pairedObservations =
    calls.has('await observe(browser, viewport, locale, reference)') &&
    calls.has('await observe(browser, viewport, locale, workspace)')
  if (!pairedSamples && !pairedObservations) {
    return source
  }

  return source.slice(0, rootsEnd) + '\n' + ROOT_GUARD + source.slice(rootsEnd)
}

export function scenarioParameterDraft(source: string, target: string): string {
  if (!FOUR_LOTS.test(target) || /\bFourLots(?:Command|Tile)\b/u.test(source)) {
    return source
  }

  return annotateParameters(
    source,
    target,
    SCENARIO_CONTRACTS,
    './wog-four-lots.types.mts',
  )
}

function annotateParameters(
  source: string,
  target: string,
  bindings: ReadonlyMap<string, string>,
  moduleName: string,
): string {
  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const imports = tree.statements.filter(typescript.isImportDeclaration)
  const last = imports.at(-1)
  if (!last) {
    return source
  }

  const importEnd = last.end
  const contracts = new Set<string>()
  const annotations = new Map<number, string>()

  function visit(node: Node): void {
    if (typescript.isFunctionDeclaration(node)) {
      for (const parameter of node.parameters) {
        if (parameter.type || parameter.initializer) {
          continue
        }

        if (parameter.questionToken) {
          continue
        }

        if (
          parameter.dotDotDotToken ||
          !typescript.isIdentifier(parameter.name)
        ) {
          continue
        }

        const contract = bindings.get(parameter.name.text)
        if (contract && parameter.name.end > importEnd) {
          contracts.add(contract)
          annotations.set(parameter.name.end, ': ' + contract)
        }
      }
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)

  if (!annotations.size) {
    return source
  }

  let proposal = source
  for (const [offset, annotation] of [...annotations].reverse()) {
    const prefix = proposal.slice(0, offset)
    const suffix = proposal.slice(offset)

    proposal = prefix + annotation + suffix
  }

  contracts.delete('string')
  if (!contracts.size) {
    return proposal
  }

  const names = [...contracts].join(', ')
  const header = '\nimport type { ' + names + " } from '" + moduleName + "'\n"
  const prefix = proposal.slice(0, last.end)
  const suffix = proposal.slice(last.end)

  return prefix + header + suffix
}

const DIGEST_BODY =
  "(bytes) => createHash('sha256').update(bytes).digest('hex')"
const DIGEST_TYPE = ': (bytes: BinaryLike) => string'
const DIGEST_IMPORT = "\nimport type { BinaryLike } from 'node:crypto'\n"

export function digestParameterDraft(source: string, target: string): string {
  const eligible = BROWSER_TEST.test(target) && source.includes(DIGEST_BODY)
  if (!eligible || source.includes('BinaryLike')) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const last = tree.statements.filter(typescript.isImportDeclaration).at(-1)
  if (!last || !trustedNamedImport(tree, 'createHash', 'node:crypto')) {
    return source
  }

  for (const statement of tree.statements) {
    if (
      !typescript.isVariableStatement(statement) ||
      statement.getStart() < last.end
    ) {
      continue
    }

    const list = statement.declarationList
    if (!(list.flags & typescript.NodeFlags.Const)) {
      continue
    }

    for (const declaration of list.declarations) {
      if (declaration.type || !typescript.isIdentifier(declaration.name)) {
        continue
      }

      const expression = declaration.initializer
      if (!expression || !typescript.isArrowFunction(expression)) {
        continue
      }

      if (expression.getText() === DIGEST_BODY) {
        const prefix = source.slice(0, last.end)
        const middle = source.slice(last.end, declaration.name.end)
        const suffix = source.slice(declaration.name.end)

        return prefix + DIGEST_IMPORT + middle + DIGEST_TYPE + suffix
      }
    }
  }

  return source
}

const PARAMETER_STAGES = new Set(['parameters', 'scenario', 'screen', 'digest'])
const PARAMETER_DIAGNOSTIC = /^TS(?:7006|7031): /u
const MIME_TABLE = /^(?:mime|mimes|contentTypes|fileTypes|type)$/u
const MIME_INDEX =
  "TS7053: Element implicitly has an 'any' type because expression of type 'string' can't be used to index type '"
const MIME_TYPE = ': Partial<Record<string, string>>'

export function browserAnnotationDiagnostic(
  stage: string,
  message: string,
): boolean {
  if (stage === 'mime') {
    return message.startsWith(MIME_INDEX)
  }

  return PARAMETER_STAGES.has(stage) && PARAMETER_DIAGNOSTIC.test(message)
}

function isMediaTable(expression: Node): boolean {
  if (
    !typescript.isObjectLiteralExpression(expression) ||
    !expression.properties.length
  ) {
    return false
  }

  return expression.properties.every((field) => {
    if (
      !typescript.isPropertyAssignment(field) ||
      !typescript.isStringLiteral(field.name)
    ) {
      return false
    }

    const value = field.initializer
    if (!typescript.isStringLiteral(value)) {
      return false
    }

    return /^\.[a-z0-9]+$/u.test(field.name.text) && value.text.includes('/')
  })
}

export function mediaTableDraft(source: string, target: string): string {
  if (!BROWSER_TEST.test(target) || !source.includes('[extname(')) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  if (!trustedNamedImport(tree, 'extname', 'node:path')) {
    return source
  }

  for (const statement of tree.statements) {
    if (!typescript.isVariableStatement(statement)) {
      continue
    }

    const list = statement.declarationList
    if (!(list.flags & typescript.NodeFlags.Const)) {
      continue
    }

    for (const declaration of list.declarations) {
      const name = declaration.name.getText()
      if (declaration.type || !MIME_TABLE.test(name)) {
        continue
      }

      const expression = declaration.initializer
      if (!expression || !isMediaTable(expression)) {
        continue
      }

      if (source.includes(name + '[extname(')) {
        const offset = declaration.name.end

        return source.slice(0, offset) + MIME_TYPE + source.slice(offset)
      }
    }
  }

  return source
}
