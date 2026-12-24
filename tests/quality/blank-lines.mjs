const blocks =
  /^(?:If|For|ForIn|ForOf|While|DoWhile|Switch|Try)Statement$|^ClassDeclaration$/u
const functions = /^(?:Arrow)?FunctionExpression$/u

const contentOf = (node) => node.declaration ?? node

const startsWithExpect = (node) => {
  if (node.type === 'Identifier') return node.name === 'expect'
  const inner = node.argument ?? node.callee ?? node.object
  return Boolean(inner) && startsWithExpect(inner)
}

function testStep(node) {
  if (node.type === 'VariableDeclaration') return 'constant'
  if (node.type !== 'ExpressionStatement') return node.type
  return startsWithExpect(node.expression) ? 'expect' : 'action'
}

const isFunction = (node) =>
  /^(?:TSDeclareFunction|FunctionDeclaration)$/u.test(node.type) ||
  (node.type === 'VariableDeclaration' &&
    node.declarations.some(({ init }) => functions.test(init?.type)))

const isOverload = (node) => contentOf(node).type === 'TSDeclareFunction'

function needsBlankLine(node, next, inTest) {
  if (isOverload(node)) return false
  return (
    next.type === 'ReturnStatement' ||
    (inTest && testStep(node) !== testStep(next)) ||
    blocks.test(contentOf(node).type) ||
    isFunction(contentOf(node)) ||
    isFunction(contentOf(next))
  )
}

const isSameLine = (before, after) =>
  before.loc.end.line === after.loc.start.line

const startsLine = (source, token) =>
  token.value === ';' && !isSameLine(source.getTokenBefore(token), token)

function gapAfter(source, next) {
  let following = source.getFirstToken(next)
  let last = source.getTokenBefore(following)
  if (startsLine(source, last) && isSameLine(last, following)) {
    following = last
    last = source.getTokenBefore(last)
  }
  for (const comment of source.getCommentsBefore(following)) {
    if (!isSameLine(last, comment)) return { last, following: comment }
    last = comment
  }
  return { last, following }
}

export const blankLines = {
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [{ enum: ['test'] }],
    messages: {
      blank:
        'Leave a blank line around a function, after a block, before a return and between the steps of a test',
    },
  },
  create(context) {
    const { sourceCode } = context
    const inTest = context.options[0] === 'test'
    function check(statements) {
      for (const [index, next] of statements.slice(1).entries()) {
        if (!needsBlankLine(statements[index], next, inTest)) continue
        const { last, following } = gapAfter(sourceCode, next)
        const lines = following.loc.start.line - last.loc.end.line
        if (lines > 1) continue
        context.report({
          node: next,
          messageId: 'blank',
          fix: (fixer) => fixer.insertTextAfter(last, lines ? '\n' : '\n\n'),
        })
      }
    }
    return {
      ':matches(Program, BlockStatement, StaticBlock, TSModuleBlock)': ({
        body,
      }) => check(body),
      SwitchCase: ({ consequent }) => check(consequent),
    }
  },
}
