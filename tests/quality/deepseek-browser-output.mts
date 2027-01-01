import typescript from 'typescript'

import type { Node } from 'typescript'

export const OUTPUT_ERROR =
  "TS2345: Argument of type 'string | undefined' is not assignable to parameter of type 'string'."
const BROWSER_TEST = /^work\/browser-tests\/[a-z\d-]+\.mts$/u
const ARGUMENTS = 'const [workspace, reference, output] = process.argv.slice(2)'
const WRITE = /^await\s+writeFile\(\s*join\(\s*output\s*,/u
const GUARD = "if (output === undefined) { throw new Error('Missing output') }"

export function browserOutputDraft(source: string, target: string): string {
  if (!BROWSER_TEST.test(target) || source.includes(GUARD)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const declaration = tree.statements.find(
    (statement) =>
      typescript.isVariableStatement(statement) &&
      statement.getText() === ARGUMENTS,
  )
  if (!declaration) {
    return source
  }

  const guards = new Map<Node, number>()

  function visit(node: Node): void {
    if (typescript.isExpressionStatement(node) && WRITE.test(node.getText())) {
      const owner = node.parent
      const direct = typescript.isBlock(owner) || owner === tree
      if (direct && !guards.has(owner)) {
        guards.set(owner, node.getStart())
      }
    }

    typescript.forEachChild(node, visit)
  }

  for (const statement of tree.statements) {
    if (statement.getStart() > declaration.end) {
      visit(statement)
    }
  }

  let draft = source
  for (const offset of [...guards.values()].reverse()) {
    const prefix = draft.slice(0, offset)
    const suffix = draft.slice(offset)

    draft = prefix + GUARD + '\n' + suffix
  }

  return draft
}
