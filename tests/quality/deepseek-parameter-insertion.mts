import typescript from 'typescript'

import type { Node } from 'typescript'

export function annotateParameters(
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
