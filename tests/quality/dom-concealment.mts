import { required } from '../../src/browser/required-value.mts'
import { parse } from 'postcss'

import type {
  ConcealmentFinding,
  CssCall,
  CssLength,
  KnownVariables,
  Meets,
  StyleCheck,
  StyleVariables,
  VariableReference,
} from './concealment.types.mts'

const lengthPattern = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|em|rem|%|[a-z]*)$/u
const farPixels = 999
const farPercentage = 100
const rootFontSize = 16
const placements =
  /^(?:text-indent|left|right|top|bottom|inset(?:-.+)?|margin(?:-.+)?)$/u

function readLength(text: string): CssLength | null {
  const match = lengthPattern.exec(text)

  return match && { amount: Number(match[1]), unit: required(match[2], 'unit') }
}

function lengthsOf(text: string): (CssLength | null)[] {
  return text.split(/[\s,/]+/u).map(readLength)
}

function isFar({ amount, unit }: CssLength): boolean {
  if (unit === 'px') return Math.abs(amount) >= farPixels

  if (unit === 'em' || unit === 'rem')
    return Math.abs(amount) * rootFontSize >= farPixels

  return unit !== '' && Math.abs(amount) >= farPercentage
}

function isPlacedAway(value: string): boolean {
  return lengthsOf(value).some(
    (length) =>
      length && isFar(length) && (length.amount < 0 || length.unit !== '%'),
  )
}

function functionCalls(value: string): CssCall[] {
  return [...value.matchAll(/([a-z][a-z\d-]*)\(([^()]*)\)/gu)].map(
    ([, name, content]) => ({
      name: required(name, 'function'),
      content: required(content, 'arguments'),
    }),
  )
}

function isTransparent(value: string): boolean {
  const length = readLength(value)

  return length !== null && length.amount <= 0
}

function shareOf(length: CssLength | null): number {
  return length?.unit === '%' || length?.amount === 0 ? length.amount : NaN
}

function isEmptyInset(content: string): boolean {
  const [top, right = top, bottom = top, left = right] = lengthsOf(
    required(content.split(' round ')[0], 'inset'),
  ).map(shareOf)

  return (
    required(top, 'top') + required(bottom, 'bottom') >= farPercentage ||
    required(left, 'left') + required(right, 'right') >= farPercentage
  )
}

function isEmptyPolygon(content: string): boolean {
  const points = content
    .split(',')
    .map((point) => point.trim().split(/\s+/u))
    .filter((point) => point.length === 2)

  return [0, 1].some(
    (axis) => new Set(points.map((point) => point[axis])).size === 1,
  )
}

function clipsEverything(value: string): boolean {
  return functionCalls(value).some(({ name, content }) => {
    if (name === 'inset') return isEmptyInset(content)

    if (name === 'polygon') return isEmptyPolygon(content)

    return (
      ['circle', 'ellipse'].includes(name) &&
      isTransparent(required(content.split(' ')[0], 'radius'))
    )
  })
}

function clipsRectangle(value: string): boolean {
  return functionCalls(value).some(({ content }) => {
    const [top, right, bottom, left] = lengthsOf(content)

    const meets: Meets = (start, end) =>
      start && end && end.amount <= start.amount

    return Boolean(meets(top, bottom) || meets(left, right))
  })
}

const collapses: (value: string) => boolean = (value) =>
  lengthsOf(value).some((length) => length?.amount === 0)

const travelsFar: (value: string) => boolean = (value) =>
  lengthsOf(value).some((length) => length && isFar(length))

function movesAway(value: string): boolean {
  return functionCalls(value).some(
    ({ name, content }) =>
      (name.startsWith('translate') && travelsFar(content)) ||
      (name.startsWith('scale') && collapses(content)),
  )
}

export function conceals(property: string, value: string): boolean {
  if (property === 'opacity') return isTransparent(value)

  if (property === 'filter')
    return functionCalls(value).some(
      ({ name, content }) => name === 'opacity' && isTransparent(content),
    )

  if (property === 'clip-path') return clipsEverything(value)

  if (property === 'clip') return clipsRectangle(value)

  if (property === 'transform') return movesAway(value)

  if (property === 'translate') return travelsFar(value)

  if (property === 'scale') return collapses(value)

  return placements.test(property) && isPlacedAway(value)
}

export function collectVariables(
  css: string,
  variables: StyleVariables = new Map<string, Set<string>>(),
): StyleVariables {
  parse(css).walkDecls(/^--/u, ({ prop, value }) =>
    recordVariable(variables, prop, value),
  )

  return variables
}

export function recordVariable(
  variables: StyleVariables,
  name: string,
  value: string,
): void {
  if (!variables.has(name)) variables.set(name, new Set<string>())

  required(variables.get(name), 'style variable').add(
    value.trim().toLowerCase(),
  )
}

function findReference(value: string): VariableReference | null {
  const start = value.search(/\bvar\(/u)
  if (start < 0) return null

  let depth = 0
  for (let index = start + 3; index < value.length; index += 1) {
    depth += { '(': 1, ')': -1 }[required(value[index], 'character')] ?? 0
    if (depth === 0) {
      const content = value.slice(start + 4, index)
      const [name, ...fallback] = content.split(',')

      return {
        before: value.slice(0, start),
        after: value.slice(index + 1),
        name: required(name, 'variable').trim(),
        fallback: fallback.length ? [fallback.join(',').trim()] : [],
      }
    }
  }

  return null
}

export function possibleValues(
  value: string,
  variables: KnownVariables,
  visited: readonly string[] = [],
): string[] {
  const reference = findReference(value)
  if (!reference || visited.includes(reference.name)) return [value]

  const { before, after, name, fallback } = reference
  const known = [...(variables.get(name) ?? []), ...fallback]
  const replacements = known.flatMap((entry) =>
    possibleValues(entry, variables, [...visited, name]),
  )
  const endings = possibleValues(after, variables, visited)

  return replacements.flatMap((replacement) =>
    endings.map((ending) => `${before}${replacement}${ending}`),
  )
}

const concealsWith: StyleCheck = (property, value, variables) =>
  possibleValues(value, variables).some((candidate) =>
    conceals(property, candidate),
  )

export function concealments(
  css: string,
  file: string,
  variables: KnownVariables = collectVariables(css),
): ConcealmentFinding[] {
  const findings: ConcealmentFinding[] = []
  parse(css, { from: file }).walkDecls((declaration) => {
    const property = declaration.prop.toLowerCase().replace(/^-webkit-/u, '')
    const value = declaration.value.trim().toLowerCase()
    if (!concealsWith(property, value, variables)) return

    const scope: string[] = []
    for (
      let node = required(declaration.parent, 'container');
      node.type !== 'root';
      node = required(node.parent, 'parent')
    )
      scope.unshift(
        node.type === 'rule' ? node.selector : `@${node.name} ${node.params}`,
      )

    findings.push({
      file,
      scope: scope.join(' › ').replace(/\s+/gu, ' '),
      declaration: `${property}: ${value}`,
      line: required(declaration.source?.start, 'position').line,
    })
  })

  return findings
}
