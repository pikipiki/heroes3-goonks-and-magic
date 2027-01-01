import typescript from 'typescript'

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

  if (!contracts.size) {
    return source
  }

  let proposal = source
  for (const [offset, annotation] of [...annotations].reverse()) {
    const prefix = proposal.slice(0, offset)
    const suffix = proposal.slice(offset)

    proposal = prefix + annotation + suffix
  }

  const names = [...contracts].join(', ')
  const header = '\nimport type { ' + names + " } from '" + moduleName + "'\n"
  const prefix = proposal.slice(0, last.end)
  const suffix = proposal.slice(last.end)

  return prefix + header + suffix
}
