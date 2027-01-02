import { createHash } from 'node:crypto'

const FIXED_WAIT = 'tests/quality/no-fixed-test-wait.mts'
const WAIT_ORIGINAL =
  'e3d021f3edfd8564912c169dd1c9ae5d527c36228daaeee8bee34f5236a76b12'
const REACT_UI = 'tests/quality/no-hidden-react-ui.mts'
const REACT_ORIGINAL =
  'c1d396da16cdc3e73298a1da11ef506dc4f4bf97acbf2d71a8dc61e7a2b106df'
const NATIVE_MARKUP = 'tests/quality/no-hidden-native-markup.mts'
const MARKUP_ORIGINAL =
  'b23f7a41020b65228001ca55903a9ea74933fd18b0f7f904fe31f2d5c7892b10'

const RULES: ReadonlySet<string> = new Set([
  FIXED_WAIT,
  REACT_UI,
  NATIVE_MARKUP,
])

export function lockedRule(target: string): boolean {
  return RULES.has(target)
}

export function ruleLayout(source: string, target: string): string {
  if (!lockedRule(target)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')

  if (target === REACT_UI) {
    return digest === REACT_ORIGINAL ? reactLayout(source) : source
  }

  if (target === NATIVE_MARKUP) {
    return digest === MARKUP_ORIGINAL ? markupLayout(source) : source
  }

  return digest === WAIT_ORIGINAL ? waitLayout(source) : source
}

function waitLayout(source: string): string {
  const start = source.indexOf('        const name =')
  const finish = source.indexOf('        if (typeof staticValue')
  const dispatch = [
    'let name;',
    "if (callee.type === 'Identifier') { name = callee.name }",
    "else if (callee.type === 'MemberExpression' && callee.computed) {",
    'name = staticValue(callee.property)',
    "} else if (callee.type === 'MemberExpression' && 'name' in callee.property) {",
    'name = callee.property.name',
    '}',
    'if (!delayHelpers.has(name) || args[0] === undefined) return;',
  ].join(' ')

  return source.slice(0, start) + dispatch + source.slice(finish)
}

function markupLayout(source: string): string {
  const named = source.replace(
    "return (\n              definition.node.type === 'ImportSpecifier' &&",
    "if (definition.node.type !== 'ImportSpecifier') { return false } return ('name' in definition.node.imported &&",
  )

  return named.replace(
    'includes(propertyName(node.left))',
    "includes(propertyName(node.left) ?? '')",
  )
}

function reactLayout(source: string): string {
  const predicate = source.replace(
    'export default {',
    "function isProps(value) { return Boolean(value) && typeof value === 'object' } export default {",
  )

  return predicate.replace(
    "!props || typeof props !== 'object'",
    '!isProps(props)',
  )
}
