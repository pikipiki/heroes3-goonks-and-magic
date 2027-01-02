import postcss from 'postcss'

import { required } from '../../../src/browser/required-value.mts'
import type {
  StyleEntry,
  VisitStyles,
  ScreenDependencies,
  StyleImpact,
} from './css-impact.types.mts'

function unescapeIdentifier(value: string): string {
  return value.replace(
    /\\([0-9a-fA-F]{1,6})\s?|\\(.)/g,
    (
      _match: string,
      hex: string | undefined,
      char: string | undefined,
    ): string =>
      hex
        ? String.fromCodePoint(parseInt(hex, 16))
        : required(char, 'escaped character'),
  )
}

function stripFunctionalPseudos(selector: string): string {
  let output = ''
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index]
    if (char === '\\') {
      output += char + (selector[index + 1] ?? '')
      index += 1
    } else if (char === '(') {
      let depth = 1
      while (depth && index < selector.length - 1) {
        index += 1
        if (selector[index] === '\\') index += 1
        else if (selector[index] === '(') depth += 1
        else if (selector[index] === ')') depth -= 1
      }
    } else output += char
  }

  return output
}

export function requiredTokens(selector: string): Set<string> {
  const tokens = new Set<string>()
  const source = stripFunctionalPseudos(
    selector.replace(/\[[^\]]*\]/g, (attribute) => {
      const name = /^\[\s*(?:[\w-]*\|)?([^\s~|^$*=\]]+)/.exec(attribute)?.[1]
      if (name) tokens.add('attr:' + unescapeIdentifier(name).toLowerCase())

      return ' '
    }),
  )
  const pattern =
    /(::?[\w-]+)|([.#])((?:\\[0-9a-fA-F]{1,6}\s?|\\.|[\w-]|[^\x00-\x7f])+)|(^|[\s>+~,])((?:[\w-]+\|)?[a-zA-Z][\w-]*)/g
  for (const match of source.matchAll(pattern)) {
    if (match[1]) continue

    if (match[2]) {
      const kind = match[2] === '.' ? 'class:' : 'id:'
      tokens.add(
        kind +
          unescapeIdentifier(
            required(match[3], 'CSS identifier'),
          ).toLowerCase(),
      )
    } else {
      tokens.add(
        'tag:' +
          required(match[5], 'tag name').replace(/^.*\|/, '').toLowerCase(),
      )
    }
  }

  return tokens
}

export function selectorMayMatch(
  selector: string,
  screenTokens: ReadonlySet<string>,
): boolean {
  for (const token of requiredTokens(selector)) {
    if (!screenTokens.has(token)) return false
  }

  return true
}

const transparentAtRules = new Set([
  'media',
  'supports',
  'container',
  'layer',
  'scope',
  'document',
])

export function flattenStylesheet(css: string): StyleEntry[] {
  const root = postcss.parse(css)
  const items: StyleEntry[] = []

  const visit: VisitStyles = (container, context, parents) => {
    for (const node of required(container.nodes, 'style nodes')) {
      if (node.type === 'comment') continue

      if (node.type === 'decl') {
        items.push({
          signature: `${context}|decl ${node.prop}:${node.value}${node.important ? '!' : ''}`,
          global: parents.length === 0,
          selectors: parents.length ? [parents.flat()] : [],
          parents,
        })
      } else if (node.type === 'rule') {
        const selectors = node.selectors.map((selector) => selector.trim())
        const declarations = node.nodes
          .filter((child) => child.type === 'decl')
          .map(
            (child) =>
              `${child.prop}:${child.value}${child.important ? '!' : ''}`,
          )
          .join(';')
        const ruleContext = `${context}>${selectors.join(',')}`
        items.push({
          signature: `${ruleContext}{${declarations}}`,
          global: false,
          selectors,
          parents,
        })
        visit(
          {
            nodes: node.nodes.filter((child) => child.type !== 'decl'),
          },
          ruleContext,
          [...parents, selectors],
        )
      } else {
        const label = `@${node.name} ${node.params}`
        if (transparentAtRules.has(node.name.toLowerCase()) && node.nodes) {
          visit(node, `${context}${label}`, parents)
        } else {
          items.push({
            signature: `${context}${label}{${node.nodes ? node.toString() : ''}}`,
            global: parents.length === 0,
            selectors: [],
            parents,
          })
        }
      }
    }
  }

  visit(root, '', [])

  return items
}

export function changedItems<Entry extends { signature: string }>(
  before: readonly Entry[],
  after: readonly Entry[],
): Entry[] {
  let start = 0
  while (
    start < before.length &&
    start < after.length &&
    required(before[start], 'style entry').signature ===
      required(after[start], 'style entry').signature
  ) {
    start += 1
  }

  let endBefore = before.length
  let endAfter = after.length
  while (
    endBefore > start &&
    endAfter > start &&
    required(before[endBefore - 1], 'style entry').signature ===
      required(after[endAfter - 1], 'style entry').signature
  ) {
    endBefore -= 1
    endAfter -= 1
  }

  const older = before.slice(start, endBefore)
  const newer = after.slice(start, endAfter)
  const width = newer.length + 1
  const table = new Uint32Array((older.length + 1) * width)
  for (let row = older.length - 1; row >= 0; row -= 1) {
    for (let col = newer.length - 1; col >= 0; col -= 1) {
      table[row * width + col] =
        required(older[row], 'style entry').signature ===
        required(newer[col], 'style entry').signature
          ? required(table[(row + 1) * width + col + 1], 'score') + 1
          : Math.max(
              required(table[(row + 1) * width + col], 'score'),
              required(table[row * width + col + 1], 'score'),
            )
    }
  }

  const changed = []
  let row = 0
  let col = 0
  while (row < older.length && col < newer.length) {
    if (
      required(older[row], 'style entry').signature ===
      required(newer[col], 'style entry').signature
    ) {
      row += 1
      col += 1
    } else if (
      required(table[(row + 1) * width + col], 'score') >=
      required(table[row * width + col + 1], 'score')
    ) {
      changed.push(required(older[row], 'style entry'))
      row += 1
    } else {
      changed.push(required(newer[col], 'style entry'))
      col += 1
    }
  }

  return [...changed, ...older.slice(row), ...newer.slice(col)]
}

function itemMayMatch(item: StyleEntry, tokens: ReadonlySet<string>): boolean {
  if (item.global) return true

  const parentsMatch = item.parents.every((selectors) =>
    selectors.some((selector) => selectorMayMatch(selector, tokens)),
  )
  if (!parentsMatch) return false

  if (!item.selectors.length) return true

  return item.selectors.some((selector) =>
    Array.isArray(selector)
      ? selector.some((part) => selectorMayMatch(part, tokens))
      : selectorMayMatch(selector, tokens),
  )
}

export function stylesheetImpact(
  before: string | null | undefined,
  after: string | undefined,
  dependents: ScreenDependencies,
): StyleImpact | null {
  if (typeof before !== 'string' || typeof after !== 'string') {
    return null
  }

  let changed
  try {
    changed = changedItems(flattenStylesheet(before), flattenStylesheet(after))
  } catch {
    return null
  }

  const impacted = new Map<string, string[]>()
  for (const [key, { tokens }] of dependents) {
    const matches = changed.filter((item) => itemMayMatch(item, tokens))
    if (matches.length) {
      impacted.set(
        key,
        matches.slice(0, 3).map((item) => item.signature.slice(0, 160)),
      )
    }
  }

  return { impacted, changedRules: changed.length }
}
