import typescript from 'typescript'

import { sameErasedModule } from './check-erased-module.mts'

import type { ArrowFunction, Node, SourceFile } from 'typescript'

const NATIVE_TEST = /^work\/browser-tests\/[a-z\d-]+-native-e2e\.mts$/u
const WAITER = /^(?:page|p|activePage)\.waitForFunction$/u
const WAIT_NAMES =
  /\b(?:NativePredicate|NativeWaitResult|TimedNativeWait|NativeWait)\b/u
const TIMED_ARGUMENTS = 3

function isWait(node: Node): node is ArrowFunction {
  if (!typescript.isArrowFunction(node)) {
    return false
  }

  if (node.type || node.typeParameters) {
    return false
  }

  const owner = node.parent
  if (!typescript.isVariableDeclaration(owner)) {
    return false
  }

  if (owner.type || owner.name.getText() !== 'wait') {
    return false
  }

  const body = node.body
  if (
    !typescript.isCallExpression(body) ||
    !WAITER.test(body.expression.getText())
  ) {
    return false
  }

  const [predicate, argument, timeout] = node.parameters
  const [check, value] = body.arguments
  const missingInput = !check || !value
  if (!predicate || missingInput) {
    return false
  }

  if (node.parameters.length > TIMED_ARGUMENTS || node.modifiers) {
    return false
  }

  for (const field of node.parameters) {
    const unsupported = field.type || field.dotDotDotToken
    if (!typescript.isIdentifier(field.name) || unsupported) {
      return false
    }

    if (field !== timeout && field.initializer) {
      return false
    }
  }

  if (timeout) {
    if (
      !timeout.initializer ||
      !typescript.isNumericLiteral(timeout.initializer)
    ) {
      return false
    }
  }

  const actual = argument?.name.getText() ?? 'null'

  return (
    check.getText() === predicate.name.getText() && value.getText() === actual
  )
}

function waitArrow(tree: SourceFile): ArrowFunction | undefined {
  const matches: ArrowFunction[] = []

  function visit(node: Node): void {
    if (isWait(node)) {
      matches.push(node)
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)

  return matches.length === 1 ? matches[0] : undefined
}

export function nativeWaitDraft(source: string, target: string): string {
  if (!NATIVE_TEST.test(target) || WAIT_NAMES.test(source)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const arrow = waitArrow(tree)
  if (!arrow) {
    return source
  }

  const [predicate, argument, timeout] = arrow.parameters
  const imports = tree.statements.filter(typescript.isImportDeclaration)
  const last = imports.at(-1)
  const missingImport = !last || last.end > arrow.parent.getStart()
  if (!predicate || missingImport) {
    return source
  }

  const prefix = source.slice(0, last.end)
  const between = source.slice(last.end, arrow.parent.getStart())
  const tail = source.slice(arrow.equalsGreaterThanToken.getStart())
  const names = ['NativeWaitResult']
  let annotation = 'wait = (' + predicate.name.getText() + ': () => unknown)'
  if (argument) {
    const contract = timeout ? 'TimedNativeWait' : 'NativeWait'
    names.push('NativePredicate', contract)
    const extra = timeout ? ', ' + timeout.getText() : ''
    const first = predicate.name.getText() + ': NativePredicate<Input>'
    const second = argument.name.getText() + ': Input'
    annotation =
      'wait: ' + contract + ' = <Input,>(' + first + ', ' + second + extra + ')'
  }

  const header =
    '\nimport type { ' +
    names.join(', ') +
    " } from './native-wait.types.mts'\n"
  const proposal =
    prefix + header + between + annotation + ': NativeWaitResult ' + tail

  if (!sameErasedModule(source, proposal)) {
    return source
  }

  return guardTreasuryWait(proposal, target)
}

const WAIT_DIAGNOSTIC = /^TS(?:2554|7006|7031): /u
const WAIT_RECEIVER =
  "is not assignable to type '(ready: () => boolean) => NativeWaitResult'.\n" +
  '  Target signature provides too few arguments. Expected 2 or more, but got 1.'

export function waitDiagnostic(message: string): boolean {
  const missingArgument =
    message.startsWith('TS2322: Type ') && message.endsWith(WAIT_RECEIVER)

  return WAIT_DIAGNOSTIC.test(message) || missingArgument
}

const STATE_GUARD =
  "if (goonkMobileState === undefined) { throw new Error('Missing goonkMobileState') }"
const TREASURY = 'goonkMobileState.resources[6]'
const TREASURY_GUARD =
  "if (gold === undefined) { throw new Error('Missing initial gold') }"

const REWARD =
  "goonkMobileState.mode==='map'&&goonkMobileState.resources[6]>gold"

export function guardedStateReturn(expression: string): string {
  return '{ ' + STATE_GUARD + ' return ' + expression + ' }'
}

function callbackForms(expression: string): string[] {
  return [expression, guardedStateReturn(expression)]
}

const GOLD_READS = new Set(
  callbackForms(TREASURY).flatMap((body) => [
    'const gold=await p.evaluate(()=>' + body + ')',
    'const gold=await page.evaluate(()=>' + body + ')',
  ]),
)
const GOLD_WAITS = new Set(
  callbackForms(REWARD).map((body) => 'await wait(gold=>' + body + ',gold)'),
)

function guardTreasuryWait(source: string, target: string): string {
  if (!source.includes(TREASURY) || source.includes(TREASURY_GUARD)) {
    return source
  }

  const tree = typescript.createSourceFile(
    target,
    source,
    typescript.ScriptTarget.Latest,
    true,
  )
  const positions: number[] = []

  function visit(node: Node): void {
    if (typescript.isBlock(node) || typescript.isSourceFile(node)) {
      let captured = false
      for (const statement of node.statements) {
        if (
          typescript.isVariableStatement(statement) &&
          GOLD_READS.has(statement.declarationList.getText())
        ) {
          captured = true
        }

        const rewardWait =
          typescript.isExpressionStatement(statement) &&
          GOLD_WAITS.has(statement.expression.getText())
        if (captured && rewardWait) {
          positions.push(statement.getStart())
        }
      }
    }

    typescript.forEachChild(node, visit)
  }

  visit(tree)
  const [offset] = positions
  if (positions.length !== 1 || offset === undefined) {
    return source
  }

  return source.slice(0, offset) + TREASURY_GUARD + ' ' + source.slice(offset)
}
