import { parse } from 'postcss'

const lengthPattern = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|em|rem|%|[a-z]*)$/u
const farPixels = 999
const farPercentage = 100
const rootFontSize = 16
const placements =
  /^(?:text-indent|left|right|top|bottom|inset(?:-.+)?|margin(?:-.+)?)$/u

function readLength(text) {
  const match = lengthPattern.exec(text)
  return match && { amount: Number(match[1]), unit: match[2] }
}

function lengthsOf(text) {
  return text.split(/[\s,/]+/u).map(readLength)
}

function isFar({ amount, unit }) {
  if (unit === 'px') return Math.abs(amount) >= farPixels
  if (unit === 'em' || unit === 'rem')
    return Math.abs(amount) * rootFontSize >= farPixels
  return unit !== '' && Math.abs(amount) >= farPercentage
}

function isPlacedAway(value) {
  return lengthsOf(value).some(
    (length) =>
      length && isFar(length) && (length.amount < 0 || length.unit !== '%'),
  )
}

function functionCalls(value) {
  return [...value.matchAll(/([a-z][a-z\d-]*)\(([^()]*)\)/gu)].map(
    ([, name, content]) => ({ name, content }),
  )
}

function isTransparent(value) {
  const length = readLength(value)
  return length !== null && length.amount <= 0
}

function shareOf(length) {
  return length?.unit === '%' || length?.amount === 0 ? length.amount : NaN
}

function isEmptyInset(content) {
  const [top, right = top, bottom = top, left = right] = lengthsOf(
    content.split(' round ')[0],
  ).map(shareOf)
  return top + bottom >= farPercentage || left + right >= farPercentage
}

function isEmptyPolygon(content) {
  const points = content
    .split(',')
    .map((point) => point.trim().split(/\s+/u))
    .filter((point) => point.length === 2)
  return [0, 1].some(
    (axis) => new Set(points.map((point) => point[axis])).size === 1,
  )
}

function clipsEverything(value) {
  return functionCalls(value).some(({ name, content }) => {
    if (name === 'inset') return isEmptyInset(content)
    if (name === 'polygon') return isEmptyPolygon(content)
    return (
      ['circle', 'ellipse'].includes(name) &&
      isTransparent(content.split(' ')[0])
    )
  })
}

function clipsRectangle(value) {
  return functionCalls(value).some(({ content }) => {
    const [top, right, bottom, left] = lengthsOf(content)
    const meets = (start, end) => start && end && end.amount <= start.amount
    return Boolean(meets(top, bottom) || meets(left, right))
  })
}

const collapses = (value) =>
  lengthsOf(value).some((length) => length?.amount === 0)
const travelsFar = (value) =>
  lengthsOf(value).some((length) => length && isFar(length))

function movesAway(value) {
  return functionCalls(value).some(
    ({ name, content }) =>
      (name.startsWith('translate') && travelsFar(content)) ||
      (name.startsWith('scale') && collapses(content)),
  )
}

export function conceals(property, value) {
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

export function collectVariables(css, variables = new Map()) {
  parse(css).walkDecls(/^--/u, ({ prop, value }) =>
    recordVariable(variables, prop, value),
  )
  return variables
}

export function recordVariable(variables, name, value) {
  if (!variables.has(name)) variables.set(name, new Set())
  variables.get(name).add(value.trim().toLowerCase())
}

function findReference(value) {
  const start = value.search(/\bvar\(/u)
  if (start < 0) return null
  let depth = 0
  for (let index = start + 3; index < value.length; index += 1) {
    depth += { '(': 1, ')': -1 }[value[index]] ?? 0
    if (depth === 0) {
      const content = value.slice(start + 4, index)
      const [name, ...fallback] = content.split(',')
      return {
        before: value.slice(0, start),
        after: value.slice(index + 1),
        name: name.trim(),
        fallback: fallback.length ? [fallback.join(',').trim()] : [],
      }
    }
  }
  return null
}

export function possibleValues(value, variables, visited = []) {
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

const concealsWith = (property, value, variables) =>
  possibleValues(value, variables).some((candidate) =>
    conceals(property, candidate),
  )

export function concealments(css, file, variables = collectVariables(css)) {
  const findings = []
  parse(css, { from: file }).walkDecls((declaration) => {
    const property = declaration.prop.toLowerCase().replace(/^-webkit-/u, '')
    const value = declaration.value.trim().toLowerCase()
    if (!concealsWith(property, value, variables)) return
    const scope = []
    for (
      let node = declaration.parent;
      node.type !== 'root';
      node = node.parent
    )
      scope.unshift(node.selector ?? `@${node.name} ${node.params}`)
    findings.push({
      file,
      scope: scope.join(' › ').replace(/\s+/gu, ' '),
      declaration: `${property}: ${value}`,
      line: declaration.source.start.line,
    })
  })
  return findings
}
