import { createHash } from 'node:crypto'

const DOM_TARGET = 'tests/quality/dom-concealment.mts'
const DOM_ORIGINAL =
  'ead5bc10d01de94ef8bc0e32287dd1fd0090c75e69fe79c4af35dcfca8bf66b5'
const REQUIRED =
  "import { required } from '../../src/browser/required-value.mts'\n"
const DOM_READS: [string, string][] = [
  ['match[2]', 'unit'],
  ["content.split(' round ')[0]", 'inset'],
  ["content.split(' ')[0]", 'radius'],
  ['variables.get(name)', 'style variable'],
  ['value[index]', 'character'],
  ['declaration.parent', 'container'],
  ['node.parent', 'parent'],
]
const INSET = 'top + bottom >= farPercentage || left + right >= farPercentage'
const CHECKED_INSET = [
  "required(top, 'top') + required(bottom, 'bottom') >= farPercentage",
  "required(left, 'left') + required(right, 'right') >= farPercentage",
].join(' || ')

const SCRIPT = 'tests/quality/script-concealment.mts'
const SCRIPT_ORIGINAL =
  'c39061f79e3610a20d1505effd15480fa91b33a71cac8b0fec467fb495e48527'
const REVIEW = 'tests/quality/concealment-review.mts'
const REVIEW_ORIGINAL =
  '866936369310de191d62777e83e2bc1b3560d4071ec703b13f5a66b8c3fe1c8d'
const NAME = [
  'const nameOf = (node) =>',
  '  typescript.isComputedPropertyName(node)',
  '    ? nameOf(node.expression)',
  "    : (node.text ?? '')",
].join('\n')
const CHECKED_NAME = [
  'function nameOf(node) {',
  '  if (typescript.isComputedPropertyName(node)) { return nameOf(node.expression) }',
  "  const text = 'text' in node ? node.text : undefined\n  return typeof text === 'string' ? text : ''",
  '}',
].join('\n')
const EXCEPTIONS = [
  "import { z } from 'zod'",
  'const EXCEPTIONS = z.array(z.object({',
  'file: z.string(), scope: z.string(), declaration: z.string(), reason: z.string().optional(),',
  '}))',
  '',
].join('\n')

export function lockedConcealment(target: string): boolean {
  const scanner = target === DOM_TARGET || target === SCRIPT

  return scanner || target === REVIEW
}

function domLayout(source: string): string {
  const position = source.replace(
    'declaration.source.start.line',
    "required(declaration.source?.start, 'position').line",
  )
  let checked = position.replace(INSET, CHECKED_INSET)
  for (const [expression, label] of DOM_READS) {
    checked = checked.replace(
      expression,
      'required(' + expression + ", '" + label + "')",
    )
  }

  const calls = checked.replace(
    '({ name, content })',
    "({ name: required(name, 'function'), content: required(content, 'arguments') })",
  )
  const variable = calls.replace(
    'name.trim()',
    "required(name, 'variable').trim()",
  )
  const scope = variable.replace(
    'node.selector ??',
    "node.type === 'rule' ? node.selector :",
  )

  return REQUIRED + scope
}

export function concealmentLayout(source: string, target: string): string {
  if (!lockedConcealment(target)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')

  if (target === SCRIPT) {
    return digest === SCRIPT_ORIGINAL ? scriptLayout(source) : source
  }

  if (target === REVIEW) {
    return digest === REVIEW_ORIGINAL ? reviewLayout(source) : source
  }

  return digest === DOM_ORIGINAL ? domLayout(source) : source
}

function scriptLayout(source: string): string {
  const name = source.replace(NAME, CHECKED_NAME)
  const property = name.replace(
    'node.arguments[0]',
    "required(node.arguments[0], 'property')",
  )
  const value = property.replace(
    'node.arguments[1]',
    "required(node.arguments[1], 'value')",
  )

  return REQUIRED + value
}

function reviewLayout(source: string): string {
  const current = source.replace(
    'JSON.parse(read(exceptionsPath))',
    'EXCEPTIONS.parse(JSON.parse(read(exceptionsPath)))',
  )
  const read = "JSON.parse(git(['show', `${base}:${exceptionsPath}`]))"
  const baseline = current.replace(read, 'EXCEPTIONS.parse(' + read + ')')
  const closed = baseline.replace(
    'return existed(scriptScanner)',
    "const scansScripts = existed(scriptScanner) || existed('tests/quality/script-concealment.mts')\n return scansScripts",
  )

  return closed.replace(
    'export const exceptionsPath',
    EXCEPTIONS + 'export const exceptionsPath',
  )
}
