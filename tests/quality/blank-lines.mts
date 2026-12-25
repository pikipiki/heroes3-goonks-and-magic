import { ESLintUtils } from '@typescript-eslint/utils'
import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

type BlankLineContext = Readonly<TSESLint.RuleContext<'blank', ['test'?]>>

interface Gap {
  readonly last: TSESTree.Token
  readonly following: TSESTree.Token
}

interface StatementList {
  readonly body: readonly TSESTree.Node[]
}

const BLOCKS =
  /^(?:If|For|ForIn|ForOf|While|DoWhile|Switch|Try)Statement$|^ClassDeclaration$/u
const FUNCTION_VALUES = /^(?:Arrow)?FunctionExpression$/u
const DECLARED_FUNCTIONS = /^(?:TSDeclareFunction|FunctionDeclaration)$/u

function contentOf(node: TSESTree.Node): TSESTree.Node {
  return ('declaration' in node && node.declaration) || node
}

function innerExpression(node: TSESTree.Node): TSESTree.Node | null {
  if ('argument' in node) {
    return node.argument
  }

  if ('callee' in node) {
    return node.callee
  }

  return 'object' in node ? node.object : null
}

function startsWithExpect(node: TSESTree.Node): boolean {
  if (node.type === 'Identifier') {
    return node.name === 'expect'
  }

  const inner = innerExpression(node)

  return inner !== null && startsWithExpect(inner)
}

function testStep(node: TSESTree.Node): string {
  if (node.type === 'VariableDeclaration') {
    return 'constant'
  }

  if (node.type !== 'ExpressionStatement') {
    return node.type
  }

  return startsWithExpect(node.expression) ? 'expect' : 'action'
}

function isFunction(node: TSESTree.Node): boolean {
  return (
    DECLARED_FUNCTIONS.test(node.type) ||
    (node.type === 'VariableDeclaration' &&
      node.declarations.some(
        ({ init }) => init && FUNCTION_VALUES.test(init.type),
      ))
  )
}

function needsBlankLine(
  node: TSESTree.Node,
  next: TSESTree.Node,
  inTest: boolean,
): boolean {
  if (contentOf(node).type === 'TSDeclareFunction') {
    return false
  }

  return (
    next.type === 'ReturnStatement' ||
    (inTest && testStep(node) !== testStep(next)) ||
    BLOCKS.test(contentOf(node).type) ||
    isFunction(contentOf(node)) ||
    isFunction(contentOf(next))
  )
}

function isSameLine(before: TSESTree.Token, after: TSESTree.Token): boolean {
  return before.loc.end.line === after.loc.start.line
}

function present<Value>(value: Value | null): Value {
  return ESLintUtils.nullThrows(value, 'a token around the statement')
}

function startsLine(
  source: Readonly<TSESLint.SourceCode>,
  token: TSESTree.Token,
): boolean {
  return (
    token.value === ';' &&
    !isSameLine(present(source.getTokenBefore(token)), token)
  )
}

function gapAfter(
  source: Readonly<TSESLint.SourceCode>,
  next: TSESTree.Node,
): Gap {
  let following: TSESTree.Token = present(source.getFirstToken(next))
  let last: TSESTree.Token = present(source.getTokenBefore(following))

  if (startsLine(source, last) && isSameLine(last, following)) {
    following = last
    last = present(source.getTokenBefore(last))
  }

  for (const comment of source.getCommentsBefore(following)) {
    if (!isSameLine(last, comment)) {
      return { last, following: comment }
    }

    last = comment
  }

  return { last, following }
}

function checkBlankLines(context: BlankLineContext): TSESLint.RuleListener {
  const { sourceCode } = context
  const inTest = context.options[0] === 'test'

  function checkPair(node: TSESTree.Node, next: TSESTree.Node): TSESTree.Node {
    const { last, following } = gapAfter(sourceCode, next)
    const lines = following.loc.start.line - last.loc.end.line

    function addBlankLine(fixer: TSESLint.RuleFixer): TSESLint.RuleFix {
      return fixer.insertTextAfter(last, lines ? '\n' : '\n\n')
    }

    if (lines < 2 && needsBlankLine(node, next, inTest)) {
      context.report({
        node: next,
        messageId: 'blank',
        fix: addBlankLine,
      })
    }

    return next
  }

  function check(statements: readonly TSESTree.Node[]): void {
    if (statements.length) {
      statements.reduce(checkPair)
    }
  }

  function checkBody({ body }: StatementList): void {
    check(body)
  }

  function checkChoice({ consequent }: TSESTree.SwitchCase): void {
    check(consequent)
  }

  return {
    Program: checkBody,
    BlockStatement: checkBody,
    StaticBlock: checkBody,
    TSModuleBlock: checkBody,
    SwitchCase: checkChoice,
  }
}

export const blankLines: TSESLint.RuleModule<'blank', ['test'?]> = {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [{ type: 'string', enum: ['test'] }],
    messages: {
      blank:
        'Leave a blank line around a function, after a block, before a return and between the steps of a test',
    },
  },
  create: checkBlankLines,
}
